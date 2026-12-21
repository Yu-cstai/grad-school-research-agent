@echo off
cd /d "%~dp0"
node tools\check.mjs --live
pause
