@echo off
call npm.cmd --prefix "%~dp0Frontend" run dev -- --host 0.0.0.0
