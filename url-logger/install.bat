@echo off
title URL Logger - Installer
echo.
echo  =========================================
echo   URL Logger - Installer
echo  =========================================
echo.

:: Require admin
net session >nul 2>&1
if %errorlevel% neq 0 (
  echo  ERROR: Run this file as Administrator.
  echo  Right-click install.bat ^> "Run as administrator"
  pause
  exit /b 1
)

:: Check Node.js
where node >nul 2>&1
if %errorlevel% neq 0 (
  echo  ERROR: Node.js is not installed.
  echo  Download it from https://nodejs.org/ ^(LTS version^)
  pause
  exit /b 1
)
echo  Node.js: OK
node --version

echo.
echo  Installing npm packages...
call npm install
if %errorlevel% neq 0 (
  echo  ERROR: npm install failed.
  pause
  exit /b 1
)

echo.
echo  Adding Windows Firewall rules...
netsh advfirewall firewall delete rule name="URL Logger DNS"    >nul 2>&1
netsh advfirewall firewall delete rule name="URL Logger Web"    >nul 2>&1
netsh advfirewall firewall add rule name="URL Logger DNS" protocol=UDP dir=in localport=53   action=allow >nul
netsh advfirewall firewall add rule name="URL Logger Web" protocol=TCP dir=in localport=3000 action=allow >nul
echo  Firewall rules added.

echo.
echo  =========================================
echo   Installation complete!
echo.
echo   Start the server:  start.bat  (as Admin)
echo   Dashboard opens at http://localhost:3000
echo  =========================================
echo.
pause
