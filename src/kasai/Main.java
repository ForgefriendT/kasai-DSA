package kasai;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Scanner;

import kasai.bench.ComplexityBenchmark;
import kasai.model.SuffixAnalysis;
import kasai.report.ConsoleReport;
import kasai.verify.AdjacentPairVerifier;

/**
 * Suffix Similarity Report - console program (Case Study 89, Kasai LCP).
 *
 * How to use it:
 *   java -cp out kasai.Main                    interactive menu
 *   java -cp out kasai.Main --text banana      analyse one text and exit
 *   java -cp out kasai.Main --examples         run the built-in test cases (normal + boundary)
 *   java -cp out kasai.Main --bench            Kasai vs naive benchmark
 *   java -cp out kasai.Main --json banana      arrays as JSON (used to check the web demo matches)
 *
 * Pipeline for every text:
 *   text -> suffix array (prefix doubling) -> rank array (inverse) -> LCP array (Kasai)
 *        -> independent verification of selected adjacent pairs -> report
 */
public final class Main {

    /** Built-in examples: {text, why it is included}. */
    private static final String[][] EXAMPLES = {
            {"banana",      "Normal case: the classic textbook example (used for the manual dry run)"},
            {"mississippi", "Normal case: many repeats, longest repeated substring \"issi\""},
            {"a",           "Boundary case: single character, no adjacent pairs"},
            {"aaaaa",       "Boundary case: all characters equal (worst case for the naive method)"},
            {"abcde",       "Boundary case: all characters different, every LCP is 0"},
            {"",            "Boundary case: empty text"},
    };

    private Main() { }

    public static void main(String[] args) {
        if (args.length == 0) {
            runInteractiveMenu();
            return;
        }
        String mode = args[0];
        String text = joinFrom(args, 1);
        if (mode.equals("--text")) {
            analyseAndPrint(text, null);
        } else if (mode.equals("--examples")) {
            runExamples();
        } else if (mode.equals("--bench")) {
            ComplexityBenchmark.run();
        } else if (mode.equals("--json")) {
            printJson(SuffixAnalysis.of(text));
        } else if (mode.equals("--help")) {
            printHelp();
        } else {
            analyseAndPrint(joinFrom(args, 0), null);   // plain words: treat them as the text
        }
    }

    // ---------------------------------------------------------------------------- interactive menu
    private static void runInteractiveMenu() {
        Scanner input = new Scanner(System.in);
        printBanner();
        while (true) {
            System.out.println("  1) Analyse a text");
            System.out.println("  2) Run built-in examples (normal + boundary cases)");
            System.out.println("  3) Benchmark: Kasai vs naive");
            System.out.println("  4) Exit");
            String choice = ask(input, "Choose 1-4: ");
            if (choice == null || choice.trim().equals("4")) {
                System.out.println("Goodbye.");
                return;
            }
            switch (choice.trim()) {
                case "1":
                    String text = ask(input, "Enter the text (spaces allowed, Enter for empty): ");
                    if (text == null) {
                        return;
                    }
                    String pairs = ask(input, "Pairs to verify - sorted positions like \"1 3 5\", \"all\", or Enter for a default pick: ");
                    analyseAndPrint(text, pairs);
                    break;
                case "2":
                    runExamples();
                    break;
                case "3":
                    ComplexityBenchmark.run();
                    break;
                default:
                    System.out.println("  Please type 1, 2, 3 or 4.");
            }
        }
    }

    // ----------------------------------------------------------------------------------- actions
    private static void analyseAndPrint(String text, String pairChoice) {
        SuffixAnalysis analysis = SuffixAnalysis.of(text);
        List<Integer> pairs = parsePairChoice(pairChoice, analysis);
        ConsoleReport.printFullReport(analysis, pairs);
    }

    private static void runExamples() {
        for (int k = 0; k < EXAMPLES.length; k++) {
            System.out.println();
            System.out.println("##########################################################################");
            System.out.println(" EXAMPLE " + (k + 1) + " of " + EXAMPLES.length + ": \"" + EXAMPLES[k][0] + "\"");
            System.out.println(" " + EXAMPLES[k][1]);
            System.out.println("##########################################################################");
            analyseAndPrint(EXAMPLES[k][0], "all");
        }
    }

    /**
     * Turns the user's answer into sorted positions to verify:
     *   empty / null -> default pick (first, middle, last, longest LCP)
     *   "all"        -> every adjacent pair
     *   "1 3 5"      -> those positions (invalid ones are reported and skipped)
     */
    private static List<Integer> parsePairChoice(String choice, SuffixAnalysis analysis) {
        if (choice == null || choice.trim().isEmpty()) {
            return AdjacentPairVerifier.defaultSelection(analysis);
        }
        List<Integer> positions = new ArrayList<Integer>();
        if (choice.trim().equalsIgnoreCase("all")) {
            for (int r = 1; r < analysis.length(); r++) {
                positions.add(r);
            }
            return positions;
        }
        for (String token : choice.trim().split("[\\s,]+")) {
            try {
                int r = Integer.parseInt(token);
                if (r >= 1 && r < analysis.length()) {
                    positions.add(r);
                } else {
                    System.out.println("  Skipping " + r + ": valid pair positions are 1 to " + (analysis.length() - 1));
                }
            } catch (NumberFormatException e) {
                System.out.println("  Skipping \"" + token + "\": not a number");
            }
        }
        return positions;
    }

    private static void printJson(SuffixAnalysis analysis) {
        System.out.println("{\"sa\":" + Arrays.toString(analysis.suffixArray).replace(" ", "")
                + ",\"rank\":" + Arrays.toString(analysis.rankArray).replace(" ", "")
                + ",\"lcp\":" + Arrays.toString(analysis.lcpArray()).replace(" ", "")
                + ",\"kasaiComparisons\":" + analysis.kasai.characterComparisons
                + ",\"naiveComparisons\":" + analysis.naive.characterComparisons + "}");
    }

    // ----------------------------------------------------------------------------------- helpers
    private static String ask(Scanner input, String prompt) {
        System.out.print(prompt);
        return input.hasNextLine() ? input.nextLine() : null;   // null = input closed (Ctrl+D / end of file)
    }

    private static String joinFrom(String[] args, int start) {
        StringBuilder b = new StringBuilder();
        for (int i = start; i < args.length; i++) {
            if (i > start) {
                b.append(' ');
            }
            b.append(args[i]);
        }
        return b.toString();
    }

    private static void printBanner() {
        System.out.println();
        System.out.println("  ==============================================================");
        System.out.println("   SUFFIX SIMILARITY REPORT  -  Kasai LCP (Case Study 89, CO3)");
        System.out.println("   suffix array  ->  rank array  ->  LCP array  ->  verification");
        System.out.println("  ==============================================================");
        System.out.println();
    }

    private static void printHelp() {
        System.out.println("Usage:");
        System.out.println("  java -cp out kasai.Main                  interactive menu");
        System.out.println("  java -cp out kasai.Main --text <text>    analyse one text");
        System.out.println("  java -cp out kasai.Main --examples       built-in normal and boundary cases");
        System.out.println("  java -cp out kasai.Main --bench          Kasai vs naive benchmark");
        System.out.println("  java -cp out kasai.Main --json <text>    arrays as JSON");
    }
}
