@echo off
echo ========================================
echo 测试单实例功能
echo ========================================
echo.
echo 正在启动第一个实例...
start "" npm run dev
echo 等待 5 秒...
timeout /t 5 /nobreak > nul
echo.
echo 正在尝试启动第二个实例...
echo 如果单实例功能正常，第二个实例应该会自动退出，
echo 并且第一个实例的窗口会被聚焦。
echo.
start "" npm run dev
echo.
echo 请观察应用窗口的行为。
echo 按任意键关闭此窗口...
pause > nul
