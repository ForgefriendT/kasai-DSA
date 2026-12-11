/*
 * stage-kasai.js - Stage 3: Kasai's algorithm, animated step by step
 * --------------------------------------------------------------------
 * Uses the frames from kasai-timeline.js. Everything on screen is redrawn from ONE frame
 * (drawFrame), so Play, Step, Back and the timeline slider all work the same way.
 *
 * What each part shows:
 *   text strip      the current suffix start i (cyan) and its sorted neighbour j (pink)
 *   compare rows    suffix j above suffix i; amber = carried over for free, green = match, red = mismatch
 *   h meter         the value Kasai carries between steps
 *   sorted list     where rows r-1 (j) and r (i) are in sorted order
 *   LCP cells       the LCP array being filled (note: NOT left to right!)
 *   state table     the dry-run table, one row per finished step
 *   work meter      comparisons so far against the 3n limit
 */
(function () {
  "use strict";
  const { el, makeTile, makeCell, visibleChar, reducedMotion, whenVisible } = window.UI;

  const SPEED_DELAY_MS = { 1: 1500, 2: 950, 3: 620, 4: 360, 5: 170 };

  let analysis = null;
  let frames = [];
  let current = 0;
  let timer = null;
  let textTiles = [];
  let lcpCells = [];
  let shownStepIndex = null;   // which step the compare rows are currently built for
  let autoplayObserver = null;

  const $ = (id) => document.getElementById(id);

  // ------------------------------------------------------------------------------- setup
  function render(newAnalysis) {
    pause();
    analysis = newAnalysis;
    frames = window.buildKasaiTimeline(analysis);
    current = 0;
    shownStepIndex = null;
    const { text, n } = analysis;

    textTiles = Array.from(text, (c, i) => makeTile(c, i));
    $("kasai-text-strip").replaceChildren(...textTiles);

    lcpCells = Array.from({ length: n }, (_, r) => makeCell(null, r, "empty"));
    $("lcp-cells").replaceChildren(...lcpCells);

    $("mini-sorted").replaceChildren(...analysis.suffixArray.map((start, r) => {
      const row = el("div");
      row.appendChild(el("span", "r", String(r)));
      row.appendChild(el("span", "", Array.from(text.slice(start), visibleChar).join("")));
      return row;
    }));

    $("state-rows").replaceChildren();
    $("bound-caption").textContent = `limit 3n = ${3 * n} comparisons (naive needs ${analysis.naive.comparisons})`;
    $("k-scrubber").max = String(frames.length - 1);
    drawFrame(0, false);

    // Start playing by itself the first time the player scrolls into view.
    if (autoplayObserver) autoplayObserver.disconnect();
    autoplayObserver = whenVisible($("kasai-player"), () => setTimeout(play, 500));
  }

  // ------------------------------------------------------------------------------- drawing
  function drawFrame(index, movingForward) {
    const previous = frames[current];
    current = Math.max(0, Math.min(frames.length - 1, index));
    const frame = frames[current];
    $("k-scrubber").value = String(current);

    drawTextStrip(frame);
    drawCompareRows(frame, movingForward);
    drawHMeter(frame, previous, movingForward);
    drawMiniSorted(frame);
    drawLcpCells(frame, movingForward);
    drawStateTable(frame);
    $("k-comparisons").textContent = frame.comparisonsSoFar;
    $("bound-fill").style.width = Math.min(100, (100 * frame.comparisonsSoFar) / Math.max(1, 3 * analysis.n)) + "%";
    $("step-message").innerHTML = frame.message;
    $("k-prev").disabled = current === 0;
    $("k-next").disabled = current === frames.length - 1;
  }

  function hasStep(frame) {
    return frame.stepIndex >= 0 && frame.stepIndex < analysis.kasai.steps.length;
  }

  function drawTextStrip(frame) {
    const active = hasStep(frame);
    const known = active ? frame.h : 0;
    textTiles.forEach((tile, p) => {
      tile.classList.toggle("is-i", active && p === frame.i);
      tile.classList.toggle("is-j", active && frame.j >= 0 && p === frame.j);
      tile.classList.toggle("span-i", active && p >= frame.i && p < frame.i + known);
      tile.classList.toggle("span-j", active && frame.j >= 0 && p >= frame.j && p < frame.j + known);
    });
  }

  /** Two rows of tiles: suffix j on top, suffix i below. Rebuilt only when the step changes. */
  function drawCompareRows(frame, movingForward) {
    const box = $("compare-rows");
    if (!hasStep(frame) || frame.j < 0) {
      shownStepIndex = null;
      box.replaceChildren(el("p", "hint", frame.phase === "first"
        ? "This suffix is first in sorted order: there is no neighbour above it to compare with."
        : frame.phase === "done" ? "All positions visited." : "Waiting to start…"));
      return;
    }

    const { text } = analysis;
    if (shownStepIndex !== frame.stepIndex) {
      shownStepIndex = frame.stepIndex;
      const makeRow = (label, labelClass, start) => {
        const row = el("div", "compare-row");
        row.appendChild(el("span", "who " + labelClass, label));
        const tiles = el("div", "tiles");
        Array.from(text.slice(start)).forEach((c) => tiles.appendChild(makeTile(c, null, "ghost")));
        row.appendChild(tiles);
        return row;
      };
      box.replaceChildren(
        makeRow(`j = ${frame.j} (r−1)`, "c-j", frame.j),
        makeRow(`i = ${frame.i} (r = ${frame.r})`, "c-i", frame.i)
      );
    }

    // Colour every column according to what is known at this frame.
    const [rowJ, rowI] = Array.from(box.querySelectorAll(".tiles"));
    const compares = frame.step.compares;
    const resolved = new Map(); // offset -> equal?
    compares.slice(0, frame.comparesShown).forEach((c) => resolved.set(c.offset, c.equal));
    const activeOffset = frame.phase === "compare" ? compares[frame.comparesShown - 1].offset : -1;

    [rowJ, rowI].forEach((row) => {
      Array.from(row.children).forEach((tile, col) => {
        const carried = col < frame.hIn;
        const state = resolved.has(col) ? (resolved.get(col) ? "match" : "mismatch") : null;
        tile.classList.toggle("carried", carried);
        tile.classList.toggle("match", state === "match");
        tile.classList.toggle("mismatch", state === "mismatch");
        tile.classList.toggle("active", col === activeOffset);
        tile.classList.toggle("ghost", !carried && !state);
      });
    });

    // "free" labels float above the carried characters when a step begins.
    if (movingForward && frame.phase === "select" && frame.hIn > 0 && !reducedMotion) {
      Array.from(rowJ.children).slice(0, frame.hIn).forEach((tile, k) => {
        setTimeout(() => {
          const label = el("span", "free-label", "free");
          tile.appendChild(label);
          setTimeout(() => label.remove(), 1300);
        }, k * 90);
      });
    }
  }

  function drawHMeter(frame, previous, movingForward) {
    const value = $("h-value");
    value.textContent = hasStep(frame) ? frame.h : 0;
    value.classList.remove("bump", "drop");
    if (!movingForward || !previous) return;
    void value.offsetWidth; // restart the CSS animation
    if (frame.h > previous.h) value.classList.add("bump");
    if (frame.h < previous.h) value.classList.add("drop");
  }

  function drawMiniSorted(frame) {
    const active = hasStep(frame);
    Array.from($("mini-sorted").children).forEach((row, r) => {
      row.classList.toggle("row-i", active && r === frame.r);
      row.classList.toggle("row-j", active && frame.j >= 0 && r === frame.r - 1);
    });
  }

  function drawLcpCells(frame, movingForward) {
    const written = new Set(frame.written);
    lcpCells.forEach((cell, r) => {
      const isWritten = written.has(r);
      const label = cell.querySelector(".idx");
      cell.textContent = isWritten ? (r === 0 ? "0" : String(analysis.lcp[r])) : "";
      cell.appendChild(label);
      cell.classList.toggle("empty", !isWritten);
      cell.classList.toggle("written", isWritten);
      cell.classList.toggle("na", isWritten && r === 0);
      cell.classList.toggle("current", hasStep(frame) && r === frame.r);
      cell.classList.remove("just-written");
    });
    const justWrote = movingForward && (frame.phase === "write" || frame.phase === "first");
    if (justWrote) {
      const cell = lcpCells[frame.r];
      void cell.offsetWidth;
      cell.classList.add("just-written");
      window.Effects.burstAt(cell, "#34d399");
    }
  }

  /** One table row per finished step (finished = its LCP value has been written). */
  function drawStateTable(frame) {
    const body = $("state-rows");
    const steps = analysis.kasai.steps;
    let finished;
    if (frame.phase === "done") finished = steps.length;
    else if (frame.phase === "write" || frame.phase === "first") finished = frame.stepIndex + 1;
    else finished = Math.max(0, frame.stepIndex);

    while (body.children.length > finished) body.lastElementChild.remove();
    while (body.children.length < finished) {
      const s = steps[body.children.length];
      const tr = el("tr");
      const cells = [
        [s.i, ""], [s.r, ""], [s.j < 0 ? "none" : s.j, ""], [s.hIn, "carry"],
        [s.compares.length, ""], [s.j < 0 ? "– (LCP[0] = 0)" : s.hOut, "lcpv"],
        [s.j < 0 ? 0 : Math.max(0, s.hOut - 1), "carry"],
      ];
      cells.forEach(([value, cls]) => tr.appendChild(el("td", cls, String(value))));
      body.appendChild(tr);
    }
    Array.from(body.children).forEach((tr, k) => tr.classList.toggle("current", k === finished - 1 && frame.phase !== "done"));
  }

  // ------------------------------------------------------------------------------- playback
  function speedDelay() {
    return SPEED_DELAY_MS[$("k-speed").value] || 620;
  }

  function play() {
    if (timer || !analysis) return;
    if (current >= frames.length - 1) drawFrame(0, false);
    $("k-play").textContent = "❚❚ Pause";
    const tick = () => {
      if (current >= frames.length - 1) { pause(); return; }
      drawFrame(current + 1, true);
      timer = setTimeout(tick, speedDelay());
    };
    timer = setTimeout(tick, 150);
  }

  function pause() {
    clearTimeout(timer);
    timer = null;
    const button = $("k-play");
    if (button) button.textContent = "▶ Play";
  }

  function init() {
    $("k-play").addEventListener("click", () => (timer ? pause() : play()));
    $("k-next").addEventListener("click", () => { pause(); drawFrame(current + 1, true); });
    $("k-prev").addEventListener("click", () => { pause(); drawFrame(current - 1, false); });
    $("k-reset").addEventListener("click", () => { pause(); shownStepIndex = null; drawFrame(0, false); });
    $("k-scrubber").addEventListener("input", (e) => { pause(); drawFrame(Number(e.target.value), false); });

    // Keyboard: Space = play/pause, arrows = step, R = reset (only while this stage is on screen).
    document.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" && e.target.type === "text") return;
      const rect = $("stage-kasai").getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      if (e.code === "Space") { e.preventDefault(); timer ? pause() : play(); }
      if (e.code === "ArrowRight") { pause(); drawFrame(current + 1, true); }
      if (e.code === "ArrowLeft") { pause(); drawFrame(current - 1, false); }
      if (e.key === "r" || e.key === "R") { pause(); drawFrame(0, false); }
    });
  }

  window.StageKasai = { init, render };
})();
