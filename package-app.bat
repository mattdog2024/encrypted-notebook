@echo off
echo ========================================
echo 加密笔记本 - 打包脚本
echo ========================================
echo.

echo [1/4] 检查 Node.js 环境...
node --version
if errorlevel 1 (
    echo 错误: 未找到 Node.js，请先安装 Node.js
    pause
    exit /b 1
)
echo.

echo [2/4] 安装 electron-builder（如果需要）...
call npm install --save-dev electron-builder
if errorlevel 1 (
    echo 错误: 安装 electron-builder 失败
    pause
    exit /b 1
)
echo.

echo [3/4] 编译 better-sqlite3 for Electron...
echo 使用 Visual Studio 2026 Developer Command Prompt 环境...
call "D:\Microsoft Visual Studio\VC\Auxiliary\Build\vcvars64.bat"
cd node_modules\better-sqlite3
call node-gyp rebuild --target=28.3.3 --arch=x64 --dist-url=https://electronjs.org/headers
if errorlevel 1 (
    echo 警告: better-sqlite3 编译失败，但继续打包...
)
cd ..\..
echo.

echo [4/4] 开始打包应用...
call npm run dist
if errorlevel 1 (
    echo 错误: 打包失败
    pause
    exit /b 1
)
echo.

echo ========================================
echo 打包完成！
echo 安装程序位置: release\加密笔记本 Setup 1.0.0.exe
echo ========================================
pause
