/*
 * stage-verify.js - Stage 4: verify selected adjacent suffix pairs
 * ----------------------------------------------------------------
 * For a pair (r-1, r) it takes the two suffixes as plain strings and compares them
 * character by character on screen, WITHOUT using the LCP array. Then it checks:
 *   1. the count equals LCP[r]          (Kasai was right)
 *   2. suffix(r-1) < suffix(r)          (the suffix array order was right)
 * Same checks as AdjacentPairVerifier.java.
 */
(function () {
  "use strict";
  const { el, makeTile, visibleChar, reducedMotion, whenVisible } = window.UI;
  const { commonPrefixLength } = window.KasaiAlgorithms;

  let analysis = null;
  let chips = [];
  let animationRun = 0;
  let autoObserver = null;

  const panel = () => document.getElementById("verify-panel");
  const suffixAt = (r) => analysis.text.slice(analysis.suffixArray[r]);

  function render(newAnalysis) {
    analysis = newAnalysis;
    animationRun++;
    const box = document.getElementById("pair-chips");
    if (analysis.n < 2) {
      chips = [];
      box.replaceChildren(el("span", "hint", "A text with fewer than 2 characters has no adjacent pairs (boundary case)."));
      panel().replaceChildren(el("p", "hint", "Nothing to verify."));
      document.getElementById("verify-all").disabled = true;
      return;
    }
    document.getElementById("verify-all").disabled = false;
    chips = [];
    for (let r = 1; r < analysis.n; r++) {
      const chip = el("button", "", `${r - 1} ↔ ${r}`);
      chip.title = `Pair at sorted positions ${r - 1} and ${r}`;
      chip.addEventListener("click", () => verifyOne(r));
      chips.push(chip);
    }
    box.replaceChildren(...chips);
    panel().replaceChildren(el("p", "hint", "Choose a pair above."));

    // When the stage first appears, demonstrate the most interesting pair (the longest LCP).
    if (autoObserver) autoObserver.disconnect();
    autoObserver = whenVisible(panel(), () => verifyOne(pairWithLongestLcp()));
  }

  function pairWithLongestLcp() {
    let best = 1;
    for (let r = 2; r < analysis.n; r++) if (analysis.lcp[r] > analysis.lcp[best]) best = r;
    return best;
  }

  /** The independent check for one pair. */
  function check(r) {
    const upper = suffixAt(r - 1);
    const lower = suffixAt(r);
    const direct = commonPrefixLength(upper, lower);
    // JavaScript's < on strings compares UTF-16 code units, the same as Java's String.compareTo.
    return { r, upper, lower, direct, kasai: analysis.lcp[r], orderOk: upper < lower, ok: direct === analysis.lcp[r] && upper < lower };
  }

  /** Animated verification of one pair. */
  function verifyOne(r) {
    const run = ++animationRun;
    chips.forEach((c, k) => c.classList.toggle("on", k === r - 1));
    const result = check(r);

    const makeRow = (label, cls, s) => {
      const row = el("div", "compare-row");
      row.appendChild(el("span", "who " + cls, label));
      const tiles = el("div", "tiles");
      Array.from(s).forEach((c) => tiles.appendChild(makeTile(c, null, "ghost")));
      row.appendChild(tiles);
      return { row, tiles: Array.from(tiles.children) };
    };
    const top = makeRow(`r−1 = ${r - 1}  (SA ${analysis.suffixArray[r - 1]})`, "c-j", result.upper);
    const bottom = makeRow(`r = ${r}  (SA ${analysis.suffixArray[r]})`, "c-i", result.lower);
    const verdict = el("div", "verdict");
    panel().replaceChildren(top.row, bottom.row, verdict);

    // Light up column by column: green while equal, red at the first difference.
    const columns = Math.min(result.direct + 1, result.upper.length, result.lower.length);
    const delay = reducedMotion ? 0 : 230;
    for (let col = 0; col < columns; col++) {
      setTimeout(() => {
        if (run !== animationRun) return;
        const equal = col < result.direct;
        [top.tiles[col], bottom.tiles[col]].forEach((t) => {
          t.classList.remove("ghost");
          t.classList.add(equal ? "match" : "mismatch");
        });
      }, col * delay);
    }
    setTimeout(() => {
      if (run !== animationRun) return;
      const shared = result.direct > 0 ? `“${Array.from(result.upper.slice(0, result.direct), visibleChar).join("")}”` : "nothing";
      verdict.replaceChildren(
        el("span", "", `Shared prefix: ${shared}`),
        el("span", result.ok ? "ok" : "fail", `Counted directly: ${result.direct}  ·  LCP[${r}] from Kasai: ${result.kasai}  ${result.direct === result.kasai ? "✓" : "✗"}`),
        el("span", result.orderOk ? "ok" : "fail", `Dictionary order: upper < lower ${result.orderOk ? "✓" : "✗"}`)
      );
      chips[r - 1].classList.add(result.ok ? "ok" : "fail");
      if (result.ok) window.Effects.burstAt(chips[r - 1], "#34d399");
    }, columns * delay + 150);
  }

  /** Quick check of every pair, ticking the chips one after another. */
  function verifyAll() {
    if (!analysis || analysis.n < 2) return;
    const run = ++animationRun;
    let passed = 0;
    chips.forEach((chip, k) => {
      setTimeout(() => {
        if (run !== animationRun) return;
        const result = check(k + 1);
        chip.classList.remove("ok", "fail");
        chip.classList.add(result.ok ? "ok" : "fail");
        if (result.ok) passed++;
        window.Effects.burstAt(chip, result.ok ? "#34d399" : "#fb7185");
        if (k === chips.length - 1) {
          window.Effects.toast(`${passed} of ${chips.length} pairs verified ✓`);
          panel().replaceChildren(el("p", "", `All ${chips.length} adjacent pairs checked independently: ${passed} passed.`));
        }
      }, reducedMotion ? 0 : k * 110);
    });
  }

  function init() {
    document.getElementById("verify-all").addEventListener("click", verifyAll);
  }

  window.StageVerify = { init, render };
})();
