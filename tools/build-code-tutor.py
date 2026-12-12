"""
Builds docs/src/code-tutor.html: every source file shown in chunks, each chunk followed by a
plain-language explanation. The code is read from the real files, so line numbers always match.

    python3 tools/build-code-tutor.py      then      node tools/build-docs.js   (makes the PDF)

Each file below is a list of (anchor, explanation). A chunk starts at the first line (after the
previous chunk) whose stripped text begins with `anchor`, and runs until the next chunk starts.
"""
import html
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent

# --------------------------------------------------------------------------------------------
# PART B: line-by-line explanations
# --------------------------------------------------------------------------------------------
FILES = [
# ============================================================================== KasaiLcpBuilder
("src/kasai/core/KasaiLcpBuilder.java",
 "Kasai's algorithm: builds the LCP array in O(n) by carrying h from one suffix to the next.",
 "This is <b>the heart of the case study</b>. If you learn only one file, learn this one.",
[
("package kasai.core;",
 "<b>package</b> = the folder this file lives in (<code>src/kasai/core</code>). It works like a surname for the class, "
 "so its full name is <code>kasai.core.KasaiLcpBuilder</code>.<br><b>import</b> = \"I'm going to use these classes from elsewhere\": "
 "<code>ArrayList</code>/<code>List</code> (Java's growable lists) and our own <code>KasaiStep</code>, <code>LcpResult</code>."),
("/**",
 "A <b>comment</b> (Java ignores everything between <code>/**</code> and <code>*/</code>). It is the algorithm's proof written for humans: "
 "the key fact <i>LCP(i+1) ≥ LCP(i) − 1</i> and why the total work is ≤ 3n. Part A §11–12 explains both slowly."),
("public final class KasaiLcpBuilder",
 "<b>public</b>: other packages may use it. <b>final</b>: nobody can extend (subclass) it. "
 "The <b>private constructor</b> <code>private KasaiLcpBuilder() { }</code> means nobody can write <code>new KasaiLcpBuilder()</code>. "
 "That's on purpose: the class is just a container for one <b>static</b> method, like Java's <code>Math</code> class (a \"utility class\")."),
("/**",
 "Documentation for the method's four inputs (<code>@param</code> lines). <code>recordSteps</code> exists so the same code can "
 "(a) run fast in the benchmark (<code>false</code>) and (b) save every step for the dry-run table (<code>true</code>)."),
("public static LcpResult build(",
 "The method signature. <b>static</b>: you call it on the class, <code>KasaiLcpBuilder.build(...)</code>, with no object needed. "
 "It returns an <code>LcpResult</code>, a small box holding three things: the LCP array, the comparison count, and the steps."),
("int n = text.length();",
 "<b>Setup.</b><br>• <code>n</code> = number of characters.<br>"
 "• <code>new int[n]</code> makes an array of n integers. <b>Java fills new int arrays with 0</b>, which is why <code>LCP[0]</code> is 0 without us writing it.<br>"
 "• <code>recordSteps ? new ArrayList…(n) : null</code> is the <b>ternary operator</b>: <i>condition ? valueIfTrue : valueIfFalse</i>. "
 "We only make the list if we need it.<br>"
 "• <code>long totalComparisons</code>: <code>long</code> holds bigger numbers than <code>int</code> (up to 9×10¹⁸), so a count never overflows."),
("int h = 0;",
 "<b>h is Kasai's memory</b>: how many characters we already <i>know</i> match at the start of the next step. "
 "It lives <b>outside</b> the loop, so its value survives from one i to the next. That survival is the whole trick."),
("// Visit suffixes in TEXT order",
 "The main loop: <code>i</code> = 0, 1, 2, … n−1, the suffixes in the order they start in the text (<b>not</b> sorted order).<br>"
 "<code>r = rankArray[i]</code>: where suffix i sits in sorted order. This lookup is O(1), and it's the reason we built the rank array. "
 "Without it we'd have to search the suffix array for i every time (O(n) each, O(n²) total).<br>"
 "<i>banana, i = 0:</i> rank[0] = 3, so \"banana\" is 4th in sorted order."),
("// The smallest suffix has nobody above",
 "<b>Special case r = 0</b>: suffix i is the smallest of all, so there is no suffix above it to compare with.<br>"
 "• <code>LCP[0]</code> stays 0 (already 0 from <code>new int[n]</code>).<br>"
 "• <code>h = 0</code>: the carried value only makes sense if there is an upper neighbour, so we reset it to the safe value 0.<br>"
 "• If recording, save a step with <code>NO_PREVIOUS_SUFFIX</code> (−1) as j.<br>"
 "• <b>continue</b> = skip the rest of this loop round and go to the next i.<br><i>banana:</i> this happens at i = 5 (\"a\")."),
("int j = suffixArray[r - 1];",
 "<code>j</code> = the start of the suffix <b>directly above</b> suffix i in sorted order (sorted position r−1).<br>"
 "<code>carriedLength = h</code> remembers how many characters we got for free (h_in, shown in the dry-run table). "
 "<code>comparisonsThisStep</code> counts the work done in this step only.<br><i>banana, i = 1:</i> r = 2, so j = SA[1] = 3 (\"ana\")."),
("// Extend the match",
 "<b>The comparing loop.</b> It starts at offset <b>h</b>, not 0, because the first h characters are already known to be equal.<br>"
 "• <code>i + h &lt; n &amp;&amp; j + h &lt; n</code>: neither suffix has run out of characters. Without this check, "
 "<code>charAt</code> would crash with <i>StringIndexOutOfBoundsException</i>.<br>"
 "• Each time round we do one character comparison, so count it.<br>"
 "• Characters differ: <b>break</b> (leave the loop). The match length is h.<br>"
 "• Characters equal: <code>h++</code> (one more matching character) and go again.<br>"
 "<i>banana, i = 1:</i> compares a=a, n=n, a=a, so h becomes 3. Then \"ana\" has ended (j+h = 6 = n), so the loop stops: 3 comparisons."),
("lcp[r] = h;",
 "Store the answer at index <b>r</b> (the sorted position), <b>not i</b>. Because i goes 0, 1, 2… but r jumps around "
 "(banana: 3, 2, 5, 1, 4, 0), the LCP array fills up <b>out of order</b>. Then add this step's comparisons to the total and save the step row."),
("// Moving to suffix i+1",
 "<b>The key line of the whole project.</b> The next suffix (i+1) is this one minus its first character, "
 "so it loses at most one of the h matches: <i>LCP(i+1) ≥ h − 1</i>. We keep h − 1 for the next round.<br>"
 "The <code>if (h &gt; 0)</code> guard stops h going negative when h is already 0.<br>"
 "<i>banana:</i> after i = 1 (h = 3), h becomes 2, so step i = 2 starts already knowing \"na\" = \"na\"."),
("return new LcpResult(lcp, totalComparisons, steps);",
 "Package the three results into one object and hand them back. The closing braces end the method and the class."),
]),

# ============================================================================ SuffixArrayBuilder
("src/kasai/core/SuffixArrayBuilder.java",
 "Sorts all suffixes using prefix doubling and returns their start positions (the suffix array).",
 "Read Part A §8 first; it traces this exact code on \"banana\".",
[
("package kasai.core;",
 "Package line and imports: <code>Arrays</code> (has <code>sort</code>) and <code>Comparator</code> (an object that says which of two things comes first)."),
("/**",
 "Comment: what a suffix array is (banana example) and <b>why prefix doubling</b>. Sorting the suffix strings directly costs up to n per comparison "
 "(O(n² log n)) and O(n²) memory. Doubling compares two small numbers instead, so each comparison is O(1)."),
("public final class SuffixArrayBuilder",
 "Class declaration, then the constant <code>ENDED = -1</code>. <b>static final</b> = one shared value that never changes (a constant).<br>"
 "Why −1? Every real rank is ≥ 0 (character codes, then 0, 1, 2…). So −1 is smaller than all of them, and a suffix that has "
 "<b>run out of characters sorts first</b>, exactly like the dictionary: \"an\" before \"ana\". This replaces the classic \"$\" sentinel. "
 "Private constructor: utility class, as before."),
("public static int[] build(String text)",
 "Takes the text, returns an <code>int[]</code> (the suffix array). <b>Boundary case:</b> empty text returns an empty array immediately."),
("// order[r]",
 "Three arrays:<br>• <code>order</code>: the suffixes' start positions, which we'll keep re-sorting. "
 "It is <code>Integer[]</code> (objects), not <code>int[]</code>, because Java's <code>Arrays.sort</code> with a custom Comparator only works on object arrays.<br>"
 "• <code>rank[i]</code>: suffix i's group number, judged by its first k characters. Equal beginnings get equal ranks.<br>"
 "• <code>nextRank</code>: scratch space for the new ranks, so we don't overwrite <code>rank</code> while still reading it."),
("// Round 0",
 "Start: <code>order</code> = 0, 1, 2, … (unsorted). <code>rank[i] = text.charAt(i)</code>: a <code>char</code> automatically becomes its "
 "number code ('a' = 97, 'b' = 98, 'n' = 110). So the first ranks simply mean \"sorted by the first character\"."),
("for (int k = 1; ; k *= 2)",
 "The doubling loop: k = 1, 2, 4, 8, … It has no stop condition between the semicolons; it stops at a <code>break</code> inside.<br>"
 "At the start of a round, rank describes the first <b>k</b> characters. The comparator looks at the pair "
 "(rank[i], rank[i+k]) = (first k chars, next k chars), which describes the first <b>2k</b> characters. "
 "<code>Arrays.sort</code> sorts <code>order</code> by that rule (O(n log n))."),
("// Re-number",
 "Give out the new ranks by walking the freshly sorted list:<br>• the first suffix gets 0;<br>"
 "• each next suffix gets the <b>same</b> rank as the one before if their pairs are equal, otherwise <b>one more</b>.<br>"
 "Since the list is sorted, compare() is either 0 (equal) or negative (strictly before), so <code>&lt; 0</code> means \"different\". "
 "<code>System.arraycopy</code> then copies nextRank into rank quickly."),
("boolean allRanksDistinct",
 "<b>Stop check.</b> Ranks are handed out as 0, 1, 2… without gaps, so if the last one is n−1, all n suffixes have different ranks "
 "and the order is final. <code>k &gt;= n</code> is a safety stop: 2k ≥ 2n characters is longer than any suffix. "
 "<i>banana</i> stops after k = 2 (two rounds)."),
("int[] suffixArray = new int[n];",
 "Copy the sorted <code>Integer[]</code> into a plain <code>int[]</code> (Java unboxes each Integer to int) and return it."),
("/**",
 "Comment for the comparator: compare by the first half, and if that ties, by the second half. ENDED makes the shorter suffix come first."),
("private static Comparator<Integer> compareByFirst2kChars",
 "Builds the comparison rule. <code>new Comparator&lt;Integer&gt;() { … }</code> is an <b>anonymous class</b>: a one-off class written in place. "
 "Its <code>compare(a, b)</code> must return a <b>negative</b> number if a comes first, <b>0</b> if they are equal, or <b>positive</b> if b comes first.<br>"
 "1. First halves differ? Decide by <code>rank[a]</code> vs <code>rank[b]</code>.<br>"
 "2. Tied? Decide by the second halves <code>rank[a+k]</code> vs <code>rank[b+k]</code>, using ENDED if the suffix is too short.<br>"
 "<code>Integer.compare</code> is used instead of subtraction (safer: no overflow). "
 "The <code>final</code> parameters are required because the anonymous class uses them (a Java 8 rule)."),
]),

# ============================================================================== RankArrayBuilder
("src/kasai/core/RankArrayBuilder.java",
 "Turns the suffix array around: rank[SA[r]] = r.",
 "Three lines of real logic. It is the 'reverse phone book' of the suffix array.",
[
("package kasai.core;", "Package line."),
("/**",
 "Comment: SA answers \"<i>who</i> is r-th?\", rank answers \"<i>where</i> is suffix i?\". Banana: SA[3] = 0, so rank[0] = 3. "
 "Kasai needs it to jump from text position i to its sorted neighbour in one step."),
("public final class RankArrayBuilder", "Utility class with a private constructor."),
("public static int[] build(int[] suffixArray)",
 "Make an array the same size. For every sorted position r, the suffix there starts at <code>textPosition = SA[r]</code>, "
 "so write <code>rank[textPosition] = r</code>. One pass: <b>O(n)</b>.<br>"
 "<i>banana:</i> SA = [5,3,1,0,4,2] gives rank[5]=0, rank[3]=1, rank[1]=2, rank[0]=3, rank[4]=4, rank[2]=5, so rank = [3,2,5,1,4,0]."),
]),

# =============================================================================== NaiveLcpBuilder
("src/kasai/core/NaiveLcpBuilder.java",
 "The straightforward O(n²) LCP method, kept only to compare with Kasai.",
 "Notice how similar it looks to Kasai. The <b>one</b> difference is that it restarts at 0 every time.",
[
("package kasai.core;", "Package line and import of <code>LcpResult</code>."),
("/**",
 "Comment: compare each sorted neighbour pair from character 0. On \"aaaa…a\" neighbours share 1, 2, …, n−1 characters, "
 "so the total is 1 + 2 + … + (n−1) = <b>n(n−1)/2</b>, which is O(n²)."),
("public final class NaiveLcpBuilder", "Utility class."),
("public static LcpResult build(String text, int[] suffixArray)",
 "Setup: n, an LCP array of zeros, and the comparison counter."),
("for (int r = 1; r < n; r++)",
 "For every sorted position r from 1 (r = 0 has no neighbour): <code>a</code> = the suffix above, <code>b</code> = this suffix. "
 "<code>length = 0</code>: <b>always start from zero</b>, which is the waste Kasai avoids. Then the same compare-until-mismatch loop as Kasai. "
 "Store <code>lcp[r] = length</code>."),
("return new LcpResult(lcp, totalComparisons, null);",
 "Return the result. <code>null</code> for steps, because the naive method has no dry-run table."),
]),

# ===================================================================================== KasaiStep
("src/kasai/model/KasaiStep.java",
 "One row of the Kasai dry-run (state) table.",
 "A plain data holder. The program's section 4 prints a list of these.",
[
("package kasai.model;", "This file is in the <code>model</code> package (plain data, no algorithms)."),
("/**",
 "Comment listing the six columns of the state table: i, r, j, h_in, h_out (= LCP[r]) and comparisons."),
("public final class KasaiStep",
 "<code>NO_PREVIOUS_SUFFIX = -1</code> marks \"no j\" (the r = 0 row).<br>"
 "Six <b>public final</b> fields: anyone can read them, but nobody can change them after creation. Such an object is called <b>immutable</b>."),
("public KasaiStep(int textPosition",
 "The <b>constructor</b>: runs when you write <code>new KasaiStep(…)</code>. <code>this.rank = rank</code> means "
 "\"copy the parameter into the object's field of the same name\"."),
("public boolean hasPreviousSuffix()", "True for every row except the r = 0 row."),
("/** Short plain-English",
 "Builds the \"what happened\" sentence for the table:<br>• no j: \"first in sorted order… h reset to 0\";<br>"
 "• otherwise: \"skipped h_in known char(s)\" (if any), then either \"a suffix ran out\" (0 comparisons) or \"matched X more\", "
 "then \"LCP[r] = h\". <code>newlyMatched = lcpLength − carriedLength</code> = characters found in <i>this</i> step."),
]),

# ===================================================================================== LcpResult
("src/kasai/model/LcpResult.java",
 "The 'answer box' both LCP methods return.",
 "",
[
("package kasai.model;", "Package line and imports (<code>Collections</code> helpers, <code>List</code>)."),
("/**",
 "Comment fixing the <b>convention</b> used everywhere: <code>lcp[r]</code> = common prefix of sorted positions r−1 and r; <code>lcp[0] = 0</code>."),
("public final class LcpResult",
 "Three read-only fields: the array, the comparison count, and the steps.<br>Constructor: if steps is null (naive, or Kasai without recording), store an "
 "<b>empty list</b> so other code never has to check for null. Otherwise wrap it as <b>unmodifiable</b>, so no one can accidentally change the table later."),
]),

# ================================================================================ SuffixAnalysis
("src/kasai/model/SuffixAnalysis.java",
 "Runs the whole pipeline for one text and keeps every result.",
 "<code>SuffixAnalysis.of(\"banana\")</code> is the one call that does everything.",
[
("package kasai.model;", "Imports the four algorithm classes from <code>core</code>."),
("/**",
 "Comment: the three required arrays and the fact that SA and rank are <b>inverses</b>: rank[SA[r]] = r and SA[rank[i]] = i."),
("public final class SuffixAnalysis",
 "Fields: the text, both arrays, and the two LCP results (Kasai and naive). The constructor is <b>private</b>, "
 "so the only way to make one is through <code>of(...)</code>."),
("/** Runs the full pipeline",
 "<b>The pipeline</b>, a <i>static factory method</i>: build the SA, then rank from SA, then Kasai (with steps), then naive (for comparison), then wrap it all up. "
 "The order matters: each step needs the previous one."),
("public int length()", "Small helpers: the text length, and the LCP array (Kasai's)."),
("/** The suffix that sits",
 "<code>text.substring(SA[r])</code> = the actual suffix text at sorted position r (from that start to the end)."),
("/** Sorted position of the adjacent pair",
 "Finds the r with the biggest LCP value (scan r = 1 … n−1, keep the best). Returns −1 when n &lt; 2 (there are no pairs)."),
("/**",
 "<b>Longest repeated substring</b> = the common prefix at that best r. Why does this work? A piece of text that appears twice is a common prefix of "
 "two suffixes, and the suffixes sharing the most are always <b>neighbours</b> in sorted order. So the biggest LCP value gives the answer. "
 "<code>substring(start, start + lcp[r])</code> cuts it out. If the best is 0, nothing repeats, so it returns \"\"."),
]),

# ========================================================================== AdjacentPairVerifier
("src/kasai/verify/AdjacentPairVerifier.java",
 "Checks chosen sorted neighbour pairs using plain String operations, so it doesn't trust Kasai.",
 "This answers the objective <i>\"verify selected adjacent suffix pairs\"</i>.",
[
("package kasai.verify;", "Package and imports."),
("/**",
 "Comment: two checks per pair. <b>Order</b>: <code>upper.compareTo(lower) &lt; 0</code>. <b>LCP</b>: counting directly equals LCP[r]."),
("public final class AdjacentPairVerifier", "Utility class."),
("/** The outcome of checking one adjacent pair. */",
 "<b>PairCheck</b> is a <i>nested static class</i>, a small class inside another, used for one pair's result: the position r, both suffix strings, "
 "Kasai's value, the directly counted value, and whether the order was right."),
("public boolean passed()",
 "A pair passes only if the order is right <b>and</b> the two counts agree. <code>commonPrefix()</code> returns the shared text itself, for printing."),
("/** Checks one pair.",
 "Gets the two suffix strings at r−1 and r, counts their common prefix <b>itself</b> (<code>countCommonPrefix</code>), checks order with Java's own "
 "<code>compareTo</code>, and records Kasai's value next to it. It uses the SA only to know <i>which</i> two suffixes to look at. "
 "Their order and shared length are checked independently, so a wrong SA order or a wrong LCP both show up as FAIL."),
("/** Checks the given sorted positions",
 "Same check for a list of positions. Invalid ones (outside 1…n−1) are skipped. <code>for (int r : list)</code> is the \"for each\" loop."),
("/** Checks every adjacent pair", "Builds the list 1…n−1 and checks them all (used for \"all\" and in the tests)."),
("/**",
 "<b>Default selection</b> when the user just presses Enter: first pair (1), middle (n/2), last (n−1) and the longest-LCP pair. "
 "With n &lt; 2 there are no pairs, so it returns an empty list (boundary case)."),
("private static void addIfNew", "Adds a number only if it isn't already in the list (avoids checking a pair twice)."),
("/** Character-by-character",
 "The <b>ground truth</b>: count equal characters from the start until one string ends or a character differs. Short, simple, and clearly correct."),
]),

# ========================================================================================== Main
("src/kasai/Main.java",
 "The program's front door: the menu and the command-line options.",
 "Nothing algorithmic here; it decides <i>what</i> to run.",
[
("package kasai;",
 "Imports: lists, <code>Arrays</code>, <code>Scanner</code> (reads keyboard input), and our own classes."),
("/**", "Comment: how to run the program, and the pipeline in one picture."),
("public final class Main",
 "<b>EXAMPLES</b> is a 2-D array: each row is {text, reason}. These are the 6 built-in normal and boundary cases that <code>--examples</code> runs."),
("public static void main(String[] args)",
 "<b>main</b> is where every Java program starts. <code>args</code> holds the words typed after the command.<br>"
 "• No words: open the menu.<br>• Otherwise the first word is the <b>mode</b> and the rest is joined into the text "
 "(so <code>--text to be</code> gives \"to be\").<br>"
 "• <code>--text</code>, <code>--examples</code>, <code>--bench</code>, <code>--json</code> (used by the web checker) and <code>--help</code> each call one method.<br>"
 "• Anything else: treat all the words as the text."),
("// ---------------------------------------------------------------------------- interactive menu",
 "<b>The menu.</b> <code>while (true)</code> repeats forever until a <code>return</code>. It prints the 4 options and asks for a choice.<br>"
 "• <code>null</code> (input closed) or \"4\": say Goodbye and stop.<br>"
 "• <b>switch</b> on the text: \"1\" asks for the text, then which pairs to verify, then analyses. \"2\" runs the examples. \"3\" runs the benchmark. "
 "<code>default</code> handles anything else. <code>break</code> ends each case."),
("// ----------------------------------------------------------------------------------- actions",
 "<code>analyseAndPrint</code>: run the pipeline, work out which pairs to verify, print the full report.<br>"
 "<code>runExamples</code>: for each example, print a banner and analyse it with <b>all</b> pairs verified."),
("/**",
 "<b>parsePairChoice</b> turns the user's answer into positions:<br>• empty: the default pick;<br>• \"all\": every pair;<br>"
 "• otherwise split on spaces/commas (<code>\"[\\\\s,]+\"</code> is a <i>regular expression</i> meaning \"one or more spaces or commas\"). "
 "Each piece goes through <code>Integer.parseInt</code>. <b>try/catch NumberFormatException</b> catches non-numbers (\"abc\") without crashing. "
 "Out-of-range numbers are reported and skipped."),
("private static void printJson",
 "Prints the arrays as JSON text, e.g. <code>{\"sa\":[5,3,1,0,4,2],…}</code>. The web checker compares this with the JavaScript version."),
("// ----------------------------------------------------------------------------------- helpers",
 "<code>ask</code>: show a prompt, read one line. It returns <code>null</code> if input ended, so the program never crashes on end of input.<br>"
 "<code>joinFrom</code>: glue words back together with spaces using a <b>StringBuilder</b> (an efficient way to build text piece by piece)."),
("private static void printBanner()", "Prints the title box and the help text. Plain output only."),
]),

# ================================================================================= ConsoleReport
("src/kasai/report/ConsoleReport.java",
 "Prints the 6 report sections as tables.",
 "This is presentation code. Know what each section shows; the formatting details matter less.",
[
("package kasai.report;", "Imports."),
("/**", "Comment listing the 6 sections, in print order."),
("public final class ConsoleReport",
 "Two constants: suffixes longer than 40 characters are shortened with \"...\", and the dry-run table is only printed when n ≤ 60, so the screen stays readable."),
("public static void printFullReport",
 "Prints the sections in order. <b>Boundary case:</b> for empty text it prints the input and the message \"all three arrays are empty\", then stops (<code>return</code>)."),
("// ----------------------------------------------------------------------------------- 1. input",
 "Section 1: the text, n, and two aligned rows (positions and characters). <code>pad</code> right-aligns each cell; <code>visible</code> shows a space as <code>' '</code>."),
("// ------------------------------------------------------------------- 2. suffix array + LCP",
 "Section 2: one row per sorted position r, showing r, SA[r], LCP[r] (\"-\" for r = 0) and the suffix. The first LCP[r] characters are wrapped in "
 "<b>[brackets]</b>: that's the part shared with the row above.<br><code>printf(\"%4d | %5d | %6s | %s%n\", …)</code>: <code>%4d</code> = whole number padded to 4 wide, "
 "<code>%s</code> = text, <code>%n</code> = new line."),
("// ------------------------------------------------------------------------------ 3. rank array",
 "Section 3: rank[i] for every position, then the <b>inverse check</b>: loop over r and confirm rank[SA[r]] == r. "
 "<code>a &amp;= b</code> means a = a AND b (it stays true only if every check is true)."),
("// ---------------------------------------------------------------------------- 4. Kasai dry run",
 "Section 4: prints the saved <code>KasaiStep</code> rows: i, r, j (\"none\" for r = 0), h_in, comparisons, LCP and the explanation sentence. "
 "This is the <b>state table</b> from your report."),
("// ------------------------------------------------------------------------ 5. pair verification",
 "Section 5: for each checked pair, PASS/FAIL, both suffixes, the common prefix, both counts and the order check, then \"X of Y passed\". "
 "For n &lt; 2 it says there are no pairs."),
("// ----------------------------------------------------------------------------------- 6. summary",
 "Section 6: the three required arrays (<code>Arrays.toString</code> prints [5, 3, 1, …]), the longest repeated substring, and Kasai vs naive comparisons.<br>"
 "<code>%,d</code> prints thousands separators (127,992,000). <code>3L * n</code>: the <b>L</b> makes it <code>long</code> maths, so 3n can't overflow.<br>"
 "<code>Arrays.equals(kasai, naive)</code> confirms both methods produced the same array."),
("// ------------------------------------------------------------------------------------ helpers",
 "Small formatting helpers: a heading bar, showing spaces visibly, shortening long text, cell width and left-padding."),
]),

# =========================================================================== ComplexityBenchmark
("src/kasai/bench/ComplexityBenchmark.java",
 "Measures Kasai against naive on bigger and bigger texts.",
 "This produces the numbers in Report §8 and slide 11.",
[
("package kasai.bench;", "Imports, including <code>Random</code> for random text."),
("/**",
 "Comment: two kinds of input. <b>\"aaaa…\"</b> is the naive method's worst case; random a/c/g/t (like DNA) is a typical case. "
 "We count <b>comparisons</b>, which are exact and the same on every computer, plus milliseconds just for a feel. Only the LCP step is timed."),
("public final class ComplexityBenchmark",
 "Sizes 1,000 to 16,000 (each double the previous one, so growth is easy to see). <b>Fixed seed 42</b>: the \"random\" text is the same on every run, so results can be repeated."),
("public static void run()", "Warms up, runs both tables, then prints how to read them."),
("private static void runFor",
 "For each n: make the text, build SA and rank once (shared, so the comparison is fair), then time Kasai and time naive with "
 "<code>System.nanoTime()</code> (a nanosecond clock; ÷ 10⁶ gives milliseconds). If the two LCP arrays ever differ it <b>throws</b> an error. "
 "Then it prints one table row, including the ratio naive/Kasai."),
("/** Runs both methods",
 "<b>Warm-up</b>: Java compiles hot code to fast machine code <i>while running</i> (the JIT compiler). Running both 20 times first stops the first measurement looking unfairly slow."),
("private static String repeat", "Makes \"aaa…\" of length n, and random a/c/g/t text from the fixed seed."),
]),

# =============================================================================== KasaiTestSuite
("test/kasai/KasaiTestSuite.java",
 "21 automatic tests, no testing library needed.",
 "Run with <code>test.bat</code>. It ends with <i>ALL TESTS PASSED</i>, or exits with code 1 so GitHub marks the run red.",
[
("package kasai;", "Imports."),
("/**", "Comment: the five test groups A–E."),
("public final class KasaiTestSuite",
 "Two counters shared by all tests: how many passed, and the names of the failures."),
("public static void main(String[] args)", "Starts the run."),
("// A. Known answers",
 "<b>Group A, known answers:</b> banana, mississippi and abab must give exactly the hand-checked SA and LCP; banana's rank array; mississippi's longest repeat \"issi\"."),
("// B. Boundary cases",
 "<b>Group B, boundaries:</b> empty, one char, all equal, all different (ascending and descending), spaces, capitals, digits and symbols, "
 "and \"no pairs to verify\" for n &lt; 2."),
("// C. Random cross-checks",
 "<b>Group C, random:</b> 4 alphabets × 375 texts = <b>1,500</b> random texts of length 0–80, each compared with brute force (<code>matchesBruteForce</code>). "
 "Seed 7, so the run is repeatable. <code>allRandomOk &amp;= …</code> stays true only if all 1,500 pass."),
("// D. Verifier self-test",
 "<b>Group D:</b> every real pair of mississippi must PASS. Then we <b>deliberately break</b> LCP[3] (+1) and the verifier <b>must</b> say FAIL. "
 "This proves the verifier really checks something."),
("// E. Linear-work guarantee",
 "<b>Group E:</b> three texts of 100,000 characters. Kasai's comparisons must be ≤ 3n = 300,000. Measured: 99,999 / 199,988 / 99,999."),
("// Result",
 "Print the totals. If anything failed, list it and call <code>System.exit(1)</code> (a non-zero exit means \"failed\" to scripts and to GitHub)."),
("// ----------------------------------------------------------------------------- test helpers",
 "<code>expect</code> prints PASS/FAIL and counts it. <code>expectArrays</code> runs the pipeline and compares with the expected arrays."),
("private static void expectMatchesBruteForce", "Shortcut: a named test that uses the brute-force check."),
("/**",
 "<b>Brute force, the slow but obviously correct reference:</b> sort the real suffix <i>strings</i> with <code>compareTo</code>, then count each "
 "neighbour's common prefix from scratch. Our result must match that. It also checks that rank is the inverse, that naive equals the reference, and Kasai ≤ 3n."),
("private static String randomText", "Helpers: random text from an alphabet, repeating a string, and a short description for printing."),
]),
]

