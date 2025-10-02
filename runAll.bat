echo off
echo Activating virtual environment...
call analytics_engine\venv\Scripts\activate.bat

echo Starting water behavior service...

@REM start cmd /k "cd /d backend\analytics_engine\ && venv\Scripts\activate"
@REM start cmd /k "cd /d backend\services\ && python water_behavior_service.py"
start cmd /k "cd /d analytics_engine\ && venv\Scripts\activate && python water_behavior_service.py"

echo Starting RAG service (Python/FastAPI)...
start cmd /k "cd /d rag-service\ && .venv\Scripts\activate && python .\main.py"


echo Starting backend (Go)...
start cmd /k "cd /d backend && go run main.go"

echo Starting frontend (React)...
start cmd /k "cd /d frontend && npm run dev"

echo All services started in separate terminals.
pause
