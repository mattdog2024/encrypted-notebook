@echo off
echo ========================================
echo 彻底关闭加密笔记本并卸载
echo ========================================
echo.

echo [1/4] 禁用开机自启动...
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Run" /v "加密笔记本" /f 2>nul
reg delete "HKLM\Software\Microsoft\Windows\CurrentVersion\Run" /v "加密笔记本" /f 2>nul
echo 已禁用自启动
echo.

echo [2/4] 结束所有相关进程...
taskkill /F /IM "加密笔记本.exe" 2>nul
taskkill /F /IM "encrypted-notebook.exe" 2>nul
taskkill /F /IM "electron.exe" /FI "WINDOWTITLE eq 加密笔记本*" 2>nul
echo 进程已结束
echo.

echo [3/4] 等待 3 秒确保进程完全关闭...
timeout /t 3 /nobreak > nul
echo.

echo [4/4] 再次检查并结束进程...
taskkill /F /IM "加密笔记本.exe" 2>nul
taskkill /F /IM "encrypted-notebook.exe" 2>nul
echo.

echo ========================================
echo 完成！现在可以：
echo 1. 手动卸载旧版本（设置 - 应用 - 已安装的应用）
echo 2. 或者直接运行新的安装程序覆盖安装
echo ========================================
echo.
pause
