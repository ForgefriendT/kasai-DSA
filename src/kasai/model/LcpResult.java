package kasai.model;

import java.util.Collections;
import java.util.List;

/**
 * What an LCP algorithm returns: the LCP array plus how much work it did.
 *
 * LCP array convention used everywhere in this project:
 *   lcp[r] = length of the longest common prefix of the suffixes at sorted positions r-1 and r
 *   lcp[0] = 0 by definition (the first suffix in sorted order has no neighbour above it)
 */
public final class LcpResult {

    public final int[] lcp;
    /** Total character comparisons made (used to compare Kasai with the naive approach). */
    public final long characterComparisons;
    /** Kasai's step-by-step state table; empty when steps were not recorded. */
    public final List<KasaiStep> steps;

    public LcpResult(int[] lcp, long characterComparisons, List<KasaiStep> steps) {
        this.lcp = lcp;
        this.characterComparisons = characterComparisons;
        this.steps = steps == null ? Collections.<KasaiStep>emptyList() : Collections.unmodifiableList(steps);
    }
}
