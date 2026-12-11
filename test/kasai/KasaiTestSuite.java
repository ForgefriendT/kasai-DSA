package kasai;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Random;

import kasai.core.KasaiLcpBuilder;
import kasai.core.NaiveLcpBuilder;
import kasai.core.RankArrayBuilder;
import kasai.core.SuffixArrayBuilder;
import kasai.model.LcpResult;
import kasai.model.SuffixAnalysis;
import kasai.verify.AdjacentPairVerifier;

/**
 * Self-contained test suite (no JUnit needed): run it and it prints PASS/FAIL for every test.
 * Exit code 0 = all passed, 1 = something failed (so CI can use it).
 *
 * Groups:
 *   A. Known answers          - hand-checked textbook results (normal cases)
 *   B. Boundary cases         - empty text, 1 char, all equal, all different, spaces and capitals
 *   C. Random cross-checks    - 1,500 random texts compared with brute force
 *   D. Verifier self-test     - a deliberately wrong LCP value must be caught
 *   E. Linear-work guarantee  - Kasai never does more than 3n comparisons, even for n = 100,000
 */
public final class KasaiTestSuite {

    private static int passed = 0;
    private static final List<String> failures = new ArrayList<String>();

    public static void main(String[] args) {
        System.out.println("Running Kasai LCP test suite...\n");

        // A. Known answers -------------------------------------------------------------------
        expectArrays("banana",      new int[]{5, 3, 1, 0, 4, 2},                 new int[]{0, 1, 3, 0, 0, 2});
        expectArrays("mississippi", new int[]{10, 7, 4, 1, 0, 9, 8, 6, 3, 5, 2}, new int[]{0, 1, 1, 4, 0, 0, 1, 0, 2, 1, 3});
        expectArrays("abab",        new int[]{2, 0, 3, 1},                       new int[]{0, 2, 0, 1});
        expect("banana rank array", Arrays.equals(SuffixAnalysis.of("banana").rankArray, new int[]{3, 2, 5, 1, 4, 0}));
        expect("mississippi longest repeated substring is \"issi\"",
                SuffixAnalysis.of("mississippi").longestRepeatedSubstring().equals("issi"));

        // B. Boundary cases ------------------------------------------------------------------
        expectArrays("",      new int[]{},                 new int[]{});
        expectArrays("a",     new int[]{0},                new int[]{0});
        expectArrays("aaaaa", new int[]{4, 3, 2, 1, 0},    new int[]{0, 1, 2, 3, 4});
        expectArrays("abcde", new int[]{0, 1, 2, 3, 4},    new int[]{0, 0, 0, 0, 0});
        expectArrays("edcba", new int[]{4, 3, 2, 1, 0},    new int[]{0, 0, 0, 0, 0});
        expectMatchesBruteForce("text with spaces: \"to be or not to be\"", "to be or not to be");
        expectMatchesBruteForce("capitals sort before small letters: \"BanANA\"", "BanANA");
        expectMatchesBruteForce("digits and symbols: \"a1!a1!a\"", "a1!a1!a");
        expect("empty text: no pairs to verify", AdjacentPairVerifier.defaultSelection(SuffixAnalysis.of("")).isEmpty());
        expect("single char: no pairs to verify", AdjacentPairVerifier.defaultSelection(SuffixAnalysis.of("x")).isEmpty());

        // C. Random cross-checks against brute force -----------------------------------------
        Random random = new Random(7);
        String[] alphabets = {"ab", "abc", "acgt", "abcdefghijklmnopqrstuvwxyz"};
        int randomCases = 0;
        boolean allRandomOk = true;
        for (String alphabet : alphabets) {
            for (int t = 0; t < 375; t++) {
                String text = randomText(random, alphabet, random.nextInt(81));
                allRandomOk &= matchesBruteForce(text);
                randomCases++;
            }
        }
        expect(randomCases + " random texts: SA, rank and LCP all match brute force", allRandomOk);

        // D. Verifier self-test: it must catch a wrong value ---------------------------------
        SuffixAnalysis honest = SuffixAnalysis.of("mississippi");
        boolean allPairsPass = true;
        for (AdjacentPairVerifier.PairCheck c : AdjacentPairVerifier.checkAll(honest)) {
            allPairsPass &= c.passed();
        }
        expect("verifier: every correct pair of \"mississippi\" passes", allPairsPass);
        SuffixAnalysis corrupted = SuffixAnalysis.of("mississippi");
        corrupted.lcpArray()[3] += 1;   // deliberately break one LCP value
        expect("verifier: a deliberately wrong LCP[3] is reported as FAIL",
                !AdjacentPairVerifier.check(corrupted, 3).passed());

        // E. Linear-work guarantee -----------------------------------------------------------
        for (String bigText : new String[]{repeat("a", 100_000), randomText(random, "acgt", 100_000), repeat("ab", 50_000)}) {
            int[] sa = SuffixArrayBuilder.build(bigText);
            LcpResult kasai = KasaiLcpBuilder.build(bigText, sa, RankArrayBuilder.build(sa), false);
            expect("n = 100,000 (" + describe(bigText) + "): Kasai used " + kasai.characterComparisons
                    + " comparisons <= 3n", kasai.characterComparisons <= 3L * bigText.length());
        }

        // Result -----------------------------------------------------------------------------
        System.out.println();
        System.out.println("Passed: " + passed + "   Failed: " + failures.size());
        if (!failures.isEmpty()) {
            System.out.println("Failures:");
            for (String f : failures) {
                System.out.println("  - " + f);
            }
            System.exit(1);
        }
        System.out.println("ALL TESTS PASSED");
    }

