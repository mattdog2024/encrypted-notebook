@echo off
echo ========================================
echo 关闭加密笔记本应用并重新安装
echo ========================================
echo.

echo [1/2] 正在关闭应用...
taskkill /F /IM "加密笔记本.exe" 2>nul
if errorlevel 1 (
    echo 应用未运行或已关闭
) else (
    echo 应用已关闭
)
echo.

echo 等待 2 秒...
timeout /t 2 /nobreak > nul
echo.

echo [2/2] 正在启动安装程序...
start "" "release\加密笔记本 Setup 1.0.0.exe"
echo.

echo 安装程序已启动！
echo 请在安装窗口中继续操作。
echo.
pause
