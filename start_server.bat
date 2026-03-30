@echo off
title F5 Cafe Local Server
echo ----------------------------------------
echo Starting F5 Cafe Local Server...
echo ----------------------------------------
start http://localhost:3000
node server.js
if %errorlevel% neq 0 (
    echo.
    echo Error: Failed to start the server. 
    echo Please make sure Node.js is installed on your system.
    pause
)
