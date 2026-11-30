@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Dang mo Studio Poster San Pham tai http://127.0.0.1:5183 ...
start "" http://127.0.0.1:5183
node may-chu-thu.js
