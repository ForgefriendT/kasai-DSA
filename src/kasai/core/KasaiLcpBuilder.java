package kasai.core;

import java.util.ArrayList;
import java.util.List;

import kasai.model.KasaiStep;
import kasai.model.LcpResult;

/**
 * KASAI'S ALGORITHM (Kasai, Lee, Arimura, Arikawa, Park - 2001): builds the LCP array in O(n).
 *
 * ---------------------------------------------------------------------------------------------
 * The key fact (the whole algorithm rests on it)
 * ---------------------------------------------------------------------------------------------
 * Suppose suffix i shares h >= 1 characters with its sorted neighbour j (the suffix just above it).
 * Delete the first character of both: suffix i+1 and suffix j+1 still share h-1 characters.
 * Suffix j+1 sorts before suffix i+1, so the real neighbour of i+1 is either j+1 or something
 * squeezed between them - which must share AT LEAST those h-1 characters too.
 *
 *     LCP of suffix (i+1)  >=  LCP of suffix i  - 1
 *
 * So when we move from position i to i+1 we never restart counting at 0: the first h-1
 * characters are already known to match and we only compare from there on.
 *
 * ---------------------------------------------------------------------------------------------
 * Why it is linear
 * ---------------------------------------------------------------------------------------------
 * h never exceeds n and goes down by at most 1 per position (n times in total), so it can go up
 * at most 2n times in total. Each position also has at most one failing comparison.
 * Total character comparisons <= 3n  ->  O(n) time. Extra memory: the LCP array, O(n).
 *
 * The naive method (NaiveLcpBuilder) restarts at 0 for every pair and can need O(n^2).
 */
public final class KasaiLcpBuilder {

    private KasaiLcpBuilder() { }

    /**
     * @param text         the input text
     * @param suffixArray  SA from SuffixArrayBuilder
     * @param rankArray    inverse of SA from RankArrayBuilder
     * @param recordSteps  true = also save every step as a KasaiStep (for the dry-run table)
     */
    public static LcpResult build(String text, int[] suffixArray, int[] rankArray, boolean recordSteps) {
        int n = text.length();
        int[] lcp = new int[n];
        List<KasaiStep> steps = recordSteps ? new ArrayList<KasaiStep>(n) : null;
        long totalComparisons = 0;

        int h = 0;   // characters already known to match, carried from the previous text position

        // Visit suffixes in TEXT order: 0, 1, 2, ... (this order is what makes the carry-over work)
        for (int i = 0; i < n; i++) {
            int r = rankArray[i];

            // The smallest suffix has nobody above it in sorted order: LCP[0] stays 0, and the
            // carried value is no longer valid, so it is reset.
            if (r == 0) {
                h = 0;
                if (recordSteps) {
                    steps.add(new KasaiStep(i, r, KasaiStep.NO_PREVIOUS_SUFFIX, 0, 0, 0));
                }
                continue;
            }

            int j = suffixArray[r - 1];   // the suffix just above suffix i in sorted order
            int carriedLength = h;
            int comparisonsThisStep = 0;

            // Extend the match, starting after the h characters we already know are equal.
            while (i + h < n && j + h < n) {
                comparisonsThisStep++;
                if (text.charAt(i + h) != text.charAt(j + h)) {
                    break;
                }
                h++;
            }

            lcp[r] = h;
            totalComparisons += comparisonsThisStep;
            if (recordSteps) {
                steps.add(new KasaiStep(i, r, j, carriedLength, h, comparisonsThisStep));
            }

            // Moving to suffix i+1 removes one leading character, so at most one matched char is lost.
            if (h > 0) {
                h--;
            }
        }

        return new LcpResult(lcp, totalComparisons, steps);
    }
}
