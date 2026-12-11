package kasai.bench;

import java.util.Arrays;
import java.util.Random;

import kasai.core.KasaiLcpBuilder;
import kasai.core.NaiveLcpBuilder;
import kasai.core.RankArrayBuilder;
import kasai.core.SuffixArrayBuilder;
import kasai.model.LcpResult;

/**
 * Measures Kasai against the naive LCP method on growing inputs, to show the complexity
 * difference with real numbers instead of only Big-O claims.
 *
 * Two kinds of text:
 *   - "aaaa...a"        worst case for the naive method: adjacent suffixes share almost everything
 *   - random a/c/g/t    typical text (like DNA): short shared prefixes, both methods are fast
 *
 * We report CHARACTER COMPARISONS (exact, machine-independent) and time in milliseconds
 * (machine-dependent, only for a feel). Only the LCP step is timed; the suffix array is built
 * once beforehand and shared, so the comparison is fair.
 */
public final class ComplexityBenchmark {

    private static final int[] SIZES = {1_000, 2_000, 4_000, 8_000, 16_000};
    private static final long RANDOM_SEED = 42L;   // fixed seed -> same "random" text every run

    private ComplexityBenchmark() { }

    public static void run() {
        System.out.println("==========================================================================");
        System.out.println(" BENCHMARK: Kasai O(n) vs naive O(n^2) - LCP step only");
        System.out.println("==========================================================================");
        warmUp();
        runFor("Worst case for naive: \"aaaa...a\"", true);
        runFor("Typical case: random text over {a, c, g, t}", false);
        System.out.println("  Read it like this: when n doubles, Kasai's work doubles (linear),");
        System.out.println("  while the naive method's work on \"aaa...a\" grows about 4x (quadratic).");
        System.out.println();
    }

    private static void runFor(String title, boolean repetitive) {
        System.out.println("  " + title);
        System.out.println("        n | Kasai comparisons | Naive comparisons | Naive / Kasai | Kasai ms | Naive ms");
        System.out.println("  --------+-------------------+-------------------+---------------+----------+---------");
        for (int n : SIZES) {
            String text = repetitive ? repeat('a', n) : randomDna(n);
            int[] suffixArray = SuffixArrayBuilder.build(text);
            int[] rank = RankArrayBuilder.build(suffixArray);

            long start = System.nanoTime();
            LcpResult kasai = KasaiLcpBuilder.build(text, suffixArray, rank, false);
            double kasaiMs = (System.nanoTime() - start) / 1e6;

            start = System.nanoTime();
            LcpResult naive = NaiveLcpBuilder.build(text, suffixArray);
            double naiveMs = (System.nanoTime() - start) / 1e6;

            if (!Arrays.equals(kasai.lcp, naive.lcp)) {
                throw new IllegalStateException("Kasai and naive disagree for n = " + n);
            }
            System.out.printf("  %7d | %,17d | %,17d | %12.1fx | %8.2f | %8.2f%n",
                    n, kasai.characterComparisons, naive.characterComparisons,
                    (double) naive.characterComparisons / Math.max(1, kasai.characterComparisons), kasaiMs, naiveMs);
        }
        System.out.println();
    }

    /** Runs both methods a few times first so the JVM's just-in-time compiler does not distort timings. */
    private static void warmUp() {
        String text = randomDna(5_000);
        int[] suffixArray = SuffixArrayBuilder.build(text);
        int[] rank = RankArrayBuilder.build(suffixArray);
        for (int round = 0; round < 20; round++) {
            KasaiLcpBuilder.build(text, suffixArray, rank, false);
            NaiveLcpBuilder.build(text, suffixArray);
        }
    }

    private static String repeat(char c, int n) {
        char[] chars = new char[n];
        Arrays.fill(chars, c);
        return new String(chars);
    }

    private static String randomDna(int n) {
        Random random = new Random(RANDOM_SEED);
        char[] alphabet = {'a', 'c', 'g', 't'};
        char[] chars = new char[n];
        for (int i = 0; i < n; i++) {
            chars[i] = alphabet[random.nextInt(alphabet.length)];
        }
        return new String(chars);
    }
}
