package kasai.core;

import kasai.model.LcpResult;

/**
 * The STRAIGHTFORWARD approach, kept only to compare against Kasai (correctness and speed).
 *
 * For every adjacent pair in sorted order, compare the two suffixes character by character
 * starting from 0 - forgetting everything learned from the previous pair.
 *
 * Worst case: text = "aaaa...a". Adjacent suffixes share 1, 2, 3, ..., n-1 characters,
 * so the total work is 1 + 2 + ... + (n-1) = n(n-1)/2  ->  O(n^2) time.
 * Memory: the LCP array, O(n) - same as Kasai.
 */
public final class NaiveLcpBuilder {

    private NaiveLcpBuilder() { }

    public static LcpResult build(String text, int[] suffixArray) {
        int n = text.length();
        int[] lcp = new int[n];
        long totalComparisons = 0;

        for (int r = 1; r < n; r++) {
            int a = suffixArray[r - 1];
            int b = suffixArray[r];
            int length = 0;
            while (a + length < n && b + length < n) {
                totalComparisons++;
                if (text.charAt(a + length) != text.charAt(b + length)) {
                    break;
                }
                length++;
            }
            lcp[r] = length;
        }
        return new LcpResult(lcp, totalComparisons, null);
    }
}
