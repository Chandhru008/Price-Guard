@echo off
REM Rebuild the native module better-sqlite3 and run db.js
echo Rebuilding native modules (this may take a while)...
npm rebuild --build-from-source better-sqlite3
nIF %ERRORLEVEL% NEQ 0 (
  echo npm rebuild failed; attempting full reinstall...
  echo Removing node_modules and package-lock.json...
  rd /s /q node_modules
  if exist package-lock.json del package-lock.json
  npm install
  if %ERRORLEVEL% NEQ 0 (
    echo npm install failed. Exiting.
    pause
    exit /b 1
  )
)
echo Running db.js...
node "%~dp0db.js"
pause
