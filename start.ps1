# Start both backend and frontend servers

Write-Host "Starting MedTrack PDMS..." -ForegroundColor Cyan
Write-Host ""

# Start backend in background
Write-Host "Starting backend server on port 3000..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; npm run dev" -WindowStyle Normal

# Wait a bit for backend to start
Start-Sleep -Seconds 3

# Start frontend in current window
Write-Host "Starting frontend server on port 8080..." -ForegroundColor Yellow
Write-Host ""
npm run dev
