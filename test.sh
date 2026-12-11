#!/usr/bin/env bash
# Compiles the program + tests and runs the test suite. Exit code 0 = all tests passed.
set -e
cd "$(dirname "$0")"
mkdir -p out
javac -d out $(find src test -name "*.java")
java -cp out kasai.KasaiTestSuite
