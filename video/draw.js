/*
 * draw.js: small drawing toolkit for the explainer video (canvas 1280 x 720).
 *
 * Every scene draws "what the screen looks like at time t", so frames can be rendered in any
 * order and the video is exactly in sync with the narration. Helpers:
 *   P(k, delay, dur)   progress 0..1 of an animation that starts `delay` s into beat k
 *   tile / word        letter tiles (the same colour code as the web demo)
 *   txt, box, arrow    text, rounded boxes, arrows
 */
(function () {
  const W = 1280, H = 720;
  const C = {
    bg: "#0a0f1c", panel: "#111a2e", panel2: "#17223a", line: "#2c3d60", text: "#e6edf7", mut: "#8796ad",
    cy: "#22d3ee", vi: "#a78bfa", gr: "#34d399", am: "#fbbf24", pk: "#f472b6", rd: "#fb7185",
  };
  const SANS = '"DejaVu Sans", "Segoe UI", Arial, sans-serif';
  const MONO = '"DejaVu Sans Mono", Consolas, monospace';

  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const lerp = (a, b, t) => a + (b - a) * t;

  // Current beat, set before each scene draws.
  const S = { b: 0, t: 0, D: 1, ctx: null };

  /** Progress of an animation starting `delay` seconds into beat k, lasting `dur` seconds. */
  function P(k, delay = 0, dur = 0.6) {
    if (S.b > k) return 1;
    if (S.b < k) return 0;
    return ease((S.t - delay) / dur);
  }
  /** Same, but the delay is a fraction of the beat's length (0..1). */
  function Pf(k, fraction, dur = 0.6) { return P(k, fraction * (k === S.b ? S.D : 1), dur); }
  /** Fades something in at beat k and out when beat `until` starts. */
  function only(k, until) { return Math.min(P(k, 0, 0.5), 1 - P(until, 0, 0.4)); }

  function font(size, weight = "normal", mono = false) {
    S.ctx.font = `${weight} ${size}px ${mono ? MONO : SANS}`;
  }

  function txt(str, x, y, o = {}) {
    const ctx = S.ctx;
    ctx.save();
    ctx.globalAlpha *= o.alpha === undefined ? 1 : clamp(o.alpha);
    font(o.size || 24, o.weight || "normal", o.mono);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || "left";
    ctx.textBaseline = o.base || "alphabetic";
    ctx.fillText(str, x, y);
    ctx.restore();
  }

  /** Text made of coloured parts: [["LCP", C.gr], [" = 3", C.text]]. */
  function rich(parts, x, y, o = {}) {
    const ctx = S.ctx;
    font(o.size || 24, o.weight || "normal", o.mono);
    let total = 0;
    parts.forEach((p) => { total += ctx.measureText(p[0]).width; });
    let cx = o.align === "center" ? x - total / 2 : x;
    parts.forEach((p) => {
      txt(p[0], cx, y, { ...o, align: "left", color: p[1] || o.color });
      font(o.size || 24, o.weight || "normal", o.mono);
      cx += ctx.measureText(p[0]).width;
    });
  }

  function rrect(x, y, w, h, r) {
    const ctx = S.ctx;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function box(x, y, w, h, o = {}) {
    const ctx = S.ctx;
    ctx.save();
    ctx.globalAlpha *= o.alpha === undefined ? 1 : clamp(o.alpha);
    rrect(x, y, w, h, o.r === undefined ? 12 : o.r);
    ctx.fillStyle = o.fill || C.panel;
    ctx.fill();
    if (o.stroke !== null) {
      ctx.strokeStyle = o.stroke || C.line;
      ctx.lineWidth = o.lw || 1.5;
      if (o.dash) ctx.setLineDash(o.dash);
      ctx.stroke();
    }
    ctx.restore();
  }

  const KINDS = {
    n: { fill: C.panel2, stroke: C.line, color: C.text },
    g: { fill: "#0f3b2c", stroke: C.gr, color: "#6ee7b7" },
    y: { fill: "#3b2a08", stroke: C.am, color: "#fcd34d" },
    r: { fill: "#3b0f17", stroke: C.rd, color: "#fda4af" },
    c: { fill: "#0b3340", stroke: C.cy, color: "#a5f3fc" },
    p: { fill: "#3b1230", stroke: C.pk, color: "#f9a8d4" },
    v: { fill: "#24164a", stroke: C.vi, color: "#ddd6fe" },
    e: { fill: "transparent", stroke: C.rd, color: C.rd, dash: [5, 4] },
  };

  /** One letter tile with its top-left at (x, y). */
  function tile(x, y, ch, o = {}) {
    const size = o.size || 52;
    const k = KINDS[o.kind || "n"];
    const a = o.alpha === undefined ? 1 : clamp(o.alpha);
    if (a <= 0) return;
    const ctx = S.ctx;
    ctx.save();
    const s = o.scale === undefined ? 1 : o.scale;
    ctx.translate(x + size / 2, y + size / 2);
    ctx.scale(s, s);
    ctx.globalAlpha *= a;
    rrect(-size / 2, -size / 2, size, size, size * 0.18);
    if (k.fill !== "transparent") { ctx.fillStyle = k.fill; ctx.fill(); }
    ctx.strokeStyle = k.stroke;
    ctx.lineWidth = 2;
    if (k.dash) ctx.setLineDash(k.dash);
    ctx.stroke();
    ctx.setLineDash([]);
    font(size * 0.5, "bold", true);
    ctx.fillStyle = o.color || k.color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ch === " " ? "␣" : ch, 0, 2);
    ctx.restore();
    if (o.label !== undefined) {
      txt(String(o.label), x + size / 2, y + size + 20, { size: 15, color: o.labelColor || C.mut, align: "center", mono: true, alpha: a });
    }
  }

  /** A word as a row of tiles. kinds: array or function(index) -> kind. Returns the row's width. */
  function word(str, x, y, o = {}) {
    const size = o.size || 52, gap = o.gap === undefined ? 6 : o.gap;
    for (let i = 0; i < str.length; i++) {
      const kind = typeof o.kinds === "function" ? o.kinds(i) : (o.kinds && o.kinds[i]) || "n";
      const alpha = typeof o.alphas === "function" ? o.alphas(i) : o.alpha;
      tile(x + i * (size + gap), y, str[i], { size, kind, alpha, label: o.labels ? o.labels(i) : undefined, scale: o.scales ? o.scales(i) : undefined });
    }
    return str.length * (size + gap) - gap;
  }

  function arrow(x1, y1, x2, y2, o = {}) {
    const ctx = S.ctx;
    ctx.save();
    ctx.globalAlpha *= o.alpha === undefined ? 1 : clamp(o.alpha);
    ctx.strokeStyle = o.color || C.mut;
    ctx.fillStyle = o.color || C.mut;
    ctx.lineWidth = o.lw || 2.5;
    if (o.dash) ctx.setLineDash(o.dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
    const ang = Math.atan2(y2 - y1, x2 - x1), hs = o.head || 11;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hs * Math.cos(ang - 0.45), y2 - hs * Math.sin(ang - 0.45));
    ctx.lineTo(x2 - hs * Math.cos(ang + 0.45), y2 - hs * Math.sin(ang + 0.45));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function cell(x, y, w, h, value, o = {}) {
    box(x, y, w, h, { fill: o.fill || C.panel2, stroke: o.stroke || C.line, alpha: o.alpha, r: 8, lw: o.lw });
    if (value !== undefined && value !== null && value !== "") {
      txt(String(value), x + w / 2, y + h / 2 + 1, { size: o.size || 22, color: o.color || C.text, align: "center", base: "middle", mono: true, weight: "bold", alpha: o.alpha });
    }
    if (o.label !== undefined) txt(String(o.label), x + w / 2, y - 10, { size: 14, color: C.mut, align: "center", mono: true, alpha: o.alpha });
  }

  function check(x, y, a = 1, color = C.gr) {
    const ctx = S.ctx;
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha *= clamp(a);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 8, y + 9);
    ctx.lineTo(x + 24, y - 10);
    ctx.stroke();
    ctx.restore();
  }

  function wrap(str, maxWidth, size, weight = "normal") {
    font(size, weight);
    const words = str.split(" ");
    const lines = [];
    let line = "";
    words.forEach((w) => {
      const test = line ? line + " " + w : w;
      if (S.ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else { line = test; }
    });
    if (line) lines.push(line);
    return lines;
  }

  function para(str, x, y, maxWidth, o = {}) {
    const size = o.size || 24, lh = o.lh || size * 1.4;
    wrap(str, maxWidth, size, o.weight).forEach((line, i) => txt(line, x, y + i * lh, { ...o, size }));
  }

  // Spoken text -> what the subtitle shows.
  const CAPTION_FIXES = [
    [/L C P/g, "LCP"], [/O of n log squared n/g, "O(n log² n)"], [/O of n log n/g, "O(n log n)"],
    [/O of n squared/g, "O(n²)"], [/O of one/g, "O(1)"], [/O of n/g, "O(n)"], [/S A of r/g, "SA[r]"],
    [/S A/g, "SA"], [/rank of S A of r/g, "rank[SA[r]]"], [/h minus minus/g, "h--"], [/run dot bat/g, "run.bat"],
    [/[Tt]est dot bat/g, "test.bat"], [/web slash index dot html/g, "web/index.html"], [/dash dash text/g, "--text"],
    [/Suffix Analysis dot of/g, "SuffixAnalysis.of"], [/Kasai L C P Builder/g, "KasaiLcpBuilder"],
  ];
  function caption(str) { return CAPTION_FIXES.reduce((s, [a, b]) => s.replace(a, b), str); }

  function frame(ctx, scene, sceneIndex, beat, t, D, globalT, timeline) {
    S.ctx = ctx; S.b = beat; S.t = t; S.D = D;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(1100, 60, 40, 1100, 60, 900);
    g.addColorStop(0, "#132a46");
    g.addColorStop(1, C.bg);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Fade in at the start of each chapter.
    const sceneStart = timeline.find((x) => x.scene === sceneIndex).start;
    const fadeIn = clamp((globalT - sceneStart) / 0.5);
    ctx.globalAlpha = fadeIn;

    if (sceneIndex > 0) {
      txt(`CHAPTER ${sceneIndex} · ${SCENES.length - 1}`, 60, 50, { size: 15, color: C.cy, weight: "bold" });
      txt(scene.title, 60, 92, { size: 34, weight: "bold" });
    }
    ctx.save();
    scene.draw(beat, t, D);
    ctx.restore();
    ctx.globalAlpha = 1;

    // Subtitle band
    const lines = wrap(caption(scene.beats[beat]), 1120, 23);
    const shown = lines.slice(0, 3);
    const top = 694 - shown.length * 31;
    ctx.fillStyle = "rgba(5,8,16,0.82)";
    ctx.fillRect(0, top - 14, W, H - top + 14);
    shown.forEach((line, i) => txt(line, W / 2, top + 14 + i * 31, { size: 23, align: "center", color: "#f8fafc" }));

    // Chapter progress line and watermark
    const sceneBeats = timeline.filter((x) => x.scene === sceneIndex);
    const sEnd = sceneBeats[sceneBeats.length - 1].start + sceneBeats[sceneBeats.length - 1].duration;
    ctx.fillStyle = C.cy;
    ctx.fillRect(0, H - 4, W * clamp((globalT - sceneStart) / (sEnd - sceneStart)), 4);
    txt("Kasai LCP · Fauzan Baig", W - 30, 44, { size: 14, color: "#4b5a74", align: "right" });
  }

  window.Draw = { W, H, C, S, P, Pf, only, clamp, ease, lerp, txt, rich, box, tile, word, arrow, cell, check, para, wrap, frame, font, caption };
})();
