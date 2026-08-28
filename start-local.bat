@echo off
REM Mo app o may minh. Can Python (hoac doi sang dong npx ben duoi).
cd /d "%~dp0"
echo Dang chay web server tai http://localhost:8080 ...
start "" http://localhost:8080
python -m http.server 8080
REM Neu khong co Python, xoa 2 dong tren va dung dong sau:
REM npx --yes serve -l 8080 .
