@echo off
set "VSINSTALLDIR=D:\Microsoft Visual Studio\"
set "VCINSTALLDIR=D:\Microsoft Visual Studio\VC\"
set "VCToolsInstallDir=D:\Microsoft Visual Studio\VC\Tools\MSVC\14.50.35717\"
set "WindowsSdkDir=D:\Microsoft Visual Studio\SDK\"

call npx @electron/rebuild
