#!/bin/bash
# ============================================================================
#  Kasai LCP project: ONE file to start everything on a Mac.
#  Double-click it (first time: right-click → Open → Open).
#
#  It will:
#    1. open the animated web demo in your browser
#    2. check that Java is installed (and tell you how if it is not)
#    3. compile the Java program
#    4. show a menu: run the program, examples, tests, benchmark, open PDFs
# ============================================================================

cd "$(dirname "$0")" || exit 1
clear

line() { echo "  ------------------------------------------------------------"; }
echo
line
echo "   SUFFIX SIMILARITY REPORT  -  Kasai LCP  (Case Study 89)"
echo "   Fauzan Baig · 150096724092"
line
echo

# 1. Web demo (works even without Java)
echo "  Opening the animated web demo in your browser..."
open "web/index.html"

# 2. Java check (a Mac without Java has a fake 'javac' that only shows a popup, so test that it really runs)
if ! javac -version >/dev/null 2>&1; then
    echo
    echo "  Java is not installed, so the console program cannot run yet."
    echo "  (The web demo works without it.)"
    echo
    echo "  Install Java (free, 2 minutes):"
    echo "    1. The download page will open now: choose 'macOS', the .pkg file."
    echo "    2. Install it, then double-click Start.command again."
    open "https://adoptium.net/temurin/releases/?os=mac&package=jdk"
    echo
    read -r -p "  Press Enter to close..." _
    exit 1
fi
echo "  Java found: $(java -version 2>&1 | grep -i version | head -n 1)"

# 3. Compile
echo "  Compiling the Java program..."
mkdir -p out
if ! javac -d out $(find src test -name "*.java"); then
    echo "  Compilation failed (see the messages above)."
    read -r -p "  Press Enter to close..." _
    exit 1
fi
echo "  Ready."

# 4. Menu
while true; do
    echo
    line
    echo "   What do you want to do?"
    line
    echo "   1) Run the program (type any text)"
    echo "   2) Analyse \"banana\" (the example used everywhere)"
    echo "   3) Run all built-in examples (normal + boundary cases)"
    echo "   4) Run the 21 tests"
    echo "   5) Benchmark: Kasai vs the simple method"
    echo "   6) Open the report, slides and study guides (PDFs)"
    echo "   7) Open the web demo again"
    echo "   8) Quit"
    echo
    read -r -p "   Choose 1-8: " choice
    echo
    case "$choice" in
        1) java -cp out kasai.Main ;;
        2) java -cp out kasai.Main --text banana ;;
        3) java -cp out kasai.Main --examples ;;
        4) java -cp out kasai.KasaiTestSuite ;;
        5) java -cp out kasai.Main --bench ;;
        6) open docs/*.pdf ;;
        7) open "web/index.html" ;;
        8|q|Q) echo "  Bye!"; exit 0 ;;
        *) echo "  Please type a number from 1 to 8." ;;
    esac
done
