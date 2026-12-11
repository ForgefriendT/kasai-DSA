package kasai.core;

import java.util.Arrays;
import java.util.Comparator;

/**
 * Builds the SUFFIX ARRAY of a text using PREFIX DOUBLING (Manber-Myers idea).
 *
 * Suffix array = the start positions of all suffixes, listed in lexicographic (dictionary) order.
 *
 *   text = "banana"            suffixes sorted         suffix array
 *   0 banana                   5  a                     [5, 3, 1, 0, 4, 2]
 *   1 anana                    3  ana
 *   2 nana                     1  anana
 *   3 ana                      0  banana
 *   4 na                       4  na
 *   5 a                        2  nana
 *
 * Why prefix doubling instead of sorting the suffix strings directly?
 *   Sorting real substrings costs O(n) per comparison, O(n^2 log n) in total, and O(n^2) memory.
 *   Prefix doubling sorts suffixes by their first 1, 2, 4, 8, ... characters. A suffix's first 2k
 *   characters are described by TWO numbers we already know from the previous round:
 *       (rank of its first k chars, rank of the k chars after that)
 *   so every comparison is O(1). After at most log2(n) rounds all suffixes are fully sorted.
 *
 * Cost: log n rounds x O(n log n) sort = O(n log^2 n) time, O(n) extra memory.
 */
public final class SuffixArrayBuilder {

    /** Rank used for "the suffix ended before k more characters": smaller than every real rank. */
    private static final int ENDED = -1;

    private SuffixArrayBuilder() { }

    public static int[] build(String text) {
        int n = text.length();
        if (n == 0) {
            return new int[0];
        }

        // order[r] = start of the suffix at sorted position r (boxed Integer so we can sort with a comparator)
        Integer[] order = new Integer[n];
        // rank[i]  = rank of suffix i, judged only by its first k characters (equal prefixes -> equal rank)
        int[] rank = new int[n];
        int[] nextRank = new int[n];

        // Round 0: judge suffixes by their first character only.
        for (int i = 0; i < n; i++) {
            order[i] = i;
            rank[i] = text.charAt(i);
        }

        for (int k = 1; ; k *= 2) {
            Comparator<Integer> byFirst2kChars = compareByFirst2kChars(rank, k, n);
            Arrays.sort(order, byFirst2kChars);

            // Re-number: suffixes with identical first 2k characters share a rank.
            nextRank[order[0]] = 0;
            for (int r = 1; r < n; r++) {
                boolean differentFromPrevious = byFirst2kChars.compare(order[r - 1], order[r]) < 0;
                nextRank[order[r]] = nextRank[order[r - 1]] + (differentFromPrevious ? 1 : 0);
            }
            System.arraycopy(nextRank, 0, rank, 0, n);

            boolean allRanksDistinct = rank[order[n - 1]] == n - 1;
            if (allRanksDistinct || k >= n) {
                break;   // every suffix has its own place: sorting is finished
            }
        }

        int[] suffixArray = new int[n];
        for (int r = 0; r < n; r++) {
            suffixArray[r] = order[r];
        }
        return suffixArray;
    }

    /**
     * Compares two suffixes by their first 2k characters using the pair
     * (rank of first k chars, rank of next k chars). A suffix that runs out of characters
     * gets ENDED for its second half, so a shorter suffix sorts before a longer one with the same start
     * ("an" < "ana"), exactly like dictionary order.
     */
    private static Comparator<Integer> compareByFirst2kChars(final int[] rank, final int k, final int n) {
        return new Comparator<Integer>() {
            @Override
            public int compare(Integer a, Integer b) {
                if (rank[a] != rank[b]) {
                    return Integer.compare(rank[a], rank[b]);
                }
                int secondHalfA = a + k < n ? rank[a + k] : ENDED;
                int secondHalfB = b + k < n ? rank[b + k] : ENDED;
                return Integer.compare(secondHalfA, secondHalfB);
            }
        };
    }
}
