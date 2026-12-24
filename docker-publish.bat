@echo off
rem Compila o React no Windows e sobe os containers. No Docker o mesmo build pediria uns 5 GB para o WSL.
setlocal
cd /d "%~dp0"

call npm --prefix Nienow.Shinrikai.Web\ClientApp run build || exit /b 1
docker compose build api || exit /b 1
docker build --build-context wwwroot=Nienow.Shinrikai.Web/wwwroot -f Nienow.Shinrikai.Web/Dockerfile -t shinrikai-web . || exit /b 1
docker compose up -d
