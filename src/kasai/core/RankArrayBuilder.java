package kasai.core;

/**
 * Builds the RANK ARRAY (also called the inverse suffix array).
 *
 *   suffixArray answers: "which suffix is r-th in sorted order?"   SA[r]   = text position
 *   rankArray   answers: "where is the suffix starting at i?"      rank[i] = sorted position
 *
 *   text = "banana"
 *   position i : 0  1  2  3  4  5
 *   rank[i]    : 3  2  5  1  4  0      because SA = [5, 3, 1, 0, 4, 2]  (e.g. SA[3] = 0  ->  rank[0] = 3)
 *
 * Kasai needs this because it walks the text left to right (i = 0, 1, 2, ...) and for each i
 * must jump straight to that suffix's place in sorted order to find its neighbour SA[rank[i] - 1].
 *
 * Cost: one pass, O(n) time, O(n) memory.
 */
public final class RankArrayBuilder {

    private RankArrayBuilder() { }

    public static int[] build(int[] suffixArray) {
        int[] rank = new int[suffixArray.length];
        for (int sortedPosition = 0; sortedPosition < suffixArray.length; sortedPosition++) {
            int textPosition = suffixArray[sortedPosition];
            rank[textPosition] = sortedPosition;
        }
        return rank;
    }
}
