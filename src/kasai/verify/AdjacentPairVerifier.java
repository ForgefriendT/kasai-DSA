package kasai.verify;

import java.util.ArrayList;
import java.util.List;

import kasai.model.SuffixAnalysis;

/**
 * Verifies selected ADJACENT SUFFIX PAIRS (sorted positions r-1 and r) independently of Kasai.
 *
 * For a pair it checks two things using plain Java String operations, not the arrays we built:
 *   1. ORDER:  suffix(r-1) really comes before suffix(r) in dictionary order (String.compareTo < 0)
 *   2. LCP:    counting the common prefix directly gives exactly the value Kasai stored in LCP[r]
 *
 * If both hold for the pairs we check (or for all pairs), the output can be trusted.
 */
public final class AdjacentPairVerifier {

    private AdjacentPairVerifier() { }

    /** The outcome of checking one adjacent pair. */
    public static final class PairCheck {
        public final int sortedPosition;     // r: the pair is (r-1, r)
        public final String upperSuffix;     // suffix at sorted position r-1
        public final String lowerSuffix;     // suffix at sorted position r
        public final int kasaiLcp;           // value from the LCP array
        public final int directLcp;          // value counted directly here
        public final boolean orderCorrect;

        PairCheck(int sortedPosition, String upperSuffix, String lowerSuffix,
                  int kasaiLcp, int directLcp, boolean orderCorrect) {
            this.sortedPosition = sortedPosition;
            this.upperSuffix = upperSuffix;
            this.lowerSuffix = lowerSuffix;
            this.kasaiLcp = kasaiLcp;
            this.directLcp = directLcp;
            this.orderCorrect = orderCorrect;
        }

        public boolean passed() {
            return orderCorrect && kasaiLcp == directLcp;
        }

        public String commonPrefix() {
            return upperSuffix.substring(0, directLcp);
        }
    }

    /** Checks one pair. sortedPosition must be between 1 and n-1. */
    public static PairCheck check(SuffixAnalysis analysis, int sortedPosition) {
        String upper = analysis.suffixAtSortedPosition(sortedPosition - 1);
        String lower = analysis.suffixAtSortedPosition(sortedPosition);
        int direct = countCommonPrefix(upper, lower);
        boolean orderCorrect = upper.compareTo(lower) < 0;
        return new PairCheck(sortedPosition, upper, lower, analysis.lcpArray()[sortedPosition], direct, orderCorrect);
    }

    /** Checks the given sorted positions (each one means the pair r-1, r). Invalid positions are skipped. */
    public static List<PairCheck> check(SuffixAnalysis analysis, List<Integer> sortedPositions) {
        List<PairCheck> results = new ArrayList<PairCheck>();
        for (int r : sortedPositions) {
            if (r >= 1 && r < analysis.length()) {
                results.add(check(analysis, r));
            }
        }
        return results;
    }

    /** Checks every adjacent pair 1..n-1. */
    public static List<PairCheck> checkAll(SuffixAnalysis analysis) {
        List<Integer> all = new ArrayList<Integer>();
        for (int r = 1; r < analysis.length(); r++) {
            all.add(r);
        }
        return check(analysis, all);
    }

    /**
     * A useful default selection when the user does not choose pairs:
     * the first pair, a middle pair, the last pair and the pair with the longest LCP.
     */
    public static List<Integer> defaultSelection(SuffixAnalysis analysis) {
        List<Integer> picks = new ArrayList<Integer>();
        int n = analysis.length();
        if (n < 2) {
            return picks;   // a text with fewer than 2 characters has no adjacent pairs
        }
        addIfNew(picks, 1);
        addIfNew(picks, Math.max(1, n / 2));
        addIfNew(picks, n - 1);
        addIfNew(picks, analysis.sortedPositionOfLongestLcp());
        return picks;
    }

    private static void addIfNew(List<Integer> list, int value) {
        if (!list.contains(value)) {
            list.add(value);
        }
    }

    /** Character-by-character common prefix length (the "ground truth"). */
    static int countCommonPrefix(String a, String b) {
        int length = 0;
        while (length < a.length() && length < b.length() && a.charAt(length) == b.charAt(length)) {
            length++;
        }
        return length;
    }
}
