@echo off
rem Stops ASCEND and gives its memory back to Windows.
if "%ASCEND_DIR%"=="" set ASCEND_DIR=~/ascend
wsl -d Ubuntu -- bash -lc "cd %ASCEND_DIR% && scripts/ascend stop"
wsl --terminate Ubuntu
