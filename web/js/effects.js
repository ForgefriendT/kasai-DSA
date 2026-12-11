/*
 * effects.js
 * ----------
 * Pure eye-candy, kept apart from the algorithm code:
 *   - GlyphField : the hero background. Characters of your text float around; equal characters
 *                  are linked by faint lines (a nod to "suffix similarity"). They flee the mouse.
 *   - burst      : a particle explosion at a point (used when an LCP value is written)
 *   - countUp    : animates a number from its current value to a new one
 *   - toast      : a short message at the bottom of the screen
 *   - revealOnScroll / highlightNav : sections fade in, the nav shows where you are
 */
(function () {
  "use strict";

  const COLORS = ["#22d3ee", "#a78bfa", "#34d399", "#fbbf24", "#f472b6"];

  // ---------------------------------------------------------------------------- GlyphField
  class GlyphField {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.glyphs = [];
      this.mouse = { x: -9999, y: -9999 };
      window.addEventListener("resize", () => this.resize());
      canvas.parentElement.addEventListener("mousemove", (e) => {
        const rect = canvas.getBoundingClientRect();
        this.mouse = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      });
      canvas.parentElement.addEventListener("mouseleave", () => (this.mouse = { x: -9999, y: -9999 }));
      this.resize();
      if (!window.UI.reducedMotion) requestAnimationFrame((t) => this.tick(t));
    }

    resize() {
      const ratio = window.devicePixelRatio || 1;
      this.width = this.canvas.clientWidth;
      this.height = this.canvas.clientHeight;
      this.canvas.width = this.width * ratio;
      this.canvas.height = this.height * ratio;
      this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      this.draw();
    }

    /** Replace the floating characters with the characters of a new text (repeated to fill the screen). */
    setText(text) {
      const chars = Array.from(text || "kasai");
      const count = Math.min(70, Math.max(28, chars.length * 4));
      this.glyphs = Array.from({ length: count }, (_, k) => ({
        char: chars[k % chars.length] === " " ? "␣" : chars[k % chars.length],
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        size: 14 + Math.random() * 26,
        color: COLORS[chars.indexOf(chars[k % chars.length]) % COLORS.length],
        phase: Math.random() * Math.PI * 2,
      }));
      this.draw();
    }

    tick(time) {
      for (const g of this.glyphs) {
        const dx = g.x - this.mouse.x;
        const dy = g.y - this.mouse.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 140) { // push away from the mouse
          g.vx += (dx / distance) * 0.25;
          g.vy += (dy / distance) * 0.25;
        }
        g.vx *= 0.985; g.vy *= 0.985;
        g.vx += (Math.random() - 0.5) * 0.02; g.vy += (Math.random() - 0.5) * 0.02;
        g.x += g.vx; g.y += g.vy;
        if (g.x < -40) g.x = this.width + 40; if (g.x > this.width + 40) g.x = -40;
        if (g.y < -40) g.y = this.height + 40; if (g.y > this.height + 40) g.y = -40;
      }
      this.draw(time);
      requestAnimationFrame((t) => this.tick(t));
    }

    draw(time = 0) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);
      // Lines between nearby EQUAL characters.
      for (let a = 0; a < this.glyphs.length; a++) {
        for (let b = a + 1; b < this.glyphs.length; b++) {
          const g = this.glyphs[a], h = this.glyphs[b];
          if (g.char !== h.char) continue;
          const d = Math.hypot(g.x - h.x, g.y - h.y);
          if (d > 220) continue;
          ctx.strokeStyle = g.color;
          ctx.globalAlpha = (1 - d / 220) * 0.35;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(h.x, h.y); ctx.stroke();
        }
      }
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (const g of this.glyphs) {
        ctx.globalAlpha = 0.18 + 0.12 * Math.sin(time / 900 + g.phase);
        ctx.fillStyle = g.color;
        ctx.font = `700 ${g.size}px Consolas, Menlo, monospace`;
        ctx.fillText(g.char, g.x, g.y);
      }
      ctx.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------------------------- burst
  function burst(x, y, color = "#34d399", count = 18) {
    if (window.UI.reducedMotion) return;
    for (let k = 0; k < count; k++) {
      const dot = document.createElement("div");
      dot.className = "particle";
      dot.style.left = x + "px";
      dot.style.top = y + "px";
      dot.style.background = k % 3 === 0 ? "#ffffff" : color;
      dot.style.boxShadow = `0 0 10px ${color}`;
      document.body.appendChild(dot);
      const angle = (Math.PI * 2 * k) / count + Math.random() * 0.4;
      const distance = 40 + Math.random() * 60;
      dot.animate(
        [
          { transform: "translate(-50%, -50%) scale(1)", opacity: 1 },
          { transform: `translate(calc(-50% + ${Math.cos(angle) * distance}px), calc(-50% + ${Math.sin(angle) * distance}px)) scale(0)`, opacity: 0 },
        ],
        { duration: 650 + Math.random() * 350, easing: "cubic-bezier(.2,.8,.2,1)" }
      ).onfinish = () => dot.remove();
    }
  }

  function burstAt(element, color) {
    const rect = element.getBoundingClientRect();
    burst(rect.left + rect.width / 2, rect.top + rect.height / 2, color);
  }

  // ---------------------------------------------------------------------------- countUp
  function countUp(element, target, duration = 1200) {
    const start = Number(element.dataset.value || 0);
    element.dataset.value = target;
    if (window.UI.reducedMotion) { element.textContent = target.toLocaleString(); return; }
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      element.textContent = Math.round(start + (target - start) * eased).toLocaleString();
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------------------------------------------------------------------------- toast
  let toastTimer = null;
  function toast(message) {
    const box = document.getElementById("toast");
    box.textContent = message;
    box.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove("show"), 2600);
  }

  // ---------------------------------------------------------------------------- scrolling
  function revealOnScroll() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.isIntersecting && e.target.classList.add("visible"));
    }, { threshold: 0.08 });
    document.querySelectorAll(".reveal").forEach((section) => observer.observe(section));
  }

  function highlightNav() {
    const links = Array.from(document.querySelectorAll(".stage-nav a"));
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main section").forEach((s) => observer.observe(s));
  }

  window.Effects = { GlyphField, burst, burstAt, countUp, toast, revealOnScroll, highlightNav };
})();
