/*
 * ui-helpers.js
 * -------------
 * Tiny helpers shared by every stage, so the stage files only contain stage logic.
 */
(function () {
  "use strict";

  /** Create an element: el("div", "tile is-i", "a") */
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  /** Spaces are invisible in a tile, so show them as ␣. */
  function visibleChar(c) {
    return c === " " ? "␣" : c;
  }

  /** One character tile, optionally with its index printed underneath. */
  function makeTile(char, index, className) {
    const tile = el("div", "tile" + (className ? " " + className : ""), visibleChar(char));
    if (index !== undefined && index !== null) tile.appendChild(el("span", "idx", String(index)));
    return tile;
  }

  /** One array cell with its index on top. */
  function makeCell(value, index, className) {
    const cell = el("div", "cell" + (className ? " " + className : ""), value === null ? "" : String(value));
    cell.appendChild(el("span", "idx", String(index)));
    return cell;
  }

  /** Set the text of a cell without deleting its index label. */
  function setCellValue(cell, value) {
    cell.firstChild && cell.firstChild.nodeType === Node.TEXT_NODE
      ? (cell.firstChild.nodeValue = String(value))
      : cell.insertBefore(document.createTextNode(String(value)), cell.firstChild);
    cell.classList.remove("empty");
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Run fn once the element scrolls into view (used to start animations when they can be seen). */
  function whenVisible(element, fn) {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        observer.disconnect();
        fn();
      }
    }, { threshold: 0.25 });
    observer.observe(element);
    return observer;
  }

  window.UI = { el, visibleChar, makeTile, makeCell, setCellValue, reducedMotion, whenVisible };
})();