    // ----------------------------------------------------------------------------- test helpers
    private static void expect(String name, boolean condition) {
        System.out.println((condition ? "  PASS  " : "  FAIL  ") + name);
        if (condition) {
            passed++;
        } else {
            failures.add(name);
        }
    }

    private static void expectArrays(String text, int[] expectedSa, int[] expectedLcp) {
        SuffixAnalysis a = SuffixAnalysis.of(text);
        boolean ok = Arrays.equals(a.suffixArray, expectedSa) && Arrays.equals(a.lcpArray(), expectedLcp);
        expect("\"" + text + "\": SA = " + Arrays.toString(expectedSa) + ", LCP = " + Arrays.toString(expectedLcp), ok);
    }

    private static void expectMatchesBruteForce(String name, String text) {
        expect(name, matchesBruteForce(text));
    }

    /**
     * The slow but obviously-correct reference:
     *   SA  = sort all suffix strings with String.compareTo
     *   LCP = count common characters of each adjacent pair from scratch
     * Then also checks: rank is the inverse of SA, Kasai == naive, Kasai comparisons <= 3n.
     */
    private static boolean matchesBruteForce(final String text) {
        int n = text.length();
        List<Integer> starts = new ArrayList<Integer>();
        for (int i = 0; i < n; i++) {
            starts.add(i);
        }
        Collections.sort(starts, new Comparator<Integer>() {
            @Override
            public int compare(Integer a, Integer b) {
                return text.substring(a).compareTo(text.substring(b));
            }
        });
        int[] expectedSa = new int[n];
        int[] expectedLcp = new int[n];
        for (int r = 0; r < n; r++) {
            expectedSa[r] = starts.get(r);
            if (r > 0) {
                String upper = text.substring(starts.get(r - 1));
                String lower = text.substring(starts.get(r));
                int k = 0;
                while (k < upper.length() && k < lower.length() && upper.charAt(k) == lower.charAt(k)) {
                    k++;
                }
                expectedLcp[r] = k;
            }
        }

        SuffixAnalysis a = SuffixAnalysis.of(text);
        boolean rankIsInverse = true;
        for (int r = 0; r < n; r++) {
            rankIsInverse &= a.rankArray[a.suffixArray[r]] == r;
        }
        LcpResult naive = NaiveLcpBuilder.build(text, a.suffixArray);
        return Arrays.equals(a.suffixArray, expectedSa)
                && Arrays.equals(a.lcpArray(), expectedLcp)
                && Arrays.equals(naive.lcp, expectedLcp)
                && rankIsInverse
                && a.kasai.characterComparisons <= 3L * n;
    }

    private static String randomText(Random random, String alphabet, int length) {
        StringBuilder b = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            b.append(alphabet.charAt(random.nextInt(alphabet.length())));
        }
        return b.toString();
    }

    private static String repeat(String s, int times) {
        StringBuilder b = new StringBuilder(s.length() * times);
        for (int i = 0; i < times; i++) {
            b.append(s);
        }
        return b.toString();
    }

    private static String describe(String text) {
        return "\"" + text.substring(0, 6) + "...\"";
    }
}
