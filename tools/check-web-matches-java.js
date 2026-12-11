/*
 * check-web-matches-java.js
 * -------------------------
 * Proves the web demo and the Java program give IDENTICAL answers.
 * Runs both on 300 texts (fixed + random) and compares SA, rank, LCP and comparison counts.
 *
 * Usage (after compiling the Java code into out/):   node tools/check-web-matches-java.js
 */
const { execFileSync } = require("child_process");
const path = require("path");
const web = require(path.join(__dirname, "..", "web", "js", "algorithms.js"));

const fixedTexts = ["banana", "mississippi", "a", "aaaaa", "abcde", "abab", "BanANA", "to be or not to be"];
let seed = 12345;
const nextRandom = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const randomText = (alphabet, length) =>
  Array.from({ length }, () => alphabet[Math.floor(nextRandom() * alphabet.length)]).join("");

const texts = [...fixedTexts];
while (texts.length < 300) {
  const alphabet = ["ab", "abc", "acgt", "abcdefghij"][texts.length % 4];
  texts.push(randomText(alphabet, 1 + Math.floor(nextRandom() * 40)));
}

// Each text is sent to the Java program (--json mode) and to the JavaScript version.
let mismatches = 0;
for (const text of texts) {
  const javaJson = execFileSync("java", ["-cp", path.join(__dirname, "..", "out"), "kasai.Main", "--json", text], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim();
  const java = JSON.parse(javaJson.split("\n").pop());
  const js = web.analyse(text);
  const same =
    JSON.stringify(java.sa) === JSON.stringify(js.suffixArray) &&
    JSON.stringify(java.rank) === JSON.stringify(js.rankArray) &&
    JSON.stringify(java.lcp) === JSON.stringify(js.lcp) &&
    java.kasaiComparisons === js.kasai.comparisons &&
    java.naiveComparisons === js.naive.comparisons;
  if (!same) {
    mismatches++;
    console.log("MISMATCH for", JSON.stringify(text), { java, js: { sa: js.suffixArray, lcp: js.lcp } });
  }
}
console.log(`${texts.length} texts checked, ${mismatches} mismatches`);
process.exit(mismatches === 0 ? 0 : 1);
