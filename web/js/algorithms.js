/*
 * algorithms.js
 * -------------
 * The same algorithms as the Java program (src/kasai/core), written in JavaScript so the
 * web demo can run them live in the browser. Each function mirrors one Java class:
 *
 *   buildSuffixArray  <->  SuffixArrayBuilder.java   (prefix doubling)
 *   buildRankArray    <->  RankArrayBuilder.java     (inverse of the suffix array)
 *   kasaiLcp          <->  KasaiLcpBuilder.java      (O(n) LCP, also records every step)
 *   naiveLcp          <->  NaiveLcpBuilder.java      (O(n^2) LCP, for comparison)
 *   commonPrefixLength                               (ground truth for verifying a pair)
 *
 * tools/check-web-matches-java.js runs both versions on hundreds of texts and checks they agree.
 */
(function (root) {
  "use strict";

  const ENDED = -1; // "this suffix ran out of characters" - sorts before every real rank

  /** Suffix array by prefix doubling: sort by first 1, 2, 4, ... characters. */
  function buildSuffixArray(text) {
    const n = text.length;
    if (n === 0) return [];

    const order = Array.from({ length: n }, (_, i) => i);
    let rank = Array.from(text, (ch) => ch.charCodeAt(0));
    const nextRank = new Array(n);

    for (let k = 1; ; k *= 2) {
      const byFirst2kChars = (a, b) => {
        if (rank[a] !== rank[b]) return rank[a] - rank[b];
        const secondA = a + k < n ? rank[a + k] : ENDED;
        const secondB = b + k < n ? rank[b + k] : ENDED;
        return secondA - secondB;
      };
      order.sort(byFirst2kChars);

      nextRank[order[0]] = 0;
      for (let r = 1; r < n; r++) {
        const different = byFirst2kChars(order[r - 1], order[r]) < 0;
        nextRank[order[r]] = nextRank[order[r - 1]] + (different ? 1 : 0);
      }
      rank = nextRank.slice();

      if (rank[order[n - 1]] === n - 1 || k >= n) break; // all suffixes have distinct ranks
    }
    return order;
  }

  /** rank[SA[r]] = r : text position -> sorted position. */
  function buildRankArray(suffixArray) {
    const rank = new Array(suffixArray.length);
    suffixArray.forEach((textPosition, sortedPosition) => {
      rank[textPosition] = sortedPosition;
    });
    return rank;
  }

  /**
   * Kasai's algorithm. Visits text positions 0..n-1; carries h (known matching characters)
   * from one position to the next, losing at most 1 each time.
   * Returns { lcp, comparisons, steps } where steps is the dry-run state table.
   */
  function kasaiLcp(text, suffixArray, rankArray) {
    const n = text.length;
    const lcp = new Array(n).fill(0);
    const steps = [];
    let comparisons = 0;
    let h = 0;

    for (let i = 0; i < n; i++) {
      const r = rankArray[i];
      if (r === 0) {
        h = 0;
        steps.push({ i, r, j: -1, hIn: 0, hOut: 0, compares: [], endReason: "first" });
        continue;
      }
      const j = suffixArray[r - 1];
      const hIn = h;
      const compares = []; // every character comparison: { offset, equal }
      let endReason = "ended"; // "ended" = a suffix ran out, "mismatch" = characters differ

      while (i + h < n && j + h < n) {
        const equal = text[i + h] === text[j + h];
        compares.push({ offset: h, equal });
        comparisons++;
        if (!equal) {
          endReason = "mismatch";
          break;
        }
        h++;
      }

      lcp[r] = h;
      steps.push({ i, r, j, hIn, hOut: h, compares, endReason });
      if (h > 0) h--;
    }
    return { lcp, comparisons, steps };
  }

  /** Straightforward method: every adjacent pair compared from character 0. */
  function naiveLcp(text, suffixArray) {
    const n = text.length;
    const lcp = new Array(n).fill(0);
    let comparisons = 0;
    for (let r = 1; r < n; r++) {
      const a = suffixArray[r - 1];
      const b = suffixArray[r];
      let length = 0;
      while (a + length < n && b + length < n) {
        comparisons++;
        if (text[a + length] !== text[b + length]) break;
        length++;
      }
      lcp[r] = length;
    }
    return { lcp, comparisons };
  }

  /** Ground truth for verifying one pair: count equal leading characters directly. */
  function commonPrefixLength(a, b) {
    let k = 0;
    while (k < a.length && k < b.length && a[k] === b[k]) k++;
    return k;
  }

  /** Runs the full pipeline once and bundles everything the stages need. */
  function analyse(text) {
    const suffixArray = buildSuffixArray(text);
    const rankArray = buildRankArray(suffixArray);
    const kasai = kasaiLcp(text, suffixArray, rankArray);
    const naive = naiveLcp(text, suffixArray);
    return { text, n: text.length, suffixArray, rankArray, lcp: kasai.lcp, kasai, naive };
  }

  const api = { buildSuffixArray, buildRankArray, kasaiLcp, naiveLcp, commonPrefixLength, analyse };
  if (typeof module !== "undefined" && module.exports) module.exports = api; // Node (for the checker)
  root.KasaiAlgorithms = api; // browser
})(typeof window !== "undefined" ? window : globalThis);
