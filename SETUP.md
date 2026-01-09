# 加密笔记本 - 安装说明

## 问题说明

`better-sqlite3` 是一个原生 Node.js 模块，需要针对 Electron 的特定版本进行编译。

## 解决方案

### 方案 1：安装 Visual Studio C++ 构建工具（推荐）

1. 下载并安装 Visual Studio Build Tools：
   https://visualstudio.microsoft.com/zh-hans/visual-cpp-build-tools/

2. 在安装程序中，选择 **"Desktop development with C++"** 工作负载

3. 安装完成后，在项目目录运行：
   ```bash
   npm run rebuild
   ```

4. 然后启动应用：
   ```bash
   npm run dev:main
   ```

### 方案 2：使用预编译的二进制文件

如果你不想安装构建工具，可以尝试：

```bash
npm install --save-optional better-sqlite3
```

### 方案 3：使用 Windows 包管理器安装构建工具

如果你有 Chocolatey：
```bash
choco install visualstudio2022buildtools --package-parameters "--add Microsoft.VisualStudio.Workload.VCTools"
```

或使用 winget：
```bash
winget install Microsoft.VisualStudio.2022.BuildTools
```

## 运行应用

安装完构建工具并重新编译后：

```bash
# 开发模式（需要两个终端）
# 终端 1：
npm run dev:renderer

# 终端 2：
npm run dev:main

# 或者使用并发模式：
npm run dev
```

## 测试

```bash
npm test
```

## 构建生产版本

```bash
npm run build
```
