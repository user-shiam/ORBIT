@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 20 or newer is required. Install it from nodejs.org and try again.
  pause
  exit /b 1
)
echo ORBIT - browser preview. Follow the address printed below.
node server.mjs %*
pause
