@echo off
rem Starts ASCEND inside Ubuntu (WSL2) and opens it. Change ASCEND_DIR if you cloned it elsewhere.
if "%ASCEND_DIR%"=="" set ASCEND_DIR=~/ascend
wsl -d Ubuntu -- bash -lc "cd %ASCEND_DIR% && scripts/ascend start"
if errorlevel 1 (pause & exit /b 1)
start "" http://localhost:8000
