@echo off
rem Starts the home studio on this PC and opens it in the browser. Close this window to stop it.
cd /d "%~dp0"
start "" http://localhost:8080/
python -m http.server 8080 --bind 127.0.0.1
