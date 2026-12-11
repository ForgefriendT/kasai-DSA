package kasai.report;

import java.util.Arrays;
import java.util.List;

import kasai.model.KasaiStep;
import kasai.model.SuffixAnalysis;
import kasai.verify.AdjacentPairVerifier;
import kasai.verify.AdjacentPairVerifier.PairCheck;

/**
 * Prints a SuffixAnalysis as readable console tables.
 *
 * Sections (in this order):
 *   1. Input                 - the text with every position numbered
 *   2. Suffix array + LCP    - sorted suffixes; the part shared with the row above is shown in [brackets]
 *   3. Rank array            - text position -> sorted position, plus an inverse check
 *   4. Kasai dry run         - the state table, one row per text position
 *   5. Pair verification     - selected adjacent pairs checked independently
 *   6. Summary               - the three arrays on one line each, and Kasai vs naive work
 */
public final class ConsoleReport {

    /** Long suffixes are shortened to this many characters so tables stay readable. */
    private static final int MAX_SUFFIX_CHARS_SHOWN = 40;
    /** The dry-run table is only printed for texts up to this length. */
    private static final int MAX_LENGTH_FOR_DRY_RUN = 60;

    private ConsoleReport() { }

    public static void printFullReport(SuffixAnalysis analysis, List<Integer> pairsToVerify) {
        printInput(analysis);
        if (analysis.length() == 0) {
            System.out.println("  The text is empty: it has no suffixes, so all three arrays are empty: []");
            System.out.println();
            return;
        }
        printSuffixArrayTable(analysis);
        printRankArray(analysis);
        printKasaiDryRun(analysis);
        printVerification(AdjacentPairVerifier.check(analysis, pairsToVerify), analysis.length());
        printSummary(analysis);
    }

    // ----------------------------------------------------------------------------------- 1. input
    public static void printInput(SuffixAnalysis analysis) {
        heading("1. INPUT");
        System.out.println("  Text   : \"" + analysis.text + "\"");
        System.out.println("  Length : n = " + analysis.length());
        if (analysis.length() > 0 && analysis.length() <= MAX_LENGTH_FOR_DRY_RUN) {
            int width = cellWidth(analysis.length());
            StringBuilder positions = new StringBuilder("  pos    :");
            StringBuilder chars = new StringBuilder("  char   :");
            for (int i = 0; i < analysis.length(); i++) {
                positions.append(pad(String.valueOf(i), width));
                chars.append(pad(visible(analysis.text.charAt(i)), width));
            }
            System.out.println(positions);
            System.out.println(chars);
        }
        System.out.println();
    }

    // ------------------------------------------------------------------- 2. suffix array + LCP
    public static void printSuffixArrayTable(SuffixAnalysis analysis) {
        heading("2. SUFFIX ARRAY and LCP ARRAY (suffixes in sorted order)");
        System.out.println("  [brackets] = characters shared with the suffix in the row above = LCP[r]");
        System.out.println();
        System.out.println("     r | SA[r] | LCP[r] | suffix");
        System.out.println("  -----+-------+--------+-----------------------------------------------");
        int[] lcp = analysis.lcpArray();
        for (int r = 0; r < analysis.length(); r++) {
            String suffix = analysis.suffixAtSortedPosition(r);
            String lcpShown = r == 0 ? "-" : String.valueOf(lcp[r]);
            String marked = "[" + suffix.substring(0, lcp[r]) + "]" + suffix.substring(lcp[r]);
            if (r == 0 || lcp[r] == 0) {
                marked = suffix;
            }
            System.out.printf("  %4d | %5d | %6s | %s%n", r, analysis.suffixArray[r], lcpShown, shorten(marked));
        }
        System.out.println("  (LCP[0] has no row above it, so it is defined as 0 and shown as '-')");
        System.out.println();
    }

    // ------------------------------------------------------------------------------ 3. rank array
    public static void printRankArray(SuffixAnalysis analysis) {
        heading("3. RANK ARRAY (inverse suffix array: text position -> sorted position)");
        System.out.println("     i | char | rank[i] | meaning");
        System.out.println("  -----+------+---------+--------------------------------------------");
        for (int i = 0; i < analysis.length(); i++) {
            System.out.printf("  %4d |  %-3s | %7d | suffix starting at %d is #%d in sorted order%n",
                    i, visible(analysis.text.charAt(i)), analysis.rankArray[i], i, analysis.rankArray[i]);
        }
        boolean inverseHolds = true;
        for (int r = 0; r < analysis.length(); r++) {
            inverseHolds &= analysis.rankArray[analysis.suffixArray[r]] == r;
        }
        System.out.println("  Inverse check rank[SA[r]] == r for every r: " + (inverseHolds ? "OK" : "FAILED"));
        System.out.println();
    }

