/*
 * stage-race.js - Stage 5: Kasai vs the naive method
 * ---------------------------------------------------
 * Part 1: two bars for YOUR text: character comparisons used by each method.
 * Part 2: a line chart of comparisons as the text grows (n = 10 ... 400), for three kinds
 *         of text. On "aaaa...a" the naive line curves upward (quadratic); Kasai stays straight.
 *         Move the mouse over the chart to read exact values.
 */
(function () {
  "use strict";
  const { whenVisible } = window.UI;
  const { buildSuffixArray, buildRankArray, kasaiLcp, naiveLcp } = window.KasaiAlgorithms;

  const KASAI_COLOR = "#34d399";
  const NAIVE_COLOR = "#fb7185";
  const SIZES = Array.from({ length: 40 }, (_, k) => (k + 1) * 10); // 10, 20, ..., 400

  let pattern = "aaaa";
  let series = [];
  let hoverIndex = -1;
  let drawProgress = 1;
  let raceObserver = null;

  // ---------------------------------------------------------------------- part 1: bars
  function render(analysis) {
    const kasaiCount = analysis.kasai.comparisons;
    const naiveCount = analysis.naive.comparisons;
    document.getElementById("race-text").textContent = `“${analysis.text}”, n = ${analysis.n}`;
    const kasaiBar = document.getElementById("race-kasai");
    const naiveBar = document.getElementById("race-naive");
    kasaiBar.style.width = "0%";
    naiveBar.style.width = "0%";
    if (raceObserver) raceObserver.disconnect();
    raceObserver = whenVisible(kasaiBar, () => {
      const max = Math.max(1, kasaiCount, naiveCount);
      setTimeout(() => {
        kasaiBar.style.width = (100 * kasaiCount) / max + "%";
        naiveBar.style.width = (100 * naiveCount) / max + "%";
        window.Effects.countUp(document.getElementById("race-kasai-n"), kasaiCount);
        window.Effects.countUp(document.getElementById("race-naive-n"), naiveCount);
      }, 200);
    });
  }

  // ---------------------------------------------------------------------- part 2: growth chart
  function makeText(kind, n) {
    if (kind === "aaaa") return "a".repeat(n);
    if (kind === "abab") return "ab".repeat(Math.ceil(n / 2)).slice(0, n);
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: n }, () => "acgt"[Math.floor(random() * 4)]).join("");
  }

  function computeSeries(kind) {
    return SIZES.map((n) => {
      const text = makeText(kind, n);
      const sa = buildSuffixArray(text);
      return { n, kasai: kasaiLcp(text, sa, buildRankArray(sa)).comparisons, naive: naiveLcp(text, sa).comparisons };
    });
  }

  function drawChart() {
    const canvas = document.getElementById("growth-chart");
    const ratio = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight || 320;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const pad = { left: 70, right: 80, top: 20, bottom: 40 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    const maxY = Math.max(...series.map((p) => Math.max(p.kasai, p.naive)));
    const x = (n) => pad.left + (n / SIZES[SIZES.length - 1]) * plotW;
    const y = (v) => pad.top + plotH - (v / maxY) * plotH;

    // Grid and axes (quiet).
    ctx.font = "12px Consolas, Menlo, monospace";
    ctx.fillStyle = "#8b9ab3";
    ctx.strokeStyle = "#22304a";
    ctx.lineWidth = 1;
    for (let k = 0; k <= 4; k++) {
      const value = (maxY * k) / 4;
      ctx.beginPath(); ctx.moveTo(pad.left, y(value)); ctx.lineTo(pad.left + plotW, y(value)); ctx.stroke();
      ctx.textAlign = "right"; ctx.fillText(Math.round(value).toLocaleString(), pad.left - 8, y(value) + 4);
    }
    ctx.textAlign = "center";
    [0, 100, 200, 300, 400].forEach((n) => ctx.fillText(String(n), x(n), height - pad.bottom + 18));
    ctx.fillText("text length n", pad.left + plotW / 2, height - 6);

    // The two lines, drawn up to drawProgress (0..1) for the reveal animation.
    const visible = Math.max(2, Math.ceil(series.length * drawProgress));
    const line = (key, color) => {
      ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.lineJoin = "round";
      ctx.beginPath();
      series.slice(0, visible).forEach((p, k) => (k ? ctx.lineTo(x(p.n), y(p[key])) : ctx.moveTo(x(p.n), y(p[key]))));
      ctx.stroke();
      const last = series[visible - 1];
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x(last.n), y(last[key]), 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.textAlign = "left"; ctx.font = "700 13px Inter, Segoe UI, sans-serif";
      ctx.fillText(key === "kasai" ? "Kasai" : "Naive", x(last.n) + 9, y(last[key]) + 4);
      ctx.font = "12px Consolas, Menlo, monospace";
    };
    line("naive", NAIVE_COLOR);
    line("kasai", KASAI_COLOR);

    // Hover crosshair.
    if (hoverIndex >= 0 && drawProgress >= 1) {
      const p = series[hoverIndex];
      ctx.strokeStyle = "#ffffff55"; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(x(p.n), pad.top); ctx.lineTo(x(p.n), pad.top + plotH); ctx.stroke();
      ctx.setLineDash([]);
      [["kasai", KASAI_COLOR], ["naive", NAIVE_COLOR]].forEach(([key, color]) => {
        ctx.fillStyle = "#070b14"; ctx.strokeStyle = color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x(p.n), y(p[key]), 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
    }
    updateReadout();
  }

  function updateReadout() {
    const p = series[hoverIndex >= 0 ? hoverIndex : series.length - 1];
    document.getElementById("growth-readout").innerHTML =
      `n = <b>${p.n}</b>: Kasai <b style="color:${KASAI_COLOR}">${p.kasai.toLocaleString()}</b> comparisons, ` +
      `naive <b style="color:${NAIVE_COLOR}">${p.naive.toLocaleString()}</b> ` +
      `(${(p.naive / Math.max(1, p.kasai)).toFixed(1)}× more).`;
  }

  function animateChart() {
    if (window.UI.reducedMotion) { drawProgress = 1; drawChart(); return; }
    const t0 = performance.now();
    const step = (now) => {
      drawProgress = Math.min(1, (now - t0) / 1400);
      drawChart();
      if (drawProgress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function selectPattern(kind) {
    pattern = kind;
    document.querySelectorAll("#growth-pattern button").forEach((b) => b.classList.toggle("on", b.dataset.pattern === kind));
    series = computeSeries(kind);
    hoverIndex = -1;
    animateChart();
  }

  function init() {
    document.querySelectorAll("#growth-pattern button").forEach((b) => b.addEventListener("click", () => selectPattern(b.dataset.pattern)));
    const canvas = document.getElementById("growth-chart");
    canvas.addEventListener("mousemove", (e) => {
      const rect = canvas.getBoundingClientRect();
      const fraction = (e.clientX - rect.left - 70) / (rect.width - 150);
      hoverIndex = Math.max(0, Math.min(series.length - 1, Math.round(fraction * SIZES.length) - 1));
      drawChart();
    });
    canvas.addEventListener("mouseleave", () => { hoverIndex = -1; drawChart(); });
    window.addEventListener("resize", () => series.length && drawChart());
    series = computeSeries(pattern);
    drawProgress = 0;
    drawChart();
    whenVisible(canvas, animateChart);
  }

  window.StageRace = { init, render };
})();
