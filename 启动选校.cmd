@echo off
cd /d "%~dp0"
node -e "fetch('http://127.0.0.1:4387/api/health').then(r=>r.json()).then(s=>process.exit(s.app==='shore'?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
  start "" "http://127.0.0.1:4387/"
  exit /b
)
start "" "tools\desktop.html"
node --watch server.mjs
if errorlevel 1 pause
