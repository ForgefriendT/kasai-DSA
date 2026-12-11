package kasai.model;

import kasai.core.KasaiLcpBuilder;
import kasai.core.NaiveLcpBuilder;
import kasai.core.RankArrayBuilder;
import kasai.core.SuffixArrayBuilder;

/**
 * Everything we know about one input text, computed once and then printed / verified.
 *
 * The three arrays the case study asks for:
 *
 *   suffixArray[r] = start position of the r-th smallest suffix   (sorted order -> text position)
 *   rankArray[i]   = sorted position of the suffix starting at i  (text position -> sorted order)
 *   lcpArray[r]    = common-prefix length of sorted suffixes r-1 and r
 *
 * suffixArray and rankArray are inverses of each other:
 *   rankArray[suffixArray[r]] == r   and   suffixArray[rankArray[i]] == i
 */
public final class SuffixAnalysis {

    public final String text;
    public final int[] suffixArray;
    public final int[] rankArray;
    public final LcpResult kasai;
    public final LcpResult naive;

    private SuffixAnalysis(String text, int[] suffixArray, int[] rankArray, LcpResult kasai, LcpResult naive) {
        this.text = text;
        this.suffixArray = suffixArray;
        this.rankArray = rankArray;
        this.kasai = kasai;
        this.naive = naive;
    }

    /** Runs the full pipeline: suffix array -> rank array -> LCP (Kasai, with dry-run steps) -> LCP (naive). */
    public static SuffixAnalysis of(String text) {
        int[] suffixArray = SuffixArrayBuilder.build(text);
        int[] rankArray = RankArrayBuilder.build(suffixArray);
        LcpResult kasai = KasaiLcpBuilder.build(text, suffixArray, rankArray, true);
        LcpResult naive = NaiveLcpBuilder.build(text, suffixArray);
        return new SuffixAnalysis(text, suffixArray, rankArray, kasai, naive);
    }

    public int length() {
        return text.length();
    }

    public int[] lcpArray() {
        return kasai.lcp;
    }

    /** The suffix that sits at sorted position r. */
    public String suffixAtSortedPosition(int r) {
        return text.substring(suffixArray[r]);
    }

    /** Sorted position of the adjacent pair with the largest LCP (-1 if the text has fewer than 2 characters). */
    public int sortedPositionOfLongestLcp() {
        int best = -1;
        for (int r = 1; r < length(); r++) {
            if (best == -1 || kasai.lcp[r] > kasai.lcp[best]) {
                best = r;
            }
        }
        return best;
    }

    /**
     * Longest substring that appears at least twice in the text.
     * It is always the common prefix of the adjacent pair with the largest LCP value.
     */
    public String longestRepeatedSubstring() {
        int r = sortedPositionOfLongestLcp();
        if (r == -1 || kasai.lcp[r] == 0) {
            return "";
        }
        int start = suffixArray[r];
        return text.substring(start, start + kasai.lcp[r]);
    }
}
