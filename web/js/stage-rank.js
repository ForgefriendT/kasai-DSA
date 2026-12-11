/*
 * stage-rank.js - Stage 2: building the rank array from the suffix array
 * ----------------------------------------------------------------------
 * Top row:    SA[r]   (index = sorted position r)
 * Bottom row: rank[i] (index = text position i), empty at first
 *
 * "Build" sends a glowing token from every SA cell r down to rank cell SA[r] and writes r there:
 * that is literally the one-line algorithm  rank[SA[r]] = r.
 * Hovering any cell draws a curve to its partner cell.
 */
(function () {
  "use strict";
  const { makeCell, setCellValue, reducedMotion, whenVisible } = window.UI;

  let analysis = null;
  let saCells = [];
  let rankCells = [];
  let buildRun = 0;       // increases on every build so an old animation stops when a new text arrives
  let autoBuildObserver = null;

  const board = () => document.getElementById("rank-board");
  const svg = () => document.getElementById("rank-links");

  function render(newAnalysis) {
    analysis = newAnalysis;
    buildRun++;
    const { n, suffixArray } = analysis;

    saCells = suffixArray.map((value, r) => makeCell(value, r, "filled-sa"));
    rankCells = Array.from({ length: n }, (_, i) => makeCell(null, i, "empty"));
    document.getElementById("sa-cells").replaceChildren(...saCells);
    document.getElementById("rank-cells").replaceChildren(...rankCells);
    svg().replaceChildren();

    saCells.forEach((cell, r) => {
      cell.addEventListener("mouseenter", () => link(r, suffixArray[r]));
      cell.addEventListener("mouseleave", clearLink);
    });
    rankCells.forEach((cell, i) => {
      cell.addEventListener("mouseenter", () => link(analysis.rankArray[i], i));
      cell.addEventListener("mouseleave", clearLink);
    });

    if (autoBuildObserver) autoBuildObserver.disconnect();
    autoBuildObserver = whenVisible(board(), () => build());
  }

  /** Animate rank[SA[r]] = r for r = 0 .. n-1. */
  function build() {
    if (!analysis) return;
    const run = ++buildRun;
    rankCells.forEach((cell) => {
      cell.firstChild && cell.firstChild.nodeType === Node.TEXT_NODE && cell.firstChild.remove();
      cell.classList.add("empty");
      cell.classList.remove("filled-rank");
    });

    analysis.suffixArray.forEach((textPosition, r) => {
      const delay = reducedMotion ? 0 : r * 260;
      setTimeout(() => {
        if (run !== buildRun) return;   // a newer build or a new text took over
        flyToken(saCells[r], rankCells[textPosition], r, () => {
          if (run !== buildRun) return;
          setCellValue(rankCells[textPosition], r);
          rankCells[textPosition].classList.add("filled-rank");
          window.Effects.burstAt(rankCells[textPosition], "#a78bfa");
          if (r === analysis.n - 1) {
            window.Effects.toast(`rank = [${analysis.rankArray.join(", ")}]`);
          }
        });
      }, delay);
    });
  }

  /** A glowing copy of the value r flies from one cell to another. */
  function flyToken(fromCell, toCell, value, onArrive) {
    if (reducedMotion) { onArrive(); return; }
    const from = fromCell.getBoundingClientRect();
    const to = toCell.getBoundingClientRect();
    const token = document.createElement("div");
    token.className = "flying-token";
    token.textContent = value;
    token.style.left = from.left + "px";
    token.style.top = from.top + "px";
    document.body.appendChild(token);
    fromCell.classList.add("hl-sa");
    const animation = token.animate(
      [
        { transform: "translate(0, 0) scale(1)", opacity: 0.2 },
        { transform: `translate(${(to.left - from.left) / 2}px, ${(to.top - from.top) / 2 - 30}px) scale(1.25)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(1)`, opacity: 1 },
      ],
      { duration: 700, easing: "cubic-bezier(.5,0,.3,1)" }
    );
    animation.onfinish = () => {
      token.remove();
      fromCell.classList.remove("hl-sa");
      onArrive();
    };
  }

  /** Draw a curve from SA cell r to rank cell i (they are partners when SA[r] = i). */
  function link(r, i) {
    clearLink();
    const box = board().getBoundingClientRect();
    const a = saCells[r].getBoundingClientRect();
    const b = rankCells[i].getBoundingClientRect();
    const x1 = a.left + a.width / 2 - box.left, y1 = a.bottom - box.top;
    const x2 = b.left + b.width / 2 - box.left, y2 = b.top - box.top;
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", `M ${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}`);
    path.setAttribute("stroke", "#a78bfa");
    const length = 600;
    path.style.strokeDasharray = length;
    path.style.strokeDashoffset = length;
    svg().appendChild(path);
    path.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }], { duration: 400, fill: "forwards", easing: "ease-out" });
    saCells[r].classList.add("hl-sa");
    rankCells[i].classList.add("hl-rank");
    window.Effects.toast(`SA[${r}] = ${i}   ⇄   rank[${i}] = ${r}`);
  }

  function clearLink() {
    svg().replaceChildren();
    saCells.forEach((c) => c.classList.remove("hl-sa"));
    rankCells.forEach((c) => c.classList.remove("hl-rank"));
  }

  function init() {
    document.getElementById("build-rank").addEventListener("click", build);
  }

  window.StageRank = { init, render };
})();
