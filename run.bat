@echo off
REM ============================================================
REM run.bat - Sobe Backend (Spring Boot) e Frontend (React/Vite)
REM sem usar Docker. Abre cada um em sua propria janela de CMD.
REM
REM Coloque este arquivo na RAIZ do repositorio (mesmo nivel
REM da pasta "Codigo"), pois os caminhos abaixo sao relativos
REM a este arquivo.
REM ============================================================

setlocal

set "ROOT=%~dp0"
set "BACKEND_DIR=%ROOT%Codigo\backend\backend"
set "FRONTEND_DIR=%ROOT%Codigo\frontend\frontend"

echo ============================================================
echo   C3T Viagens - Iniciando Backend e Frontend (sem Docker)
echo ============================================================
echo.

REM --- Verifica se as pastas existem ---
if not exist "%BACKEND_DIR%\mvnw.cmd" (
    echo [ERRO] Nao encontrei "%BACKEND_DIR%\mvnw.cmd".
    echo Verifique se este run.bat esta na raiz do repositorio.
    pause
    exit /b 1
)

if not exist "%FRONTEND_DIR%\package.json" (
    echo [ERRO] Nao encontrei "%FRONTEND_DIR%\package.json".
    echo Verifique se este run.bat esta na raiz do repositorio.
    pause
    exit /b 1
)

REM --- Inicia o Backend (Spring Boot) em uma nova janela ---
echo Iniciando BACKEND (Spring Boot) em nova janela...
start "C3T - Backend (Spring Boot)" cmd /k "cd /d "%BACKEND_DIR%" && mvnw.cmd spring-boot:run"

REM --- Aguarda um pouco para o backend comecar a subir ---
timeout /t 5 /nobreak >nul

REM --- Inicia o Frontend (React + Vite) em outra janela ---
echo Iniciando FRONTEND (React + Vite) em nova janela...
start "C3T - Frontend (Vite)" cmd /k "cd /d "%FRONTEND_DIR%" && npm install && npm run dev"

echo.
echo ============================================================
echo   Backend  -> http://localhost:8080
echo   Frontend -> http://localhost:5173 (endereco exibido pelo Vite)
echo ============================================================
echo.
echo Duas janelas de CMD foram abertas com os logs de cada servico.
echo Feche essas janelas (ou pressione Ctrl+C nelas) para parar os servicos.
echo.
echo IMPORTANTE: o backend usa PostgreSQL (spring-boot-starter-data-jpa +
echo driver postgresql). Se o application.properties nao tiver
echo spring.datasource.url / username / password configurados, e voce
echo nao tiver um PostgreSQL rodando localmente, o backend pode falhar
echo ao iniciar. Configure isso em:
echo   Codigo\backend\backend\src\main\resources\application.properties
echo.

endlocal