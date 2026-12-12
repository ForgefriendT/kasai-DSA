/*
 * render.js: turns engine.html + scenes.js into a narrated MP4.
 *
 *   PIPER=/path/to/piper VOICE=/path/to/voice.onnx node video/render.js [outDir]
 *
 * Steps:
 *   1. read the narration from scenes.js (through the page)
 *   2. speak every beat with Piper (offline neural text-to-speech) -> one WAV per beat
 *   3. beat length = speech length + a short pause; build one continuous audio track
 *   4. render 24 frames per second on the canvas and pipe them into ffmpeg
 *   5. write the full video, one video per chapter, and a chapter list with timestamps
 * Needs: Playwright (Chromium), ffmpeg, Piper.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawn, spawnSync } = require("child_process");
const { chromium } = require("playwright");

const FPS = 24;
const PAUSE = 0.55;          // silence after each beat (seconds)
const SCENE_END_PAUSE = 0.9; // extra pause at the end of each chapter
const OUT = path.resolve(process.argv[2] || path.join(__dirname, "out"));
const CACHE = path.join(OUT, "tts-cache");
const PIPER = process.env.PIPER, VOICE = process.env.VOICE;

function readWav(file) {
  const buf = fs.readFileSync(file);
  let pos = 12, fmt = null, data = null;
  while (pos < buf.length) {
    const id = buf.toString("ascii", pos, pos + 4), size = buf.readUInt32LE(pos + 4);
    if (id === "fmt ") fmt = { rate: buf.readUInt32LE(pos + 12), channels: buf.readUInt16LE(pos + 10), bits: buf.readUInt16LE(pos + 22) };
    if (id === "data") data = buf.subarray(pos + 8, pos + 8 + size);
    pos += 8 + size + (size % 2);
  }
  return { ...fmt, data };
}

function writeWav(file, rate, pcm) {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0); header.writeUInt32LE(36 + pcm.length, 4); header.write("WAVE", 8);
  header.write("fmt ", 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24); header.writeUInt32LE(rate * 2, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34);
  header.write("data", 36); header.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(file, Buffer.concat([header, pcm]));
}

function speak(text) {
  const key = crypto.createHash("sha1").update(text).digest("hex").slice(0, 16);
  const file = path.join(CACHE, key + ".wav");
  if (!fs.existsSync(file)) {
    const r = spawnSync(PIPER, ["--model", VOICE, "--length_scale", "1.06", "--output_file", file], { input: text, encoding: "utf8" });
    if (r.status !== 0) throw new Error("piper failed: " + r.stderr);
  }
  return readWav(file);
}

const stamp = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

(async () => {
  if (!PIPER || !VOICE) throw new Error("set PIPER and VOICE");
  fs.mkdirSync(CACHE, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.addInitScript(() => { window.__RENDERING__ = true; });
  await page.goto("file://" + path.join(__dirname, "engine.html"));
  const scenes = await page.evaluate(() => window.narration());

  // 1-3: narration audio and timeline
  const timeline = [];
  const pcmParts = [];
  let rate = 22050, t = 0;
  scenes.forEach((scene, s) => {
    scene.beats.forEach((text, b) => {
      const wav = speak(text);
      rate = wav.rate;
      const speech = wav.data.length / 2 / rate;
      const pause = PAUSE + (b === scene.beats.length - 1 ? SCENE_END_PAUSE : 0);
      const lead = b === 0 ? 0.4 : 0; // a breath before each chapter starts talking
      pcmParts.push(Buffer.alloc(Math.round(lead * rate) * 2), wav.data, Buffer.alloc(Math.round(pause * rate) * 2));
      const duration = lead + speech + pause;
      timeline.push({ scene: s, beat: b, start: t, duration });
      t += duration;
    });
  });
  const total = t;
  const audioFile = path.join(OUT, "narration.wav");
  writeWav(audioFile, rate, Buffer.concat(pcmParts));
  await page.evaluate((tl) => window.setTimeline(tl), timeline);

  const chapters = scenes.map((sc, s) => {
    const beats = timeline.filter((x) => x.scene === s);
    return { title: sc.title, start: beats[0].start, end: beats[beats.length - 1].start + beats[beats.length - 1].duration };
  });
  console.log(`total ${stamp(total)} in ${chapters.length} chapters`);

  if (process.env.STILLS) {   // quick check: one picture near the end of every beat, no video
    const dir = path.join(OUT, "stills");
    fs.mkdirSync(dir, { recursive: true });
    for (const x of timeline) {
      const at = x.start + x.duration * Number(process.env.STILLS);
      await page.evaluate((tt) => window.renderAt(tt), at);
      await page.screenshot({ path: path.join(dir, `s${String(x.scene).padStart(2, "0")}_b${x.beat}.png`) });
    }
    await browser.close();
    return;
  }

  // 4: frames -> ffmpeg
  const full = path.join(OUT, "Kasai_LCP_Full_Explainer.mp4");
  const keyframes = chapters.map((c) => c.start.toFixed(3)).join(",");
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
    "-i", audioFile, "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-pix_fmt", "yuv420p", "-force_key_frames", keyframes,
    "-c:a", "aac", "-b:a", "128k", "-shortest", "-movflags", "+faststart", full], { stdio: ["pipe", "inherit", "inherit"] });
  const frames = Math.ceil(total * FPS);
  const BATCH = 48;
  const started = Date.now();
  for (let f = 0; f < frames; f += BATCH) {
    const urls = await page.evaluate(([a, n, fps]) => window.renderFrames(a, n, fps), [f, Math.min(BATCH, frames - f), FPS]);
    for (const u of urls) {
      if (!ff.stdin.write(Buffer.from(u.slice(u.indexOf(",") + 1), "base64"))) await new Promise((r) => ff.stdin.once("drain", r));
    }
    if (f % (BATCH * 50) === 0) console.log(`frame ${f}/${frames} (${((Date.now() - started) / 1000).toFixed(0)} s)`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on("close", r));
  await browser.close();

  // 5: chapter files and chapter list
  const dir = path.join(OUT, "chapters");
  fs.mkdirSync(dir, { recursive: true });
  const list = ["Kasai LCP: full explainer: chapters", ""];
  chapters.forEach((c, i) => {
    const name = `${String(i).padStart(2, "0")}_${c.title.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "")}.mp4`;
    spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", c.start.toFixed(3), "-i", full, "-t", (c.end - c.start).toFixed(3),
      "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", path.join(dir, name)]);
    list.push(`${stamp(c.start)}  ${String(i).padStart(2, "0")}  ${c.title}   (${name})`);
  });
  fs.writeFileSync(path.join(OUT, "CHAPTERS.txt"), list.join("\n") + "\n");
  console.log(list.join("\n"));
})();
