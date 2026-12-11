/*
 * kasai-timeline.js
 * -----------------
 * Turns Kasai's steps (from algorithms.js) into a list of small animation FRAMES.
 * The player in stage-kasai.js just shows frame k, so stepping forward, backward or
 * dragging the timeline are all the same thing: pick a frame and draw it.
 *
 * Frame phases, in the order they happen for one text position i:
 *   "first"    i's suffix is the smallest one (r = 0): nothing above it, h resets to 0
 *   "select"   find r = rank[i] and j = SA[r-1]; show the h characters carried over for free
 *   "compare"  one character comparison (equal -> h grows, different -> stop)
 *   "write"    LCP[r] = h is written; the next position will start from h - 1
 * plus one "intro" frame at the start and one "done" frame at the end.
 */
(function () {
  "use strict";

  const show = (c) => (c === " " ? "␣" : c);
  const quote = (s) => `“${Array.from(s, show).join("")}”`;

  function buildKasaiTimeline(analysis) {
    const { text, n, suffixArray, kasai } = analysis;
    const frames = [];
    const written = []; // sorted positions whose LCP value is already written
    let comparisonsSoFar = 0;

    frames.push({
      phase: "intro", stepIndex: -1, h: 0, written: [], comparisonsSoFar: 0,
      message: `Press <b>Play</b>. Kasai visits the text positions in order <span class="kw">i = 0 … ${n - 1}</span> and fills the LCP array, which is in sorted order, out of order.`,
    });

    kasai.steps.forEach((step, stepIndex) => {
      const base = { stepIndex, i: step.i, r: step.r, j: step.j, hIn: step.hIn, hOut: step.hOut, step };

      if (step.j === -1) {
        written.push(step.r);
        frames.push({
          ...base, phase: "first", h: 0, comparesShown: 0, written: written.slice(), comparisonsSoFar,
          message: `<span class="kw c-i">i = ${step.i}</span>: suffix ${quote(text.slice(step.i))} is the <b>smallest</b> (r = 0). ` +
            `Nothing is above it, so <span class="kw c-lcp">LCP[0] = 0</span> and <span class="kw c-carry">h</span> resets to 0.`,
        });
        return;
      }

      const carriedText = step.hIn > 0
        ? `<span class="kw c-carry">h = ${step.hIn}</span> carried over: the first ${step.hIn} character(s) are already known to match, so they are <b>not compared again</b>.`
        : `<span class="kw c-carry">h = 0</span>: start comparing from the first character.`;
      frames.push({
        ...base, phase: "select", h: step.hIn, comparesShown: 0, written: written.slice(), comparisonsSoFar,
        message: `<span class="kw c-i">i = ${step.i}</span> → r = rank[${step.i}] = ${step.r}. ` +
          `Neighbour above: <span class="kw c-j">j = SA[${step.r - 1}] = ${step.j}</span>. ${carriedText}`,
      });

      let h = step.hIn;
      step.compares.forEach((cmp, k) => {
        comparisonsSoFar++;
        if (cmp.equal) h++;
        const a = show(text[step.i + cmp.offset]);
        const b = show(text[step.j + cmp.offset]);
        frames.push({
          ...base, phase: "compare", h, comparesShown: k + 1, written: written.slice(), comparisonsSoFar,
          message: cmp.equal
            ? `Compare position ${cmp.offset}: <span class="kw">'${a}'</span> = <span class="kw">'${b}'</span> → equal, <span class="kw c-carry">h = ${h}</span>.`
            : `Compare position ${cmp.offset}: <span class="kw">'${a}'</span> ≠ <span class="kw">'${b}'</span> → different, stop.`,
        });
      });

      written.push(step.r);
      const reason = step.endReason === "mismatch"
        ? "the characters differed"
        : "one suffix ran out of characters";
      const nextH = Math.max(0, step.hOut - 1);
      frames.push({
        ...base, phase: "write", h: step.hOut, comparesShown: step.compares.length, written: written.slice(), comparisonsSoFar,
        message: `Stopped because ${reason}. Write <span class="kw c-lcp">LCP[${step.r}] = ${step.hOut}</span>. ` +
          `Moving to i = ${step.i + 1} drops one leading character, so the next step starts with <span class="kw c-carry">h = ${nextH}</span>.`,
      });
    });

    frames.push({
      phase: "done", stepIndex: kasai.steps.length, h: 0, written: written.slice(), comparisonsSoFar,
      message: `Done. <span class="kw c-lcp">LCP = [${kasai.lcp.join(", ")}]</span> using <b>${kasai.comparisons}</b> comparisons ` +
        `(limit 3n = ${3 * n}). The naive method needed <b>${analysis.naive.comparisons}</b>.`,
    });
    return frames;
  }

  window.buildKasaiTimeline = buildKasaiTimeline;
})();
