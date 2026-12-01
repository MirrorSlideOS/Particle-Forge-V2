@echo off
setlocal
cd /d "%~dp0"
title QPOP.EXE - Particle Forge V2

if not exist "dist\index.html" (
  echo [SHOCKOS ERROR] dist\index.html was not found.
  pause
  exit /b 1
)

start "" "%~dp0dist\index.html"
exit /b 0
