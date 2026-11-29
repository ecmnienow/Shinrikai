@echo off
rem Publica o Shinrikai no Azure (infra\deploy.ps1). Repassa os parametros, ex.: azure-publish.bat -Preview
setlocal
cd /d "%~dp0"

docker info >nul 2>&1
if errorlevel 1 (
    echo O Docker nao esta rodando. Abra o Docker Desktop e rode de novo.
    set result=1
    goto fim
)

call az account show >nul 2>&1
if errorlevel 1 call az login
if errorlevel 1 (
    set result=1
    goto fim
)

gh auth status >nul 2>&1
if errorlevel 1 gh auth login --hostname github.com --git-protocol https --web
if errorlevel 1 (
    set result=1
    goto fim
)

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0infra\deploy.ps1" %*
set result=%errorlevel%

:fim
pause
exit /b %result%
