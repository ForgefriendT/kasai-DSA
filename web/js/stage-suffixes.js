/*
 * stage-suffixes.js - Stage 1: every suffix, then sorted (the suffix array)
 * --------------------------------------------------------------------------
 * Draws one row per suffix in TEXT order. "Sort" slides every row to its SORTED place
 * (rows are absolutely positioned; changing "top" lets CSS animate the move).
 * Once sorted, each row shows its sorted position r and LCP[r], and the characters it
 * shares with the row above glow green.
 */
(function () {
  "use strict";
  const { el, makeTile, visibleChar, reducedMotion, whenVisible } = window.UI;

  const ROW_HEIGHT = 40;
  let analysis = null;
  let rows = [];          // rows[i] = DOM row of the suffix starting at text position i
  let sorted = false;
  let autoSortObserver = null;

  const list = () => document.getElementById("suffix-list");
  const toggleButton = () => document.getElementById("sort-toggle");

  function render(newAnalysis) {
    analysis = newAnalysis;
    sorted = false;
    const { text, n } = analysis;

    // The text itself, one tile per character.
    const strip = document.getElementById("suffix-text-strip");
    strip.replaceChildren(...Array.from(text, (c, i) => {
      const tile = makeTile(c, i);
      tile.style.animationDelay = i * 40 + "ms";
      return tile;
    }));

    // One row per suffix, placed in text order.
    rows = Array.from({ length: n }, (_, i) => {
      const row = el("div", "suffix-row");
      row.appendChild(el("span", "start", "i = " + i));
      const chars = el("span", "chars");
      Array.from(text.slice(i)).forEach((c) => chars.appendChild(el("span", "", visibleChar(c))));
      row.appendChild(chars);
      row.appendChild(el("span", "rank", "r = " + analysis.rankArray[i]));
      const r = analysis.rankArray[i];
      row.appendChild(el("span", "lcp", r === 0 ? "–" : String(analysis.lcp[r])));
      row.style.top = i * ROW_HEIGHT + "px";
      return row;
    });
    list().replaceChildren(...rows);
    list().style.height = Math.max(1, n) * ROW_HEIGHT + "px";
    list().parentElement.classList.remove("sorted");
    toggleButton().textContent = "Sort suffixes";
    document.getElementById("sort-hint").textContent = "Rows are in text order (by start position).";

    // Sort automatically the first time the list is on screen, so the motion is seen.
    if (autoSortObserver) autoSortObserver.disconnect();
    autoSortObserver = whenVisible(list(), () => setTimeout(() => !sorted && setSorted(true), reducedMotion ? 0 : 700));
  }

  function setSorted(toSorted) {
    if (!analysis) return;
    sorted = toSorted;
    const board = list().parentElement;
    rows.forEach((row, i) => {
      const r = analysis.rankArray[i];
      const target = sorted ? r : i;
      row.style.transitionDelay = (reducedMotion ? 0 : (sorted ? r : i) * 45) + "ms";
      row.style.top = target * ROW_HEIGHT + "px";

      // Glow the characters shared with the row above (= LCP[r]) once the rows have arrived.
      const shared = sorted && r > 0 ? analysis.lcp[r] : 0;
      Array.from(row.querySelector(".chars").children).forEach((span, k) => {
        span.style.transitionDelay = sorted ? 900 + r * 45 + "ms" : "0ms";
        span.classList.toggle("shared", k < shared);
      });
    });
    board.classList.toggle("sorted", sorted);
    toggleButton().textContent = sorted ? "Back to text order" : "Sort suffixes";
    document.getElementById("sort-hint").innerHTML = sorted
      ? `Sorted. Reading the start positions top to bottom gives <b class="c-sa">SA = [${analysis.suffixArray.join(", ")}]</b>.`
      : "Rows are in text order (by start position).";
  }

  function init() {
    toggleButton().addEventListener("click", () => setSorted(!sorted));
  }

  window.StageSuffixes = { init, render };
})();
