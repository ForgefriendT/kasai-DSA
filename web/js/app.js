/*
 * app.js - wires everything together
 * ----------------------------------
 * 1. Reads the text (input box, preset buttons, or the page address: index.html#t=banana)
 * 2. Runs the algorithms once: KasaiAlgorithms.analyse(text)
 * 3. Hands the result to every stage, which draws and animates its own part
 */
(function () {
  "use strict";
  const { el } = window.UI;
  const STAGES = [window.StageSuffixes, window.StageRank, window.StageKasai, window.StageVerify, window.StageRace];
  const MAX_LENGTH = 24;

  let glyphField = null;

  function analyseAndShow(rawText, { scroll = false } = {}) {
    const text = rawText.slice(0, MAX_LENGTH);
    if (text.length === 0) {
      showRibbon(null);
      window.Effects.toast("Empty text (boundary case): no suffixes, so SA = rank = LCP = []");
      return;
    }
    const analysis = window.KasaiAlgorithms.analyse(text);
    showRibbon(analysis);
    STAGES.forEach((stage) => stage.render(analysis));
    glyphField && glyphField.setText(text);
    history.replaceState(null, "", "#t=" + encodeURIComponent(text));
    if (scroll) document.getElementById("stage-suffixes").scrollIntoView({ behavior: "smooth" });
  }

  /** The three result arrays under the input box. */
  function showRibbon(analysis) {
    const ribbon = document.getElementById("result-ribbon");
    if (!analysis) {
      ribbon.replaceChildren(el("div", "ribbon-row", "SA = rank = LCP = [ ]  (empty text)"));
      return;
    }
    const row = (name, cls, values) => {
      const r = el("div", "ribbon-row");
      r.appendChild(el("span", "name " + cls, name));
      const vals = el("span", "vals");
      values.forEach((v, k) => {
        const chip = el("span", "", String(v));
        chip.style.animationDelay = 300 + k * 50 + "ms";
        vals.appendChild(chip);
      });
      r.appendChild(vals);
      return r;
    };
    ribbon.replaceChildren(
      row("Suffix array", "c-sa", analysis.suffixArray),
      row("Rank array", "c-rank", analysis.rankArray),
      row("LCP array", "c-lcp", analysis.lcp)
    );
  }

  function readTextFromAddress() {
    const match = location.hash.match(/^#t=(.*)$/);
    return match ? decodeURIComponent(match[1]) : null;
  }

  document.addEventListener("DOMContentLoaded", () => {
    STAGES.forEach((stage) => stage.init());
    glyphField = new window.Effects.GlyphField(document.getElementById("glyph-field"));
    window.Effects.revealOnScroll();
    window.Effects.highlightNav();

    const input = document.getElementById("text-input");
    document.getElementById("text-form").addEventListener("submit", (e) => {
      e.preventDefault();
      analyseAndShow(input.value, { scroll: true });
    });
    document.querySelectorAll("#presets button").forEach((button) =>
      button.addEventListener("click", () => {
        input.value = button.dataset.text;
        analyseAndShow(input.value, { scroll: true });
      })
    );

    const fromAddress = readTextFromAddress();
    if (fromAddress) input.value = fromAddress.slice(0, MAX_LENGTH);
    analyseAndShow(input.value);
  });
})();
