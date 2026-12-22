@echo off
title GTA condo dashboard
cd /d "%~dp0"

if not exist "package.json" goto notunzipped

where npm >nul 2>nul
if errorlevel 1 goto nonode
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=12)||(a===20&&b>=19)?0:1)"
if errorlevel 1 goto nonode

rem Install on the first run, and again if an update added a package
if not exist "node_modules\.package-lock.json" goto install
node -e "const p=require('./package.json');process.exit(Object.keys({...p.dependencies,...p.devDependencies}).every(d=>require('fs').existsSync('node_modules/'+d))?0:1)"
if not errorlevel 1 goto run

:install
echo Downloading what the website needs. This only happens on the first run or after an update.
echo.
call npm ci --no-fund --no-audit
if errorlevel 1 goto installfailed

:run
echo.
echo Starting the website. It will open in your browser.
echo Keep this window open while you use it. Close it to stop the website.
echo.
node "node_modules\vite\bin\vite.js" --open
if errorlevel 1 pause
exit /b

:nonode
echo Node.js is missing or too old, so the ready-made copy will open instead.
echo It looks and works the same, but it will not show changes you make to the code.
echo To run the React version, install the LTS version from https://nodejs.org
echo and then open this file again.
goto readymade

:installfailed
echo.
echo The download failed. Check your internet connection and try again.
echo Opening the ready-made copy for now.

:readymade
start "" "%~dp0dist\index.html"
echo.
pause
exit /b

:notunzipped
echo The website files are not next to this file.
echo Right-click the zip, choose "Extract All", then open this file from the new folder.
echo.
pause
