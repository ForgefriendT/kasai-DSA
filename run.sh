#!/usr/bin/env bash
# Compiles the program and starts it.
#   ./run.sh                  interactive menu
#   ./run.sh --text banana    analyse one text
#   ./run.sh --examples       built-in normal + boundary cases
#   ./run.sh --bench          Kasai vs naive benchmark
set -e
cd "$(dirname "$0")"
mkdir -p out
javac -d out $(find src -name "*.java")
java -cp out kasai.Main "$@"
