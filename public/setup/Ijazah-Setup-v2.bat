@echo off
title Ijazah v2 — Desktop Setup
setlocal

set "APP_URL=https://ijazahth.vercel.app/"
set "SHORTCUT=%USERPROFILE%\Desktop\Ijazah.lnk"

echo ============================================
echo   Ijazah v2 (2.0.0) - Windows Desktop Setup
echo ============================================
echo.

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ws = New-Object -ComObject WScript.Shell; " ^
  "$s = $ws.CreateShortcut('%SHORTCUT%'); " ^
  "$edge = '${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe'; " ^
  "$chrome = '$env:ProgramFiles\Google\Chrome\Application\chrome.exe'; " ^
  "if (Test-Path $edge) { $s.TargetPath = $edge; $s.Arguments = '--app=%APP_URL%'; } " ^
  "elseif (Test-Path $chrome) { $s.TargetPath = $chrome; $s.Arguments = '--app=%APP_URL%'; } " ^
  "else { $s.TargetPath = '%APP_URL%'; } " ^
  "$s.WorkingDirectory = '%~dp0..\..'; " ^
  "$s.IconLocation = '%~dp0..\icons\icon 256xp.ico'; " ^
  "$s.Save();"

echo Desktop shortcut created at: %SHORTCUT%
echo Opening Ijazah...
start "" "%SHORTCUT%"
endlocal
