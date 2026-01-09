@echo off
call "D:\Microsoft Visual Studio\Common7\Tools\VsDevCmd.bat"
cd node_modules\better-sqlite3
set npm_config_msvs_version=
node-gyp rebuild --target=28.3.3 --arch=x64 --dist-url=https://electronjs.org/headers
cd ..\..
