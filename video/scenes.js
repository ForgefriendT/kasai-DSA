/*
 * scenes.js: the narration (one sentence group per "beat") and the animation for every chapter.
 * Each scene: { title, beats: [spoken text...], draw(b, t, D) } where b = current beat,
 * t = seconds into that beat, D = the beat's length. All arrays shown are computed live with
 * the project's own algorithms.js, so they are guaranteed to match the Java program.
 */
(function () {
  const { C, S, P, Pf, only, clamp, ease, lerp, txt, rich, box, tile, word, arrow, cell, check, para } = Draw;
  const A = KasaiAlgorithms;
  const BANANA = A.analyse("banana");
  const SA = BANANA.suffixArray, RANK = BANANA.rankArray, LCP = BANANA.lcp, STEPS = BANANA.kasai.steps;
  const T = "banana";
  const CX = 640;

  /** x position of tile i in a centred row of `count` tiles. */
  const rowX = (count, size, gap, i) => CX - (count * (size + gap) - gap) / 2 + i * (size + gap);

  // ======================================================================================
  const SCENES = [];

  // 0 ---------------------------------------------------------------------------- Welcome
  SCENES.push({
    title: "Welcome",
    beats: [
      "Hi Fauzan! In this video we'll go through your whole Kasai L C P project, from the very first idea to the final Java code.",
      "We'll start from zero: what a suffix is, how dictionary order works, and what O of n actually means.",
      "Then we'll build the suffix array, the rank array and the L C P array, and see why Kasai's trick is so fast.",
      "We'll use one single word for everything: banana. Let's begin!",
    ],
    draw(b, t) {
      const up = P(1, 0, 0.8);
      txt("Kasai LCP", CX, lerp(300, 150, up), { size: lerp(84, 54, up), weight: "bold", align: "center" });
      txt("the whole project, from zero to code", CX, lerp(360, 195, up), { size: lerp(28, 22, up), color: C.cy, align: "center" });
      const items = SCENES.slice(1).map((s) => s.title);
      const fadeList = 1 - P(3, 0, 0.5);
      items.forEach((name, i) => {
        const col = i < 9 ? 0 : 1, row = i % 9;
        const a = Math.min(i < 9 ? P(1, 0.6 + row * 0.35, 0.4) : P(2, row * 0.35, 0.4), fadeList);
        rich([[String(i + 1).padStart(2, "0") + "  ", C.cy], [name, C.text]], 110 + col * 560, 250 + row * 36, { size: 20, alpha: a });
      });
      const pop = P(3, 0.4, 0.8);
      if (pop > 0) word(T, rowX(6, 80, 12, 0), 300, { size: 80, gap: 12, kinds: (i) => (i % 2 ? "c" : "v"), scales: (i) => clamp(pop * 1.4 - i * 0.08) });
    },
  });

  // 1 ---------------------------------------------------------------------------- Problem
  SCENES.push({
    title: "The problem, in plain words",
    beats: [
      "Here is the problem from your case study. A text analytics team needs the common prefix lengths of consecutive suffixes in sorted order.",
      "That sounds scary, so let's translate it. Take a word, cut off all its endings, and sort those endings like words in a dictionary.",
      "Then, for each pair of neighbours in that sorted list, count how many starting letters they share.",
      "That list of counts is called the L C P array. For banana it is zero, one, three, zero, zero, two.",
      "The case study asks you to compute it in Java, using Kasai's algorithm, and to explain why that algorithm is a good choice.",
    ],
    draw(b) {
      const q = only(0, 1);
      box(140, 180, 1000, 230, { alpha: q, stroke: C.cy });
      para("“A text analytics team needs the common-prefix lengths of consecutive suffixes in sorted order. Develop a Java program using Kasai LCP… Justify the choice of algorithm.”",
        180, 245, 920, { size: 28, alpha: q, lh: 44 });
      if (b < 1) return;
      const a = P(1, 0, 0.5);
      word(T, 80, 150, { size: 40, gap: 4, alpha: a });
      txt("all endings →", 80, 240, { size: 18, color: C.mut, alpha: a });
      const sortP = P(1, 3.2, 1.4);
      for (let s = 0; s < 6; s++) {
        const appear = P(1, 0.8 + s * 0.3, 0.4);
        const y = lerp(260 + s * 50, 260 + RANK[s] * 50, sortP);
        const r = RANK[s];
        const shared = b >= 2 ? Math.round(LCP[r] * P(2, 0.5 + r * 0.25, 0.3)) : 0;
        word(T.slice(s), 300, y, { size: 38, gap: 4, alpha: appear, kinds: (k) => (k < shared ? "g" : "n") });
        if (b >= 3) {
          const show = P(3, 0.6 + r * 0.35, 0.4);
          cell(640, y, 54, 38, r === 0 ? 0 : LCP[r], { alpha: show, color: C.gr, stroke: C.gr });
        }
      }
      if (sortP > 0.5) txt("sorted", 300, 245, { size: 18, color: C.cy, alpha: sortP });
      if (b >= 3) txt("LCP", 667, 245, { size: 18, color: C.gr, align: "center", alpha: P(3, 0, 0.4) });
      if (b >= 4) {
        ["Write it in Java", "Use Kasai's algorithm", "Justify the choice"].forEach((s, i) => {
          const a2 = P(4, 0.6 + i * 0.9, 0.4);
          box(800, 280 + i * 80, 400, 60, { alpha: a2 });
          check(822, 312 + i * 80, a2);
          txt(s, 862, 318 + i * 80, { size: 24, alpha: a2 });
        });
      }
    },
  });

  // 2 ---------------------------------------------------------------------------- Strings
  SCENES.push({
    title: "Strings, positions and character codes",
    beats: [
      "A string is just a row of characters. Each character has a position number, and in programming we start counting at zero.",
      "So in banana, b is at position zero, and the last a is at position five. The length, which we call n, is six.",
      "Inside the computer, every character is really a number. Small a is ninety seven, b is ninety eight, and n is one hundred and ten.",
      "So comparing letters is just comparing numbers. That's also why capital letters come before small letters: capital A is only sixty five.",
    ],
    draw(b) {
      const size = 84, gap = 14;
      for (let i = 0; i < 6; i++) {
        const x = rowX(6, size, gap, i);
        tile(x, 190, T[i], { size, scale: P(0, i * 0.15, 0.5) });
        txt(String(i), x + size / 2, 310, { size: 26, color: C.cy, align: "center", mono: true, weight: "bold", alpha: P(0, 2.5 + i * 0.2, 0.4) });
        txt(String(T.charCodeAt(i)), x + size / 2, 380, { size: 26, color: C.am, align: "center", mono: true, alpha: P(2, 1.5 + i * 0.25, 0.4) });
      }
      txt("position", 120, 310, { size: 18, color: C.cy, alpha: P(0, 2.5) });
      const hl = P(1, 0, 0.4);
      if (b === 1) {
        box(rowX(6, size, gap, 0) - 6, 184, size + 12, size + 12, { fill: "transparent", stroke: C.cy, lw: 3, alpha: hl });
        box(rowX(6, size, gap, 5) - 6, 184, size + 12, size + 12, { fill: "transparent", stroke: C.cy, lw: 3, alpha: P(1, 1.5) });
      }
      if (b >= 1) {
        const a = P(1, 3, 0.5);
        arrow(rowX(6, size, gap, 0), 160, rowX(6, size, gap, 5) + size, 160, { color: C.gr, alpha: a });
        txt("n = 6", CX, 148, { size: 26, color: C.gr, align: "center", weight: "bold", alpha: a });
      }
      txt("code", 120, 380, { size: 18, color: C.am, alpha: P(2, 1.5) });
      if (b >= 3) {
        const a = P(3, 0.3, 0.5);
        const rows = [["space", 32], ["'0'", 48], ["'A'", 65], ["'B'", 66], ["'a'", 97], ["'b'", 98]];
        rows.forEach(([c, v], i) => {
          box(250 + i * 135, 430, 120, 70, { alpha: a, stroke: i === 2 || i === 4 ? C.am : C.line });
          txt(c, 310 + i * 135, 460, { size: 20, align: "center", mono: true, alpha: a });
          txt(String(v), 310 + i * 135, 488, { size: 22, align: "center", color: C.am, mono: true, weight: "bold", alpha: a });
        });
        rich([["'A' (65)", C.am], ["  comes before  ", C.text], ["'a' (97)", C.am]], CX, 550, { size: 24, align: "center", alpha: P(3, 3, 0.5) });
      }
    },
  });

  // 3 ---------------------------------------------------------------------------- Suffixes
  SCENES.push({
    title: "What is a suffix?",
    beats: [
      "A suffix is what you get when you start at some position and keep everything until the end.",
      "Start at position zero and you get banana. Start at one: anana. Then nana, ana, na, and finally just a.",
      "A word with n letters has exactly n suffixes. We name each suffix by the position where it starts.",
      "Why care about suffixes? Because every piece of the text is the beginning of some suffix. For example, n a n is the start of suffix two.",
    ],
    draw(b) {
      const size = 50, gap = 8, x0 = 420;
      word(T, x0, 130, { size, gap, kinds: (i) => (b === 0 && i >= 2 && P(0, 1.2) > 0.5 ? "c" : "n"), labels: (i) => i });
      if (b === 0) txt("start at 2 → keep the rest", x0 + 2 * (size + gap), 240, { size: 20, color: C.cy, alpha: P(0, 1.2) });
      if (b < 1) return;
      for (let s = 0; s < 6; s++) {
        const a = P(1, 0.6 + s * 1.0, 0.5);
        const y = 220 + s * 58;
        txt(`suffix ${s}`, x0 - 30, y + 33, { size: 20, color: C.cy, align: "right", alpha: a, mono: true });
        word(T.slice(s), x0 + s * (size + gap), y, { size, gap, alpha: a, kinds: (k) => (b >= 3 && s === 2 && k < 3 ? "g" : "n") });
      }
      if (b >= 2) rich([["6 letters", C.text], [" → ", C.mut], ["6 suffixes", C.gr]], 1050, 330, { size: 26, align: "center", alpha: P(2, 0.5) });
      if (b >= 3) rich([["\"nan\"", C.gr], [" = start of suffix 2", C.text]], 1050, 420, { size: 24, align: "center", alpha: P(3, 4) });
    },
  });

  // 4 ---------------------------------------------------------------------------- Dictionary order
  SCENES.push({
    title: "Dictionary (lexicographic) order",
    beats: [
      "To sort suffixes, we need a rule for which one comes first. We use dictionary order, also called lexicographic order.",
      "Compare the first letters. If they're different, the smaller letter wins. If they're equal, move on to the next letter.",
      "Let's compare ana with anana. a equals a, n equals n, a equals a, and then ana runs out of letters.",
      "Rule three: if one word runs out first, the shorter word comes first. So ana comes before anana.",
    ],
    draw(b) {
      const rules = ["1. Compare first letters: smaller wins", "2. Equal? Move to the next letter", "3. One runs out? The shorter comes first"];
      rules.forEach((r, i) => txt(r, 120, 160 + i * 38, { size: 24, alpha: i < 2 ? P(1, i * 2.5, 0.5) : P(3, 0, 0.5), color: i === 2 ? C.am : C.text }));
      if (b < 2) return;
      const size = 70, gap = 10, x0 = 400;
      const k = b === 2 ? Math.floor(clamp((S.t - 0.8) / 1.1, 0, 4)) : 4;
      txt("ana", x0 - 30, 340, { size: 24, color: C.mut, align: "right", mono: true });
      txt("anana", x0 - 30, 440, { size: 24, color: C.mut, align: "right", mono: true });
      word("ana", x0, 290, { size, gap, kinds: (i) => (i < k ? "g" : "n") });
      word("anana", x0, 390, { size, gap, kinds: (i) => (i < k ? "g" : "n") });
      if (k >= 3 && k <= 4) {
        tile(x0 + 3 * (size + gap), 290, "", { size, kind: "e", alpha: P(2, 4.6, 0.4) || (b > 2 ? 1 : 0) });
        txt("ran out!", x0 + 3 * (size + gap) + size / 2, 280, { size: 20, color: C.rd, align: "center", alpha: b > 2 ? 1 : P(2, 4.6) });
      }
      if (k < 3 && b === 2) arrow(x0 + k * (size + gap) + size / 2, 250, x0 + k * (size + gap) + size / 2, 284, { color: C.cy });
      if (b >= 3) rich([["\"ana\"", C.gr], [" < ", C.text], ["\"anana\"", C.text]], CX, 545, { size: 38, align: "center", weight: "bold", alpha: P(3, 2.5) });
    },
  });

  // 5 ---------------------------------------------------------------------------- Suffix array
  SCENES.push({
    title: "Sorting the suffixes: the suffix array",
    beats: [
      "Now let's sort all six suffixes of banana in dictionary order.",
      "Watch them slide into place. The a's come first, then banana, then the n's.",
      "Now, instead of storing all these words, we only store where each one starts. That list of start positions is called the suffix array.",
      "For banana, the suffix array is five, three, one, zero, four, two.",
      "Why only numbers? Storing every suffix would take about n squared letters of memory. Storing n numbers is much cheaper, and we can always rebuild a suffix from its start.",
    ],
    draw(b) {
      const size = 40, gap = 5, x0 = 330;
      const sortP = P(1, 0.3, 2.2);
      const dim = b >= 2 ? 1 - 0.55 * P(2, 0, 0.5) : 1;
      for (let s = 0; s < 6; s++) {
        const y = lerp(140 + s * 56, 140 + RANK[s] * 56, sortP);
        txt(String(s), x0 - 30, y + 28, { size: 22, color: C.cy, align: "right", mono: true, weight: "bold" });
        word(T.slice(s), x0, y, { size, gap, alpha: dim });
      }
      txt(sortP < 0.5 ? "start" : "start (= SA)", x0 - 30, 128, { size: 15, color: C.cy, align: "right" });
      if (b >= 2) {
        for (let r = 0; r < 6; r++) txt(`r = ${r}`, 230, 140 + r * 56 + 28, { size: 18, color: C.mut, align: "right", mono: true, alpha: P(2, 0.5) });
      }
      if (b >= 3) {
        txt("Suffix array", 900, 200, { size: 26, color: C.cy, align: "center", weight: "bold", alpha: P(3, 0) });
        SA.forEach((v, r) => cell(740 + r * 56, 240, 48, 48, v, { label: r, color: C.cy, stroke: C.cy, alpha: P(3, 0.6 + r * 0.4, 0.4) }));
      }
      if (b >= 4) {
        const a = P(4, 0.5);
        txt("store every suffix: 6+5+4+3+2+1 = 21 letters (≈ n²/2)", 740, 360, { size: 19, color: C.rd, alpha: a });
        box(740, 375, 460 * a, 22, { fill: C.rd, stroke: null, r: 6 });
        const a2 = P(4, 3);
        txt("store start positions: 6 numbers (n)", 740, 440, { size: 19, color: C.gr, alpha: a2 });
        box(740, 455, 132 * a2, 22, { fill: C.gr, stroke: null, r: 6 });
      }
    },
  });

  // 6 ---------------------------------------------------------------------------- Big O
  SCENES.push({
    title: "Big O: how much work, as inputs grow",
    beats: [
      "Before we go further, let's understand Big O, because your viva will definitely ask about it.",
      "Big O answers one question: if the input gets bigger, how much more work does the program do?",
      "O of one means constant work. Looking at one box of an array takes the same time, whether the array has ten boxes or ten million.",
      "O of n means linear. If you have to look at every letter once, double the letters and you double the work. Like reading a book: twice the pages, twice the time.",
      "O of n squared means quadratic. If every letter is compared with every other letter, double the letters and the work becomes four times bigger.",
      "Here's the difference in real numbers. For one thousand letters, linear work is one thousand steps. Quadratic work is a million steps.",
      "O of n log n sits in between. That's the cost of a good sorting algorithm. Log n is small: for a million, log n is only about twenty.",
      "Remember this picture: the linear line stays low, and the quadratic curve shoots up. Kasai is the low line. The simple method is the curve.",
    ],
    draw(b, t, D) {
      if (b <= 1) {
        txt("Big O", CX, 290, { size: 90, weight: "bold", align: "center", color: C.cy, alpha: P(0, 0) });
        txt("= how the work grows when the input grows", CX, 350, { size: 28, align: "center", alpha: P(0, 1) });
        if (b === 1) rich([["input × 2", C.text], ["   →   ", C.mut], ["work × ?", C.am]], CX, 450, { size: 40, align: "center", weight: "bold", alpha: P(1, 1) });
        return;
      }
      if (b === 2) {
        const a = P(2, 0, 0.5);
        txt("O(1): constant", 100, 170, { size: 32, weight: "bold", color: C.gr, alpha: a });
        for (let i = 0; i < 10; i++) cell(100 + i * 52, 240, 46, 46, "", { alpha: a, label: i });
        const n2 = P(2, 3.5, 0.6);
        for (let i = 0; i < 20; i++) cell(100 + i * 52 * 0.52, 400, 24, 46, "", { alpha: n2, stroke: C.line });
        txt("… ten million boxes", 640, 430, { size: 20, color: C.mut, alpha: n2 });
        const jump = P(2, 1.4, 0.4);
        cell(100 + 7 * 52, 240, 46, 46, "", { stroke: C.gr, lw: 3, alpha: jump });
        arrow(100 + 7 * 52 + 23, 200, 100 + 7 * 52 + 23, 234, { color: C.gr, alpha: jump });
        txt("box[7] → 1 step", 900, 270, { size: 28, color: C.gr, alpha: jump });
        txt("still 1 step", 900, 430, { size: 28, color: C.gr, alpha: P(2, 5) });
        return;
      }
      if (b === 3) {
        txt("O(n): linear", 100, 170, { size: 32, weight: "bold", color: C.cy, alpha: P(3) });
        const lit1 = Math.floor(clamp((t - 0.8) / 0.25, 0, 8));
        for (let i = 0; i < 8; i++) cell(100 + i * 56, 230, 46, 46, "", { fill: i < lit1 ? "#0b3340" : C.panel2, stroke: i < lit1 ? C.cy : C.line });
        txt(`n = 8 → ${lit1} steps`, 620, 262, { size: 26, color: C.cy });
        const lit2 = Math.floor(clamp((t - 3.4) / 0.25, 0, 16));
        if (t > 3.2) {
          for (let i = 0; i < 16; i++) cell(100 + i * 56, 330, 46, 46, "", { fill: i < lit2 ? "#0b3340" : C.panel2, stroke: i < lit2 ? C.cy : C.line });
          txt(`n = 16 → ${lit2} steps`, 620, 430, { size: 26, color: C.cy });
        }
        rich([["2× letters", C.text], [" → ", C.mut], ["2× work", C.cy]], CX, 520, { size: 32, align: "center", weight: "bold", alpha: P(3, 7.5) });
        return;
      }
      if (b === 4) {
        txt("O(n²): quadratic", 100, 170, { size: 32, weight: "bold", color: C.rd, alpha: P(4) });
        const grid = (x0, n, start, sizeCell) => {
          const filled = Math.floor(clamp((t - start) / 0.05, 0, n * n));
          for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
            const k = r * n + c;
            box(x0 + c * sizeCell, 210 + r * sizeCell, sizeCell - 3, sizeCell - 3, { fill: k < filled ? "#3b0f17" : C.panel2, stroke: k < filled ? C.rd : C.line, r: 3 });
          }
          return filled;
        };
        const f1 = grid(140, 4, 0.8, 42);
        txt(`4 letters: ${f1} comparisons`, 140, 410, { size: 22, color: C.rd });
        if (t > 2.0) {
          const f2 = grid(620, 8, 2.2, 36);
          txt(`8 letters: ${f2} comparisons`, 620, 530, { size: 22, color: C.rd });
        }
        rich([["2× letters", C.text], [" → ", C.mut], ["4× work", C.rd]], 330, 500, { size: 30, weight: "bold", align: "center", alpha: P(4, 6.5) });
        return;
      }
      if (b === 5 || b === 6) {
        const rows = [["O(n)", "linear", 1000, C.cy], ["O(n log n)", "sorting", 10000, C.vi], ["O(n²)", "quadratic", 1000000, C.rd]];
        txt("n = 1,000 letters", CX, 170, { size: 30, align: "center", weight: "bold" });
        rows.forEach(([name, kind, val, col], i) => {
          if (i === 1 && b === 5) return;
          const a = i === 1 ? P(6, 0.4) : P(5, i === 0 ? 0.8 : 4.0);
          const count = Math.round(val * (i === 1 ? P(6, 0.4, 1.5) : P(5, i === 0 ? 0.8 : 4.0, 1.5)));
          const y = 230 + (i === 2 ? 2 : i) * 95;
          txt(name, 160, y + 40, { size: 30, color: col, weight: "bold", mono: true, alpha: a });
          txt(kind, 160, y + 66, { size: 18, color: C.mut, alpha: a });
          box(400, y + 14, Math.max(4, 520 * Math.log10(Math.max(count, 1)) / 6), 36, { fill: col, stroke: null, r: 8, alpha: a });
          txt(count.toLocaleString("en-US") + " steps", 1180, y + 42, { size: 26, align: "right", mono: true, alpha: a });
        });
        txt("(bars on a log scale; the real gap is even bigger)", CX, 540, { size: 16, color: C.mut, align: "center" });
        if (b === 6) rich([["log₂(1,000,000) ≈ 20", C.vi], ["  so n log n is only a bit more than n", C.text]], CX, 575, { size: 20, align: "center", alpha: P(6, 5) });
        return;
      }
      // b === 7: growth chart
      const x0 = 160, y0 = 560, w = 900, h = 380;
      const draw = P(7, 0.3, 4);
      const ctx = S.ctx;
      ctx.strokeStyle = C.line; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0, y0 - h); ctx.lineTo(x0, y0); ctx.lineTo(x0 + w, y0); ctx.stroke();
      txt("input size n →", x0 + w, y0 + 30, { size: 18, color: C.mut, align: "right" });
      txt("work", x0 - 10, y0 - h - 10, { size: 18, color: C.mut });
      const curve = (f, col, label) => {
        ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath();
        const steps = Math.floor(100 * draw);
        for (let k = 0; k <= steps; k++) { const u = k / 100; const y = y0 - h * f(u); k ? ctx.lineTo(x0 + w * u, y) : ctx.moveTo(x0, y); }
        ctx.stroke();
        if (draw > 0.95) txt(label, x0 + w + 10, y0 - h * f(1) + 6, { size: 20, color: col, weight: "bold" });
      };
      curve((u) => u * u, C.rd, "O(n²) naive");
      curve((u) => u * 0.22 * (1 + Math.log(1 + u * 9) / 3), C.vi, "O(n log n)");
      curve((u) => u * 0.1, C.gr, "O(n) Kasai");
    },
  });

  // 7 ---------------------------------------------------------------------------- Prefix doubling
  SCENES.push({
    title: "Building the suffix array fast: prefix doubling",
    beats: [
      "How does the program actually sort the suffixes? Comparing whole words letter by letter can be slow, so we use a trick called prefix doubling.",
      "First, sort the suffixes by just their first letter. Each suffix gets a rank number: here, simply its character code.",
      "Next, sort by the first two letters. Here's the clever part: the first two letters are the first letter, plus the first letter of the suffix one step later.",
      "So each suffix gets a pair of numbers: its own rank, and the rank of the suffix k steps ahead. Comparing two small numbers is instant.",
      "If a suffix runs out of letters, its second number is minus one, so shorter suffixes sort first.",
      "We sort by those pairs and hand out new ranks. Then we double again: four letters. For banana, after four letters every suffix has a different rank, so we stop.",
      "There are at most about log n rounds, and each round is one sort. So building the suffix array costs O of n log squared n.",
    ],
    draw(b) {
      if (b === 0) {
        rich([["1 letter", C.text], ["  →  ", C.mut], ["2", C.cy], ["  →  ", C.mut], ["4", C.vi], ["  →  ", C.mut], ["8 …", C.gr]], CX, 330, { size: 52, weight: "bold", align: "center", alpha: P(0, 2) });
        txt("sort by more letters each round, reusing the last round", CX, 400, { size: 24, color: C.mut, align: "center", alpha: P(0, 4) });
        return;
      }
      const xs = (i) => 330 + i * 140;
      const label = (s, y, col, a) => txt(s, 60, y, { size: 18, color: col, alpha: a });
      for (let i = 0; i < 6; i++) tile(xs(i) + 30, 128, T[i], { size: 46, label: i });
      label("suffix i →", 155, C.mut, 1);
      // round 0: char codes
      const r0 = Array.from(T, (c) => c.charCodeAt(0));
      label("rank by 1 letter", 230, C.am, P(1, 0.3));
      r0.forEach((v, i) => cell(xs(i) + 18, 200, 70, 42, v, { color: C.am, alpha: P(1, 0.8 + i * 0.2, 0.3) }));
      if (b < 2) return;
      // pairs for k = 1
      label("pair (k = 1)", 296, C.cy, P(2));
      for (let i = 0; i < 6; i++) {
        const a = P(2, 3 + i * 0.35, 0.3);
        const second = i + 1 < 6 ? r0[i + 1] : -1;
        txt(`(${r0[i]}, ${second})`, xs(i) + 53, 296, { size: 19, align: "center", mono: true, color: second === -1 && b >= 4 ? C.rd : C.cy, alpha: a });
      }
      if (b === 2 || b === 3) {
        const a = b === 2 ? P(2, 5, 0.4) : 1;
        arrow(xs(0) + 53, 245, xs(0) + 40, 276, { color: C.am, alpha: a });
        arrow(xs(1) + 53, 245, xs(0) + 70, 276, { color: C.am, alpha: a });
        txt("own rank + rank 1 step ahead", xs(0) + 120, 345, { size: 18, color: C.am, alpha: a });
      }
      if (b >= 4) txt("−1 = ran out", xs(5) + 53, 330, { size: 17, color: C.rd, align: "center", alpha: P(4, 1) });
      if (b < 5) return;
      const r1 = [2, 1, 3, 1, 3, 0];
      label("new rank", 375, C.vi, P(5, 0.5));
      r1.forEach((v, i) => cell(xs(i) + 18, 345, 70, 42, v, { color: C.vi, alpha: P(5, 0.8 + i * 0.15, 0.3) }));
      txt("ties: \"an\", \"na\"", 60, 397, { size: 14, color: C.mut, alpha: P(5, 2) });
      label("pair (k = 2)", 440, C.cy, P(5, 3));
      [[2, 3], [1, 1], [3, 3], [1, 0], [3, -1], [0, -1]].forEach(([x, y], i) => txt(`(${x}, ${y})`, xs(i) + 53, 440, { size: 19, align: "center", mono: true, color: C.cy, alpha: P(5, 3.4 + i * 0.2, 0.3) }));
      label("final rank", 515, C.gr, P(5, 5.5));
      RANK.forEach((v, i) => cell(xs(i) + 18, 485, 70, 42, v, { color: C.gr, stroke: C.gr, alpha: P(5, 5.8 + i * 0.15, 0.3) }));
      txt("all different ✓", 60, 537, { size: 15, color: C.gr, alpha: P(5, 7) });
      if (b >= 6) {
        box(250, 545, 780, 50, { fill: "#0b1222", stroke: C.vi, alpha: P(6, 0.5) });
        txt("≤ log n rounds × one O(n log n) sort = O(n log² n)", CX, 578, { size: 24, align: "center", weight: "bold", color: C.vi, alpha: P(6, 0.5) });
      }
    },
  });

  // 8 ---------------------------------------------------------------------------- Rank array
  SCENES.push({
    title: "The rank array: the reverse lookup",
    beats: [
      "The suffix array tells us who is in each sorted place. But we also need the reverse question: where is a given suffix?",
      "That's the rank array. Rank of i is the sorted place of the suffix that starts at position i.",
      "We build it in one pass: for every sorted place r, the suffix there starts at S A of r, so we write r into that suffix's box.",
      "For banana, the rank array is three, two, five, one, four, zero. For example, suffix zero, banana, is in sorted place three.",
      "Think of a phone book and a reverse phone book. Both answer in one step, which is O of one. Kasai needs the reverse one.",
    ],
    draw(b) {
      const x0 = 380, step = 90;
      txt("SA[r]", 260, 238, { size: 22, color: C.cy, weight: "bold", align: "right" });
      txt("(place → who)", 260, 262, { size: 15, color: C.mut, align: "right" });
      SA.forEach((v, r) => cell(x0 + r * step, 205, 64, 56, v, { label: `r=${r}`, color: C.cy, stroke: C.cy }));
      if (b < 1) return;
      txt("rank[i]", 260, 448, { size: 22, color: C.vi, weight: "bold", align: "right", alpha: P(1) });
      txt("(who → place)", 260, 472, { size: 15, color: C.mut, align: "right", alpha: P(1) });
      for (let i = 0; i < 6; i++) {
        const filled = b >= 3 || (b === 2 && P(2, 1 + RANK[i] * 0.9, 0.6) >= 1);
        cell(x0 + i * step, 415, 64, 56, filled ? RANK[i] : "", { label: `i=${i}`, color: C.vi, stroke: C.vi, alpha: P(1, 0.5) });
      }
      if (b === 2) {
        SA.forEach((v, r) => {
          const p = P(2, 1 + r * 0.9, 0.6);
          if (p <= 0 || p >= 1) return;
          const x = lerp(x0 + r * step + 32, x0 + v * step + 32, p), y = lerp(260, 418, p);
          box(x - 20, y - 20, 40, 40, { fill: C.vi, stroke: null, r: 20 });
          txt(String(r), x, y + 8, { size: 20, align: "center", weight: "bold", color: "#0a0f1c" });
        });
        txt("rank[SA[r]] = r", 1000, 345, { size: 26, color: C.am, weight: "bold", align: "center", alpha: P(2, 0.3) });
      }
      if (b === 3) {
        cell(x0, 415, 64, 56, RANK[0], { stroke: C.am, lw: 3, color: C.vi });
        cell(x0 + 3 * step, 205, 64, 56, 0, { stroke: C.am, lw: 3, color: C.cy });
        arrow(x0 + 32, 410, x0 + 3 * step + 32, 268, { color: C.am, alpha: P(3, 3) });
        txt("suffix 0 (banana) is in place 3", 1000, 345, { size: 22, color: C.am, align: "center", alpha: P(3, 3) });
      }
      if (b === 4) {
        txt("both lookups: O(1)", 1000, 345, { size: 26, color: C.gr, weight: "bold", align: "center", alpha: P(4, 2) });
      }
    },
  });

  // 9 ---------------------------------------------------------------------------- LCP
  SCENES.push({
    title: "LCP: longest common prefix",
    beats: [
      "L C P stands for longest common prefix: how many letters two words share at the very start.",
      "The L C P of anana and ana is three, because a n a matches. The L C P of banana and na is zero.",
      "The L C P array stores this for every pair of neighbours in sorted order. L C P of r compares sorted place r minus one with sorted place r.",
      "The first place has nothing above it, so L C P of zero is just zero. For banana we get zero, one, three, zero, zero, two.",
      "The biggest value, three, tells us the longest repeated piece of text: a n a, which appears twice in banana.",
    ],
    draw(b) {
      if (b <= 1) {
        rich([["L", C.gr], ["ongest ", C.text], ["C", C.gr], ["ommon ", C.text], ["P", C.gr], ["refix", C.text]], CX, 200, { size: 46, weight: "bold", align: "center", alpha: P(0) });
        if (b === 1) {
          const k1 = Math.floor(clamp((S.t - 0.5) / 0.6, 0, 3));
          word("anana", 300, 260, { size: 52, kinds: (i) => (i < k1 ? "g" : "n") });
          word("ana", 300, 322, { size: 52, kinds: (i) => (i < k1 ? "g" : "n") });
          txt(`LCP = ${k1}`, 700, 330, { size: 34, color: C.gr, weight: "bold", alpha: P(1, 0.5) });
          const a = P(1, 3.5);
          word("banana", 300, 420, { size: 52, alpha: a, kinds: (i) => (i === 0 && P(1, 4.5) > 0.5 ? "r" : "n") });
          word("na", 300, 482, { size: 52, alpha: a, kinds: (i) => (i === 0 && P(1, 4.5) > 0.5 ? "r" : "n") });
          txt("LCP = 0", 700, 490, { size: 34, color: C.rd, weight: "bold", alpha: P(1, 4.5) });
        }
        return;
      }
      const size = 42, x0 = 330;
      for (let r = 0; r < 6; r++) {
        const y = 140 + r * 64;
        const sh = Math.round(LCP[r] * P(2, 1 + r * 0.5, 0.3));
        const longest = b >= 4 && r === 2;
        txt(`r=${r}`, x0 - 24, y + 28, { size: 18, color: C.mut, align: "right", mono: true });
        word(T.slice(SA[r]), x0, y, { size, gap: 5, kinds: (k) => (k < sh ? (longest ? "y" : "g") : "n") });
        if (b >= 3) cell(720, y, 62, size, LCP[r], { color: C.gr, stroke: longest ? C.am : C.gr, lw: longest ? 3 : 1.5, alpha: P(3, r * 0.5, 0.4) });
      }
      if (b >= 3) txt("LCP[r]", 751, 130, { size: 18, color: C.gr, align: "center", alpha: P(3) });
      if (b >= 3) txt("nothing above → 0", 800, 168, { size: 17, color: C.mut, alpha: P(3, 0.3) });
      if (b >= 4) rich([["longest repeated: ", C.text], ["\"ana\"", C.am]], 1030, 290, { size: 26, align: "center", weight: "bold", alpha: P(4, 2) });
    },
  });

  // 10 --------------------------------------------------------------------------- Naive
  SCENES.push({
    title: "The straightforward way (and its problem)",
    beats: [
      "The simple way to build the L C P array: for each neighbour pair, start comparing from the first letter, every single time.",
      "It gives the right answer, but it forgets everything it learned. Look at a word made only of a's.",
      "Neighbours share one letter, then two, then three, and so on. The total work is one plus two plus three, all the way up to n minus one.",
      "That adds up to about n squared over two. For sixteen thousand letters that's almost one hundred and twenty eight million comparisons. That is the O of n squared curve.",
    ],
    draw(b) {
      if (b === 0) {
        word("ana", 400, 250, { size: 60, kinds: (i) => (P(0, 2 + i * 0.6) > 0.5 ? "g" : "n") });
        word("anana", 400, 320, { size: 60, kinds: (i) => (P(0, 2 + i * 0.6) > 0.5 && i < 3 ? "g" : "n") });
        txt("always from letter 0", 400, 440, { size: 26, color: C.rd, alpha: P(0, 1) });
        return;
      }
      const aaa = A.analyse("aaaaaa");
      for (let r = 0; r < 6; r++) {
        const y = 150 + r * 62;
        const sh = b >= 2 ? Math.round(aaa.lcp[r] * P(2, 0.5 + r * 0.9, 0.5)) : 0;
        word("a".repeat(r + 1), 300, y, { size: 44, kinds: (k) => (k < sh ? "r" : "n"), alpha: P(1, 1 + r * 0.2) });
        if (b >= 2 && r > 0) txt(`${aaa.lcp[r]}`, 660, y + 32, { size: 26, color: C.rd, mono: true, weight: "bold", alpha: P(2, 0.5 + r * 0.9) });
      }
      if (b >= 2) txt("1 + 2 + 3 + 4 + 5 = 15", 1000, 300, { size: 28, color: C.rd, align: "center", weight: "bold", alpha: P(2, 6) });
      if (b >= 3) {
        txt("= n(n−1)/2", 1000, 350, { size: 28, align: "center", alpha: P(3, 0.5) });
        txt("n = 16,000 →", 1000, 430, { size: 24, align: "center", alpha: P(3, 3) });
        txt(Math.round(127992000 * P(3, 3.5, 2)).toLocaleString("en-US"), 1000, 475, { size: 34, color: C.rd, align: "center", mono: true, weight: "bold", alpha: P(3, 3) });
      }
    },
  });

  // 11 --------------------------------------------------------------------------- Kasai idea
  SCENES.push({
    title: "Kasai's big idea",
    beats: [
      "Kasai's algorithm finds the same answer much faster, thanks to one beautiful observation.",
      "Suppose anana and the suffix just above it, ana, share three letters.",
      "Now chop the first letter off both. We get nana and na. They still share two letters: exactly one less than before.",
      "So losing one letter from the front loses at most one match. The next suffix shares at least h minus one letters with its neighbour.",
      "That means when we move on, we don't start counting from zero. We already know h minus one letters match, for free.",
      "And the next suffix means the next starting position in the text. That's why Kasai walks through the text in order, zero, one, two, and uses the rank array to find each suffix's neighbour.",
    ],
    draw(b) {
      if (b === 0) { txt("one observation", CX, 330, { size: 56, weight: "bold", align: "center", color: C.am, alpha: P(0, 0.5) }); return; }
      if (b <= 4) {
        const size = 70, gap = 10, x0 = 380;
        const chop = P(2, 0.5, 1.2);
        const shift = P(2, 1.7, 0.8);
        const rows = [["anana", 220], ["ana", 330]];
        rows.forEach(([w, y]) => {
          tile(x0, lerp(y, y - 60, chop), w[0], { size, kind: "g", alpha: 1 - chop });
          for (let k = 1; k < w.length; k++) {
            const kind = k < 3 ? (b >= 2 && shift > 0.5 ? "y" : "g") : "n";
            tile(x0 + lerp(k, k - 1, shift) * (size + gap), y, w[k], { size, kind });
          }
        });
        txt(b >= 2 && shift > 0.5 ? "h − 1 = 2" : "h = 3", 960, 320, { size: 40, color: b >= 2 && shift > 0.5 ? C.am : C.gr, weight: "bold", alpha: P(1, 0.5) });
        if (b >= 3) {
          box(250, 450, 780, 70, { fill: "#0b1222", stroke: C.am, alpha: P(3, 0.3) });
          txt("LCP(next suffix)  ≥  LCP(this suffix) − 1", CX, 495, { size: 30, align: "center", weight: "bold", color: C.am, alpha: P(3, 0.3) });
        }
        if (b >= 4) txt("amber = known for free, never compared again", CX, 560, { size: 22, color: C.mut, align: "center", alpha: P(4, 1.5) });
        return;
      }
      const size = 70, gap = 14;
      const step = Math.floor(clamp((S.t - 2) / 0.9, 0, 5));
      for (let i = 0; i < 6; i++) tile(rowX(6, size, gap, i), 230, T[i], { size, kind: i === step ? "c" : "n", label: i, labelColor: C.cy });
      for (let i = 0; i < 5; i++) {
        if (i < step) arrow(rowX(6, size, gap, i) + size / 2 + 10, 215, rowX(6, size, gap, i + 1) + size / 2 - 10, 215, { color: C.cy });
      }
      txt("text order: i = 0, 1, 2, …", CX, 190, { size: 22, color: C.cy, align: "center" });
      rich([["neighbour above = ", C.text], ["SA[ rank[i] − 1 ]", C.pk]], CX, 420, { size: 32, align: "center", weight: "bold", mono: true, alpha: P(5, 6) });
    },
  });

  // 12 --------------------------------------------------------------------------- Kasai run
  const runBeats = [
    "Let's run Kasai on banana. We keep one number, h: the letters we already know match. It starts at zero.",
    "i equals zero: banana. Its rank is three, so its neighbour is the suffix in place two: anana. b versus a: different. One comparison. L C P of three is zero.",
    "i equals one: anana. Its rank is two, so its neighbour is ana. a, n, a all match, then ana runs out. Three comparisons. L C P of two is three. Now we keep h minus one, which is two.",
    "i equals two: nana. Its neighbour is na. We already know two letters match, for free, and na has run out. Zero comparisons! L C P of five is two. Keep one.",
    "i equals three: ana, with neighbour a. One letter is known for free, and a runs out. Zero comparisons again. L C P of one is one. h becomes zero.",
    "i equals four: na, with neighbour banana. n versus b: different. One comparison. L C P of four is zero.",
    "i equals five: just a. It's the smallest suffix, with nothing above it, so L C P of zero stays zero.",
    "Done! The L C P array is zero, one, three, zero, zero, two. Kasai used five comparisons. The simple method needed eight.",
  ];
  SCENES.push({
    title: "Kasai, step by step on banana",
    beats: runBeats,
    draw(b, t, D) {
      const stepIndex = b - 1; // beats 1..6 = steps 0..5
      const step = stepIndex >= 0 && stepIndex < 6 ? STEPS[stepIndex] : null;
      // text strip with i and j markers
      for (let k = 0; k < 6; k++) {
        const kind = step && k === step.i ? "c" : step && k === step.j ? "p" : "n";
        tile(90 + k * 54, 130, T[k], { size: 46, kind, label: k });
      }
      txt("i", 90 + (step ? step.i : -9) * 54 + 23, 122, { size: 18, color: C.cy, align: "center", weight: "bold" });
      if (step && step.j >= 0) txt("j", 90 + step.j * 54 + 23, 122, { size: 18, color: C.pk, align: "center", weight: "bold" });

      // comparisons done so far and h
      let comps = 0;
      for (let s = 0; s < Math.min(Math.max(stepIndex, 0), 6); s++) comps += STEPS[s].compares.length;
      let h = 0;
      if (stepIndex >= 1) h = Math.max(STEPS[stepIndex - 1].hOut - 1, 0);
      if (b >= 7) h = 0;

      if (step) {
        const sel = P(b, 0.3, 0.5);
        if (step.j === -1) {
          txt("r = rank[5] = 0 → smallest suffix, nothing above", 90, 270, { size: 24, color: C.vi, alpha: sel });
          word("a", 260, 320, { size: 56, kinds: ["c"], alpha: sel });
          h = 0;
        } else {
          rich([["r = rank[" + step.i + "] = ", C.text], [String(step.r), C.vi], ["    j = SA[" + (step.r - 1) + "] = ", C.text], [String(step.j), C.pk]], 90, 262, { size: 22, mono: true, alpha: sel });
          const shownCompares = step.compares.filter((c, k) => P(b, D * 0.3 + k * 1.0, 0.2) >= 1).length;
          comps += shownCompares;
          const upper = T.slice(step.j), lower = T.slice(step.i);
          const kindAt = (k) => {
            if (k < step.hIn) return "y";
            const c = step.compares[k - step.hIn];
            if (!c || k - step.hIn >= shownCompares) return "n";
            return c.equal ? "g" : "r";
          };
          txt(`j = ${step.j}`, 230, 330, { size: 20, color: C.pk, align: "right", mono: true, alpha: sel });
          txt(`i = ${step.i}`, 230, 398, { size: 20, color: C.cy, align: "right", mono: true, alpha: sel });
          word(upper, 250, 296, { size: 56, kinds: kindAt, alpha: sel });
          word(lower, 250, 364, { size: 56, kinds: kindAt, alpha: sel });
          const ranOut = step.endReason === "ended" && P(b, D * 0.3 + step.compares.length * 1.0, 0.3) >= 1;
          if (ranOut) {
            const shorter = upper.length < lower.length ? 296 : 364;
            tile(250 + Math.min(upper.length, lower.length) * 62, shorter, "", { size: 56, kind: "e" });
          }
          h = step.hIn + step.compares.filter((c, k) => c.equal && k < shownCompares).length;
          if (step.hIn > 0) txt(`← ${step.hIn} known for free`, 580, 402, { size: 22, color: C.am, alpha: P(b, 1.2) });
        }
        const written = P(b, D * 0.72, 0.3) >= 1;
        if (written && step.j >= 0) {
          h = Math.max(step.hOut - 1, 0);
          txt(`next h = ${step.hOut} − 1 = ${h}`, 960, 330, { size: 20, color: C.am, align: "center", alpha: P(b, D * 0.8) });
        }
      }

      // h meter
      box(870, 130, 180, 150, { stroke: C.am });
      txt("h", 960, 162, { size: 22, color: C.am, align: "center", weight: "bold" });
      txt(String(h), 960, 250, { size: 76, color: C.am, align: "center", weight: "bold", mono: true });
      box(1070, 130, 160, 150, { stroke: C.gr });
      txt("comparisons", 1150, 162, { size: 17, color: C.gr, align: "center" });
      txt(String(comps), 1150, 250, { size: 64, color: C.gr, align: "center", weight: "bold", mono: true });

      // LCP cells
      txt("LCP array (index = sorted place r)", 250, 476, { size: 18, color: C.gr });
      for (let r = 0; r < 6; r++) {
        const writerStep = STEPS.findIndex((s) => s.r === r);
        const done = writerStep < stepIndex || (writerStep === stepIndex && P(b, D * 0.72, 0.3) >= 1) || b >= 7;
        cell(250 + r * 70, 512, 58, 48, done ? LCP[r] : "", { label: r, color: C.gr, stroke: writerStep === stepIndex ? C.gr : C.line, lw: writerStep === stepIndex ? 3 : 1.5 });
      }
      if (b >= 7) {
        box(820, 400, 400, 150, { stroke: C.gr, alpha: P(7, 1) });
        txt("Kasai: 5 comparisons", 1020, 455, { size: 26, color: C.gr, align: "center", weight: "bold", alpha: P(7, 1) });
        txt("simple way: 8", 1020, 505, { size: 26, color: C.rd, align: "center", weight: "bold", alpha: P(7, 2) });
      }
    },
  });

  // 13 --------------------------------------------------------------------------- Why linear
  const MS = A.analyse("mississippi");
  SCENES.push({
    title: "Why Kasai is O(n)",
    beats: [
      "Why is Kasai O of n? Every comparison either matches, which raises h by one, or fails, which ends the step.",
      "Failures: at most one per step. So at most n failures.",
      "Matches: h can never go above n, and it only goes down by one per step. So in total, h can go up at most two n times.",
      "Add them up: at most three n comparisons. That's linear, O of n. Our test checks this on a hundred thousand letters.",
      "This idea is called amortized analysis. One step can be expensive, but it pays in advance for the cheap steps that follow.",
    ],
    draw(b) {
      // h over time for mississippi
      const x0 = 120, y0 = 400, cw = 64, ch = 40;
      const ctx = S.ctx;
      txt("h during Kasai on \"mississippi\"", x0, 150, { size: 20, color: C.mut });
      ctx.strokeStyle = C.line; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0, 170); ctx.lineTo(x0, y0); ctx.lineTo(x0 + cw * 11 + 20, y0); ctx.stroke();
      const prog = P(0, 0.5, 6) * 11;
      MS.kasai.steps.forEach((s, k) => {
        if (k > prog) return;
        const x = x0 + 14 + k * cw;
        box(x, y0 - s.hIn * ch, 20, s.hIn * ch, { fill: C.am, stroke: null, r: 3 });
        box(x + 22, y0 - s.hOut * ch, 20, (s.hOut - s.hIn) * ch, { fill: C.gr, stroke: null, r: 3 });
        txt(String(k), x + 21, y0 + 22, { size: 14, color: C.mut, align: "center", mono: true });
      });
      txt("amber = carried for free, green = new matches", x0, 445, { size: 17, color: C.mut, alpha: P(0, 3) });
      const tally = (y, s, col, a) => { box(860, y, 360, 60, { alpha: a, stroke: col }); txt(s, 1040, y + 38, { size: 24, align: "center", color: col, weight: "bold", alpha: a }); };
      if (b >= 1) tally(150, "failures ≤ n", C.rd, P(1, 0.5));
      if (b >= 2) tally(230, "matches ≤ 2n", C.gr, P(2, 3));
      if (b >= 3) {
        tally(310, "total ≤ 3n  →  O(n)", C.cy, P(3, 0.5));
        txt("test: n = 100,000 → 199,988 ≤ 300,000 ✓", 1040, 410, { size: 18, align: "center", color: C.gr, alpha: P(3, 4) });
      }
      if (b >= 4) {
        txt("comparisons per step:", x0, 500, { size: 18, color: C.mut, alpha: P(4, 0.5) });
        MS.kasai.steps.forEach((s, k) => {
          const a = P(4, 1 + k * 0.15, 0.3);
          box(x0 + 200 + k * 44, 560 - s.compares.length * 14, 30, s.compares.length * 14, { fill: k === 1 ? C.rd : C.cy, stroke: null, r: 3, alpha: a });
        });
        txt("one expensive step (5), then cheap ones", 820, 545, { size: 18, color: C.mut, alpha: P(4, 3) });
      }
    },
  });

  // 14 --------------------------------------------------------------------------- Verification
  SCENES.push({
    title: "Checking the answers",
    beats: [
      "How do we know the answers are right? First, the program verifies the pairs you choose, without trusting Kasai.",
      "For a pair, it counts the shared letters directly, and checks the order using Java's own string comparison. If both agree, the pair passes.",
      "Second, there are twenty one automatic tests: known answers, boundary cases like an empty text or a single letter, and one thousand five hundred random texts compared against a slow but obviously correct method.",
      "There's even a test that breaks one value on purpose, to prove the checker really catches mistakes. Everything passes.",
    ],
    draw(b) {
      if (b <= 1) {
        txt("pair r = 4, 5", 300, 190, { size: 24, color: C.mut, alpha: P(0, 0.5) });
        const k = b === 1 ? Math.floor(clamp((S.t - 0.8) / 0.7, 0, 2)) : 0;
        word("na", 300, 220, { size: 60, kinds: (i) => (i < k ? "g" : "n"), alpha: P(0, 0.8) });
        word("nana", 300, 292, { size: 60, kinds: (i) => (i < k ? "g" : "n"), alpha: P(0, 0.8) });
        if (b === 1) {
          txt(`counted directly: ${k}`, 750, 250, { size: 26, alpha: P(1, 0.8) });
          txt("Kasai LCP[5]: 2", 750, 295, { size: 26, color: C.gr, alpha: P(1, 2.5) });
          txt("order: \"na\" < \"nana\" ✓", 750, 340, { size: 26, alpha: P(1, 4) });
          box(750, 380, 150, 60, { fill: "#0f3b2c", stroke: C.gr, alpha: P(1, 5.5) });
          txt("PASS", 825, 420, { size: 30, color: C.gr, weight: "bold", align: "center", alpha: P(1, 5.5) });
        }
        return;
      }
      const tests = ["A. known answers (banana, mississippi…)", "B. boundaries: empty, 1 letter, all same…", "C. 1,500 random texts vs brute force", "D. a planted mistake is caught", "E. ≤ 3n comparisons at n = 100,000"];
      tests.forEach((s, i) => {
        const a = i < 3 ? P(2, 1 + i * 2.2, 0.4) : P(3, i === 3 ? 0.5 : 4, 0.4);
        box(220, 150 + i * 72, 840, 58, { alpha: a });
        check(245, 180 + i * 72, a);
        txt(s, 290, 187 + i * 72, { size: 23, alpha: a });
      });
      if (b >= 3) txt("21 / 21 tests passed", CX, 540, { size: 34, color: C.gr, weight: "bold", align: "center", alpha: P(3, 6) });
    },
  });

  // 15 --------------------------------------------------------------------------- Results
  const ROWS = [[1000, 999, 499500], [2000, 1999, 1999000], [4000, 3999, 7998000], [8000, 7999, 31996000], [16000, 15999, 127992000]];
  SCENES.push({
    title: "The results: Kasai vs the simple way",
    beats: [
      "Now the real numbers, from your benchmark. On a text of only a's with one thousand letters, Kasai uses nine hundred and ninety nine comparisons. The simple method uses almost half a million.",
      "Every time the length doubles, Kasai's work doubles, but the simple method's work grows four times.",
      "At sixteen thousand letters: Kasai, about sixteen thousand. The simple method: one hundred and twenty eight million. That's eight thousand times more work.",
      "On random text the gap is smaller, about three times, but Kasai's promise is that it is never slow, whatever the input.",
    ],
    draw(b) {
      const head = ["n", "Kasai", "simple way", "ratio"];
      const xs = [220, 440, 720, 1000];
      head.forEach((h, i) => txt(h, xs[i], 160, { size: 18, color: C.mut, align: "right" }));
      ROWS.forEach(([n, k, nv], i) => {
        const a = i === 0 ? P(0, 1) : i < 4 ? P(1, 0.5 + (i - 1) * 1.1, 0.4) : P(2, 0.5, 0.4);
        const y = 205 + i * 54;
        const hl = b >= 2 && i === 4;
        txt(n.toLocaleString("en-US"), xs[0], y, { size: 24, align: "right", mono: true, alpha: a });
        txt(k.toLocaleString("en-US"), xs[1], y, { size: 24, align: "right", mono: true, color: C.gr, alpha: a });
        txt(nv.toLocaleString("en-US"), xs[2], y, { size: 24, align: "right", mono: true, color: C.rd, alpha: a, weight: hl ? "bold" : "normal" });
        txt(Math.round(nv / k).toLocaleString("en-US") + "×", xs[3], y, { size: 24, align: "right", mono: true, color: hl ? C.am : C.text, alpha: a, weight: hl ? "bold" : "normal" });
      });
      if (b >= 1) txt("n × 2  →  Kasai × 2,  simple way × 4", CX, 470, { size: 22, color: C.am, align: "center", alpha: P(1, 4.5) });
      if (b >= 3) {
        box(220, 500, 840, 70, { alpha: P(3, 0.5), stroke: C.cy });
        txt("random a/c/g/t text: Kasai ≈ 3× fewer comparisons (2.6× → 3.6×)", CX, 543, { size: 22, align: "center", alpha: P(3, 0.5) });
      }
    },
  });

  // 16 --------------------------------------------------------------------------- Code
  const CODE = [
    "for (int i = 0; i < n; i++) {",
    "    int r = rank[i];",
    "    if (r == 0) { h = 0; continue; }",
    "    int j = suffixArray[r - 1];",
    "    while (i + h < n && j + h < n) {",
    "        comparisons++;",
    "        if (text.charAt(i+h) != text.charAt(j+h)) break;",
    "        h++;",
    "    }",
    "    lcp[r] = h;",
    "    if (h > 0) h--;",
    "}",
  ];
  const CODE_FOCUS = [[0, 0], [1, 1], [2, 2], [3, 3], [4, 8], [9, 9], [10, 10]];
  SCENES.push({
    title: "Inside the Java code",
    beats: [
      "Now let's see how the Java code is organised. Each class does one job, and its name says what it builds.",
      "Suffix Array Builder sorts the suffixes with prefix doubling. Rank Array Builder flips it into the rank array.",
      "Kasai L C P Builder is the heart. The loop goes through i in text order, looks up the rank, skips the smallest suffix, finds the neighbour j, extends the match starting from h, stores the answer at L C P of r, and then does h minus minus.",
      "Naive L C P Builder is the slow method, kept for comparison. Adjacent Pair Verifier checks chosen pairs. Console Report prints the six report sections, and Main runs the menu.",
      "And Suffix Analysis dot of runs the whole pipeline in a single call: suffix array, then rank, then Kasai, then the naive method.",
    ],
    draw(b, t, D) {
      if (b === 2) {
        box(150, 130, 980, 440, { fill: "#0b1222" });
        const which = Math.min(Math.floor(clamp((t - 1.2) / ((D - 2) / 7), 0, 6)), 6);
        const [f0, f1] = CODE_FOCUS[which];
        CODE.forEach((line, k) => {
          const on = k >= f0 && k <= f1;
          if (on) box(160, 150 + k * 34, 960, 32, { fill: "#1d3a2b", stroke: null, r: 6 });
          txt(line, 180, 173 + k * 34, { size: 21, mono: true, color: on ? "#bbf7d0" : C.mut });
        });
        return;
      }
      const files = [
        ["core/SuffixArrayBuilder.java", "sort suffixes (prefix doubling)", 1, C.cy],
        ["core/RankArrayBuilder.java", "rank[SA[r]] = r", 1, C.vi],
        ["core/KasaiLcpBuilder.java", "Kasai: the heart", 2, C.gr],
        ["core/NaiveLcpBuilder.java", "simple method, to compare", 3, C.rd],
        ["verify/AdjacentPairVerifier.java", "checks chosen pairs", 3, C.am],
        ["report/ConsoleReport.java", "prints the 6 sections", 3, C.text],
        ["Main.java", "the menu", 3, C.text],
        ["model/SuffixAnalysis.java", "runs the pipeline", 4, C.pk],
      ];
      files.forEach(([f, d, k, col], i) => {
        const a = P(0, 0.5 + i * 0.3, 0.4);
        const hl = b === k || (b === 1 && k === 1);
        box(150, 130 + i * 56, 980, 48, { alpha: a, stroke: hl ? col : C.line, lw: hl ? 3 : 1.5 });
        txt(f, 175, 162 + i * 56, { size: 21, mono: true, color: hl ? col : C.text, alpha: a });
        txt(d, 1105, 162 + i * 56, { size: 19, color: C.mut, align: "right", alpha: a });
      });
    },
  });

  // 17 --------------------------------------------------------------------------- Recap
  SCENES.push({
    title: "Run it, and the three things to remember",
    beats: [
      "To run it, double click run dot bat, or type run dot bat dash dash text banana. Test dot bat runs all the tests. And web slash index dot html opens the animated demo.",
      "Let's recap the three things to remember.",
      "One: the suffix array is the sorted start positions, and the rank array is its reverse.",
      "Two: the L C P of the next suffix is at least this one minus one, so Kasai carries h forward.",
      "Three: at most three n comparisons, so Kasai is O of n, while the simple way is O of n squared. The whole program is O of n log squared n, because of the sorting.",
      "That's your whole project, from start to finish. You've got this, Fauzan. Good luck in your viva!",
    ],
    draw(b) {
      if (b === 0) {
        box(220, 170, 840, 300, { fill: "#05080f" });
        ["> run.bat", "> run.bat --text banana", "> test.bat", "open web/index.html"].forEach((l, i) =>
          txt(l, 260, 230 + i * 62, { size: 28, mono: true, color: i === 3 ? C.cy : C.gr, alpha: P(0, 1 + i * 2.2, 0.4) }));
        return;
      }
      const cards = [
        ["1", "SA = sorted starts", "rank = its reverse", C.cy],
        ["2", "LCP(next) ≥ LCP − 1", "so carry h", C.am],
        ["3", "≤ 3n → O(n)", "simple way O(n²)", C.gr],
      ];
      cards.forEach(([n, l1, l2, col], i) => {
        const a = P(2 + i, 0.2, 0.5);
        const x = 110 + i * 360;
        box(x, 200, 330, 230, { alpha: a, stroke: col, lw: 2 });
        txt(n, x + 30, 260, { size: 44, color: col, weight: "bold", alpha: a });
        txt(l1, x + 165, 330, { size: 25, align: "center", weight: "bold", alpha: a });
        txt(l2, x + 165, 375, { size: 22, align: "center", color: C.mut, alpha: a });
      });
      if (b >= 5) txt("Good luck, Fauzan!", CX, 520, { size: 44, align: "center", weight: "bold", color: C.cy, alpha: P(5, 2) });
    },
  });

  window.SCENES = SCENES;
})();
