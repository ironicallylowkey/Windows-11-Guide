@echo off
title URL Logger
echo.
echo  Starting URL Logger...
echo  Dashboard → http://localhost:3000
echo.

:: Require admin for port 53
net session >nul 2>&1
if %errorlevel% neq 0 (
  echo  ERROR: Must run as Administrator for DNS proxy ^(port 53^).
  echo  Right-click start.bat ^> "Run as administrator"
  pause
  exit /b 1
)

node server.js
pause
