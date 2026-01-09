# 快速开始指南

## 当前状态

✅ 所有测试通过（74个测试）
✅ 代码已完全实现
⚠️ 需要编译原生模块才能运行

## 问题

`better-sqlite3` 需要针对 Electron 进行编译。你的系统缺少 Visual Studio C++ 构建工具。

## 最快的解决方案

### 选项 1：安装构建工具（一次性，约 10-15 分钟）

1. 以管理员身份运行 PowerShell
2. 安装 Chocolatey（如果还没有）：
   ```powershell
   Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))
   ```

3. 安装构建工具：
   ```powershell
   choco install visualstudio2022-workload-vctools -y
   ```

4. 重新打开终端，在项目目录运行：
   ```bash
   npm rebuild better-sqlite3 --build-from-source
   ```

5. 启动应用：
   ```bash
   npm run dev
   ```

### 选项 2：手动安装 Visual Studio Build Tools

1. 下载：https://visualstudio.microsoft.com/zh-hans/downloads/#build-tools-for-visual-studio-2022

2. 运行安装程序，选择 **"使用 C++ 的桌面开发"**

3. 安装完成后：
   ```bash
   npm rebuild better-sqlite3 --build-from-source
   npm run dev
   ```

## 运行应用

安装完构建工具后：

```bash
# 方式 1：使用并发模式（推荐）
npm run dev

# 方式 2：分别启动（需要两个终端）
# 终端 1：
npm run dev:renderer

# 终端 2：
npm run dev:main
```

## 功能特性

✨ **已实现的功能：**
- ✅ 密码保护和加密存储（AES-256-GCM）
- ✅ 创建、编辑、删除笔记
- ✅ 富文本编辑器（Tiptap）
- ✅ 搜索功能
- ✅ 分类管理
- ✅ 标签系统
- ✅ 自动分类推荐
- ✅ 密码修改功能
- ✅ 失败登录锁定

## 测试

```bash
npm test
```

所有 74 个测试都通过了！

## 技术栈

- Electron 28
- React + TypeScript
- SQLite (better-sqlite3)
- Tailwind CSS
- Tiptap 富文本编辑器
- AES-256-GCM 加密

## 需要帮助？

如果遇到问题，请查看 `SETUP.md` 获取详细的故障排除指南。
