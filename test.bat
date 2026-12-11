@echo off
REM Compiles the program + tests and runs the test suite.
cd /d "%~dp0"
if not exist out mkdir out
dir /s /b src\*.java test\*.java > sources.txt
javac -d out @sources.txt
del sources.txt
java -cp out kasai.KasaiTestSuite
