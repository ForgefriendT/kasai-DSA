@echo off
REM Compiles the program and starts it.
REM   run.bat                  interactive menu
REM   run.bat --text banana    analyse one text
REM   run.bat --examples       built-in normal + boundary cases
REM   run.bat --bench          Kasai vs naive benchmark
cd /d "%~dp0"
if not exist out mkdir out
dir /s /b src\*.java > sources.txt
javac -d out @sources.txt
del sources.txt
java -cp out kasai.Main %*
