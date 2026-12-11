package kasai.model;

/**
 * One row of the Kasai "state table": what the algorithm did for ONE text position.
 *
 * Kasai visits the suffixes in TEXT order (position 0, 1, 2, ...), not in sorted order.
 * For each position it records:
 *
 *   textPosition      i      - the suffix text[i..] being processed
 *   rank              r      - where that suffix sits in sorted order (rank[i])
 *   previousStart     j      - the suffix just before it in sorted order (SA[r-1]), or -1 if r == 0
 *   carriedLength     h_in   - characters already known to match, carried over from the previous step
 *   lcpLength         h_out  - final common-prefix length found = LCP[r]
 *   comparisons              - character comparisons actually done in this step
 *
 * The rows of these objects together form the "manual dry run" table in the report.
 */
public final class KasaiStep {

    public static final int NO_PREVIOUS_SUFFIX = -1;

    public final int textPosition;
    public final int rank;
    public final int previousStart;
    public final int carriedLength;
    public final int lcpLength;
    public final int comparisons;

    public KasaiStep(int textPosition, int rank, int previousStart,
                     int carriedLength, int lcpLength, int comparisons) {
        this.textPosition = textPosition;
        this.rank = rank;
        this.previousStart = previousStart;
        this.carriedLength = carriedLength;
        this.lcpLength = lcpLength;
        this.comparisons = comparisons;
    }

    public boolean hasPreviousSuffix() {
        return previousStart != NO_PREVIOUS_SUFFIX;
    }

    /** Short plain-English description of what happened in this step. */
    public String explain() {
        if (!hasPreviousSuffix()) {
            return "first in sorted order: nothing before it, h reset to 0";
        }
        int newlyMatched = lcpLength - carriedLength;
        String carried = carriedLength > 0
                ? "skipped " + carriedLength + " known char(s), "
                : "";
        String work = comparisons == 0
                ? "a suffix ran out, no comparison needed"
                : "matched " + newlyMatched + " more";
        return carried + work + ", LCP[" + rank + "] = " + lcpLength;
    }
}
