# Suffix Similarity Report: Kasai LCP

**Case Study 89 · CO3 · Data Structures and Algorithms III · B.Tech CSE 2024–28, Semester V**

| | |
|---|---|
| **Student** | Fauzan Baig |
| **Roll No.** | 150096724092 |
| **Cohort** | Elon Musk |

> A text analytics team needs the common-prefix lengths of consecutive suffixes in sorted order.
> This project builds the **suffix array**, the **rank array** and the **LCP array** (with **Kasai's algorithm**)
> for any input text, verifies the results independently, and shows the whole process as a live animation.

---

## Deliverables: where each one is

| Deliverable asked for | Where it is |
|---|---|
| Java source code: complete, runnable, console-based, meaningful comments | [`src/kasai/`](src/kasai): run with `run.bat` / `./run.sh` |
| Algorithm design: pseudocode and a diagram / state representation | [`docs/Case_Study_89_Report.pdf`](docs/Case_Study_89_Report.pdf), Sections 3–4 (pseudocode, flowchart, h-state diagram, doubling table) |
| Test report: ≥ 3 input/output examples, a boundary case, a manual dry run | Report Sections 5–6; real program output in [`docs/sample-output/`](docs/sample-output) |
| Analysis: justification, complexity, assumptions, SA / rank / LCP output | Report Sections 7–9 |
| Generate SA, rank and LCP arrays | Program sections 2, 3 and 6 of every report |
| Normal and boundary cases | `run --examples`: banana, mississippi, `a`, `aaaaa`, `abcde`, empty text |
| Verify selected adjacent suffix pairs | Program section 5 (choose pairs, `all`, or a default pick) + web demo stage 4 |
| Complexity vs the straightforward approach | `run --bench` + report Section 8 + web demo stage 5 |

**Live demo online:** https://forgefriendt.github.io/kasai-DSA/

Extra material: [Project Walkthrough](docs/Project_Walkthrough.pdf) (what was asked → what was built) · [Code & Concepts Tutor](docs/Code_and_Concepts_Tutor.pdf) (every concept and every line of code explained) · [Learning Guide](docs/Learning_Guide.pdf) (start here if new to the topic) ·
[Presentation](docs/Presentation.pdf) · [Presenting script](docs/Presenting_Script.md) · [Live web demo](web/index.html)

---

## Run it

Needs **Java 8 or newer** (`java -version` to check). No libraries, no build tool.

**Mac: one file does everything:** double-click **`Start.command`**.
It opens the web demo, checks Java (and opens the download page if it's missing), compiles, and shows a menu
(run the program, banana, examples, tests, benchmark, open the PDFs).
First time only: macOS may block it. Right-click → **Open** → **Open**.

**Windows**
```bat
run.bat
```
**Mac / Linux**
```bash
./run.sh
```

That opens the menu:

```
  1) Analyse a text
  2) Run built-in examples (normal + boundary cases)
  3) Benchmark: Kasai vs naive
  4) Exit
```

Shortcuts: `run.bat --text banana` · `run.bat --examples` · `run.bat --bench`

**Run the tests** (21 checks, including 1,500 random texts against brute force):
```bat
test.bat
```

## Web demo (live animation)

Open `web/index.html` in any browser, by double-clicking it. Nothing to install. Six stages:

1. **Suffixes**: all suffixes appear, then slide into sorted order → suffix array
2. **Rank**: each SA entry flies to its rank cell (`rank[SA[r]] = r`); hover to link partners
3. **Kasai live**: play / pause / step / scrub; the carried `h` is shown as free characters; the LCP array fills in
4. **Verify**: pick any adjacent pair and watch it being checked character by character
5. **Kasai vs naive**: comparison counts on your text, and a growth chart up to n = 400
6. **Why Kasai**: the complexity and the justification

Share a text with a link: `index.html#t=mississippi`.

**Online:** every push to `main` publishes `web/` to GitHub Pages (`.github/workflows/pages.yml`).
One-time setup: repository **Settings → Pages → Source: GitHub Actions**.
After that the demo is at https://forgefriendt.github.io/kasai-DSA/

---

## How the code is organised

```
src/kasai/
├── Main.java                       menu + command-line options (entry point)
├── core/                           the algorithms, one per file
│   ├── SuffixArrayBuilder.java     suffix array by prefix doubling       O(n log² n)
│   ├── RankArrayBuilder.java       rank = inverse of suffix array        O(n)
│   ├── KasaiLcpBuilder.java        Kasai's LCP algorithm                 O(n)
│   └── NaiveLcpBuilder.java        straightforward LCP, for comparison   O(n²)
├── model/                          plain data holders
│   ├── SuffixAnalysis.java         runs the pipeline, keeps all results for one text
│   ├── LcpResult.java              LCP array + comparison count + dry-run steps
│   └── KasaiStep.java              one row of the dry-run state table
├── verify/
│   └── AdjacentPairVerifier.java   checks pairs WITHOUT using the arrays (ground truth)
├── report/
│   └── ConsoleReport.java          prints all tables
└── bench/
    └── ComplexityBenchmark.java    Kasai vs naive on growing inputs

test/kasai/KasaiTestSuite.java      self-contained tests (no JUnit needed)
web/                                live demo: index.html, css/, js/ (one file per stage)
tools/check-web-matches-java.js     proves the web demo and Java give identical results
video/                              source of the narrated explainer video (see video/README.md)
docs/                               report, learning guide, presentation (PDF), sample outputs
docs/src/                           HTML sources of the PDFs (rebuild: node tools/build-docs.js)
.github/workflows/                  CI (build + tests) and Pages deployment
```

Pipeline for every input:

```
text ──► SuffixArrayBuilder ──► RankArrayBuilder ──► KasaiLcpBuilder ──► AdjacentPairVerifier ──► ConsoleReport
            SA[r]                  rank[i]              LCP[r]              PASS / FAIL
```

## Example: `banana`

```
     r | SA[r] | LCP[r] | suffix
     0 |     5 |      - | a
     1 |     3 |      1 | [a]na
     2 |     1 |      3 | [ana]na
     3 |     0 |      0 | banana
     4 |     4 |      0 | na
     5 |     2 |      2 | [na]na

  Suffix array : [5, 3, 1, 0, 4, 2]
  Rank array   : [3, 2, 5, 1, 4, 0]
  LCP array    : [0, 1, 3, 0, 0, 2]
```

## Complexity in one table

| Step | Time | Extra memory |
|---|---|---|
| Suffix array (prefix doubling) | O(n log² n) | O(n) |
| Rank array | O(n) | O(n) |
| **LCP with Kasai** | **O(n)**: at most 3n comparisons | O(n) |
| LCP the straightforward way | O(n²): n(n−1)/2 on `aaa…a` | O(n) |

Measured (`run --bench`, text `aaa…a`, n = 16,000): Kasai **15,999** comparisons, naive **127,992,000**.

## Assumptions

- Input is one line of text; any characters, including spaces. An empty text gives empty arrays.
- Order is Java's `String.compareTo` (UTF-16 code units): space < digits < capitals < small letters. Case-sensitive.
- No sentinel `$` is needed: a suffix that is a prefix of another sorts first (`"an" < "ana"`).
- `LCP[r]` is the common-prefix length of sorted suffixes `r−1` and `r`; `LCP[0] = 0`. All indices are 0-based.
