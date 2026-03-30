@echo off
title F5 Cafe Mobile & Sharing Server
echo.
echo  ========================================
echo    F5 CAFE - CONNECTION CENTER
echo  ========================================
echo.
echo  [1] Start Local Server (Cafe Wi-Fi Only)
echo  [2] Start Public Server (Share with Clients)
echo.
set /p choice="Choose an option (1 or 2): "

if "%choice%"=="1" (
    echo Starting Local Server...
    node server.js
) else if "%choice%"=="2" (
    echo Starting Public Sharing Server...
    node share_app.js
) else (
    echo Invalid choice. Starting Local Server by default...
    node server.js
)

pause