    // ---------------------------------------------------------------------------- 4. Kasai dry run
    public static void printKasaiDryRun(SuffixAnalysis analysis) {
        heading("4. KASAI DRY RUN (state table: text positions visited in order 0, 1, 2, ...)");
        if (analysis.length() > MAX_LENGTH_FOR_DRY_RUN) {
            System.out.println("  Skipped: text longer than " + MAX_LENGTH_FOR_DRY_RUN + " characters.");
            System.out.println();
            return;
        }
        System.out.println("  h_in  = characters carried over from the previous step (already known to match)");
        System.out.println("  cmp   = character comparisons done in this step");
        System.out.println();
        System.out.println("     i | r=rank[i] | j=SA[r-1] | h_in | cmp | LCP[r] | what happened");
        System.out.println("  -----+-----------+-----------+------+-----+--------+--------------------------------------");
        for (KasaiStep step : analysis.kasai.steps) {
            String j = step.hasPreviousSuffix() ? String.valueOf(step.previousStart) : "none";
            System.out.printf("  %4d | %9d | %9s | %4d | %3d | %6s | %s%n",
                    step.textPosition, step.rank, j, step.carriedLength, step.comparisons,
                    step.hasPreviousSuffix() ? String.valueOf(step.lcpLength) : "-", step.explain());
        }
        System.out.println();
    }

    // ------------------------------------------------------------------------ 5. pair verification
    public static void printVerification(List<PairCheck> checks, int textLength) {
        heading("5. VERIFICATION of selected adjacent suffix pairs (independent check)");
        if (textLength < 2) {
            System.out.println("  Nothing to verify: a text with " + textLength + " character(s) has no adjacent pairs.");
            System.out.println();
            return;
        }
        int passed = 0;
        for (PairCheck c : checks) {
            System.out.printf("  Pair (r=%d, r=%d)  %s%n", c.sortedPosition - 1, c.sortedPosition, c.passed() ? "PASS" : "FAIL");
            System.out.println("    upper suffix : \"" + shorten(c.upperSuffix) + "\"");
            System.out.println("    lower suffix : \"" + shorten(c.lowerSuffix) + "\"");
            System.out.println("    common prefix: \"" + shorten(c.commonPrefix()) + "\"  -> counted directly = " + c.directLcp
                    + ", Kasai LCP[" + c.sortedPosition + "] = " + c.kasaiLcp);
            System.out.println("    sorted order : " + (c.orderCorrect ? "correct (upper < lower)" : "WRONG"));
            if (c.passed()) {
                passed++;
            }
        }
        System.out.println("  Result: " + passed + " of " + checks.size() + " selected pairs passed.");
        System.out.println();
    }

    // ----------------------------------------------------------------------------------- 6. summary
    public static void printSummary(SuffixAnalysis analysis) {
        heading("6. SUMMARY (required output)");
        System.out.println("  Suffix array : " + Arrays.toString(analysis.suffixArray));
        System.out.println("  Rank array   : " + Arrays.toString(analysis.rankArray));
        System.out.println("  LCP array    : " + Arrays.toString(analysis.lcpArray()));
        String repeated = analysis.longestRepeatedSubstring();
        System.out.println("  Longest repeated substring: " + (repeated.isEmpty() ? "(none)" : "\"" + shorten(repeated) + "\""));
        System.out.println();
        int n = analysis.length();
        boolean same = Arrays.equals(analysis.kasai.lcp, analysis.naive.lcp);
        System.out.println("  Work done to build the LCP array (character comparisons):");
        System.out.printf("    Kasai : %,d   (guaranteed <= 3n = %,d)%n", analysis.kasai.characterComparisons, 3L * n);
        System.out.printf("    Naive : %,d%n", analysis.naive.characterComparisons);
        System.out.println("    Both methods give the same LCP array: " + (same ? "YES" : "NO - BUG"));
        System.out.println();
    }

    // ------------------------------------------------------------------------------------ helpers
    public static void heading(String title) {
        System.out.println("==========================================================================");
        System.out.println(" " + title);
        System.out.println("==========================================================================");
    }

    /** Makes a space visible in single-character cells. */
    private static String visible(char c) {
        return c == ' ' ? "' '" : String.valueOf(c);
    }

    private static String shorten(String s) {
        return s.length() <= MAX_SUFFIX_CHARS_SHOWN ? s : s.substring(0, MAX_SUFFIX_CHARS_SHOWN) + "...";
    }

    private static int cellWidth(int n) {
        return Math.max(4, String.valueOf(n - 1).length() + 2);
    }

    private static String pad(String s, int width) {
        StringBuilder b = new StringBuilder();
        for (int i = s.length(); i < width; i++) {
            b.append(' ');
        }
        return b.append(s).toString();
    }
}
