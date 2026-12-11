# Presenting script (about 8–10 minutes)

Open two things before you start: `docs/Presentation.pdf` and `web/index.html` (or the Pages link).
Keep a terminal ready in the project folder.

| Slide | Say this (short) |
|---|---|
| 1 Title | "I am Fauzan Baig, roll number 150096724092. My case study is the Suffix Similarity Report using Kasai's LCP algorithm." |
| 2 Problem | "The team wants, for every pair of neighbouring suffixes in sorted order, how many starting letters they share. That is the LCP array. The biggest value gives the longest repeated piece of text." |
| 3 Key terms | Point at the table. "A suffix is the end of the text from some position. Sorted, their start positions give the suffix array. Rank is the reverse lookup. LCP is what each row shares with the row above, shown in green." |
| 4 Design | "Four classes, one job each: sort the suffixes, invert to rank, Kasai for LCP, then an independent verifier. I also kept the naive method, to compare." |
| 5 Prefix doubling | "Sorting is done by 1 letter, then 2, then 4, reusing the ranks from the last round. For banana, two rounds are enough." |
| 6 The idea | **The most important slide.** "If anana and ana share 3 letters, dropping the first letter gives nana and na, which still share 2. So the next step starts from h − 1 instead of 0." |
| 7 Code | "That idea is the line `if (h > 0) h--`. We go in text order, use rank to find the neighbour above, extend from h, and write LCP at position r." |
| 8 Dry run | Walk rows 1 → 2 → 3. "At i = 2 and i = 3, zero comparisons: the letters were already known. 5 comparisons instead of 8." |
| 9 **Live demo** | Switch to the browser (see below). |
| 10 Tests | "Six input/output examples, four of them boundary cases. 21 automated tests, including 1,500 random texts against brute force, all pass." |
| 11 Complexity | "Kasai does at most 3n comparisons, so it is linear. On 'aaaa', n = 16,000: 15,999 against 128 million." |
| 12 Why Kasai | "Exact, linear, about 15 lines, and it uses only the arrays the team already asked for. A suffix tree is also linear, but heavier." |
| 13 Summary | Read the three cards. "Thank you." |

## Live demo order (about 2 minutes)

1. Type **banana** and press Analyse. Stage 1: the suffixes slide into order.
2. Stage 2: hover a rank cell to show the link to SA.
3. Stage 3, **Kasai live**: press Reset, then step with **→** while talking. Stop at i = 2 and point at the amber tiles and h = 2.
4. Stage 4: click a pair chip, then **Verify all**.
5. Type **aaaaaaaaaaaa**. Stage 5: the naive bar is far longer. Hover the growth chart.
6. Optional: run Java in the terminal:

```bash
./run.sh --text mississippi
```

Keyboard on the Kasai stage: Space = play/pause, ← → = step, R = reset.

## If something goes wrong
- No internet: `web/index.html` works offline, opened straight from the folder.
- Java missing: show `docs/sample-output/` (real saved outputs).