SCRIPTS = [
("run.sh", "Mac/Linux launcher.",
 "<code>set -e</code>: stop at the first error. <code>cd \"$(dirname \"$0\")\"</code>: go to the project folder. "
 "<code>javac -d out $(find src -name \"*.java\")</code>: compile every Java file into the <code>out</code> folder. "
 "<code>java -cp out kasai.Main \"$@\"</code>: run Main, passing on any words you typed (\"$@\")."),
("run.bat", "Windows launcher.",
 "Same steps for Windows: <code>%~dp0</code> = this file's folder; the list of .java files is written to sources.txt, compiled with <code>javac @sources.txt</code>, "
 "then deleted. <code>%*</code> passes on your words."),
("test.sh", "Test launcher.",
 "Compiles <code>src</code> <i>and</i> <code>test</code>, then runs <code>kasai.KasaiTestSuite</code>. (<code>test.bat</code> does the same on Windows.)"),
]

# --------------------------------------------------------------------------------------------
def render_file(path, one_line, intro, chunks):
    lines = (ROOT / path).read_text(encoding="utf-8").splitlines()
    starts = []
    cursor = 0
    for index, (anchor, _) in enumerate(chunks):
        if index == 0:
            starts.append(0)
            cursor = 0
            continue
        found = None
        for k in range(cursor + 1, len(lines)):
            if lines[k].strip().startswith(anchor):
                found = k
                break
        if found is None:
            raise SystemExit(f"anchor not found in {path}: {anchor!r}")
        starts.append(found)
        cursor = found
    starts.append(len(lines))
    out = [f'<h2 class="file">{html.escape(path)}</h2>',
           f'<div class="oneline"><b>In one line:</b> {one_line}</div>']
    if intro:
        out.append(f'<p>{intro}</p>')
    for index, (_, explanation) in enumerate(chunks):
        a, b = starts[index], starts[index + 1]
        while b > a + 1 and not lines[b - 1].strip():
            b -= 1   # do not show trailing blank lines
        numbered = "\n".join(f'<span class="ln">{a + k + 1:>3}</span> {html.escape(lines[a + k])}' for k in range(b - a))
        label = f"lines {a + 1}–{b}" if b - a > 1 else f"line {a + 1}"
        out.append(f'<div class="chunk"><pre class="code">{numbered}</pre>'
                   f'<div class="explain"><span class="lines">{label}</span> {explanation}</div></div>')
    return "\n".join(out)


def render_script(path, one_line, explanation):
    code = (ROOT / path).read_text(encoding="utf-8").replace("\r\n", "\n").rstrip("\n").splitlines()
    numbered = "\n".join(f'<span class="ln">{k + 1:>3}</span> {html.escape(line)}' for k, line in enumerate(code))
    return (f'<h3>{html.escape(path)}: {one_line}</h3><div class="chunk"><pre class="code">{numbered}</pre>'
            f'<div class="explain">{explanation}</div></div>')


def main():
    template = (ROOT / "docs/src/code-tutor.template.html").read_text(encoding="utf-8")
    part_b = "\n".join(render_file(*f) for f in FILES)
    part_b += '\n<h2 class="file">The launch scripts</h2>\n' + "\n".join(render_script(*s) for s in SCRIPTS)
    (ROOT / "docs/src/code-tutor.html").write_text(template.replace("<!--PART_B-->", part_b), encoding="utf-8")
    print("wrote docs/src/code-tutor.html")


if __name__ == "__main__":
    main()
