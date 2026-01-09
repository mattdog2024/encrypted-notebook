# 打包指南 - 加密笔记本

## 快速开始

### 一键打包（推荐）

直接运行打包脚本：
```bash
package-app.bat
```

这个脚本会自动完成：
1. 检查 Node.js 环境
2. 安装 electron-builder
3. 编译 better-sqlite3 for Electron
4. 打包应用

### 手动打包

如果自动脚本失败，可以手动执行以下步骤：

#### 步骤 1: 安装 electron-builder
```bash
npm install --save-dev electron-builder
```

#### 步骤 2: 编译 better-sqlite3
打开 **Visual Studio 2026 Developer Command Prompt**，然后执行：
```bash
cd D:\kaifa\加密笔记本
cd node_modules\better-sqlite3
node-gyp rebuild --target=28.3.3 --arch=x64 --dist-url=https://electronjs.org/headers
cd ..\..
```

#### 步骤 3: 打包应用
```bash
npm run dist
```

## 打包输出

打包完成后，在 `release` 目录下会生成：

```
release/
├── 加密笔记本 Setup 1.0.0.exe    # 安装程序（分发给用户）
├── win-unpacked/                  # 未打包的应用文件（用于测试）
└── builder-effective-config.yaml  # 构建配置（调试用）
```

## 功能特性

### ✅ 单实例运行
- 应用只允许运行一个实例
- 尝试启动第二个实例时，会自动聚焦到已运行的窗口
- 第二个实例会自动退出

### ✅ 安装选项
- 用户可以选择安装位置
- 自动创建桌面快捷方式
- 自动创建开始菜单项
- 支持卸载

### ✅ 数据持久化
- 数据库自动保存在用户数据目录
- Windows: `C:\Users\{用户名}\AppData\Roaming\encrypted-notebook\`
- 卸载应用不会删除用户数据

## 测试打包结果

### 1. 测试安装
```bash
# 运行安装程序
release\加密笔记本 Setup 1.0.0.exe
```

### 2. 测试单实例限制
1. 启动应用
2. 再次双击桌面快捷方式或安装程序
3. 验证是否聚焦到第一个窗口而不是打开新窗口

### 3. 测试功能
- 创建密码
- 创建笔记
- 测试加密功能
- 测试自动分类
- 测试搜索功能

## 自定义配置

### 修改应用名称
编辑 `package.json`：
```json
{
  "name": "encrypted-notebook",
  "productName": "加密笔记本",  // 修改这里
  "version": "1.0.0"             // 修改版本号
}
```

### 修改应用图标
1. 准备 256x256 或更大的 PNG 图片
2. 转换为 ICO 格式
3. 保存为 `build/icon.ico`
4. 重新打包

### 修改安装程序设置
编辑 `package.json` 中的 `build.nsis` 配置：
```json
{
  "nsis": {
    "oneClick": false,                          // 是否一键安装
    "allowToChangeInstallationDirectory": true, // 允许选择安装目录
    "perMachine": false,                        // 是否为所有用户安装
    "createDesktopShortcut": true,              // 创建桌面快捷方式
    "createStartMenuShortcut": true,            // 创建开始菜单项
    "shortcutName": "加密笔记本"                // 快捷方式名称
  }
}
```

## 常见问题

### Q1: 打包后运行报错 "better-sqlite3 模块加载失败"
**解决方案：**
1. 确保在打包前使用 Electron 版本编译了 better-sqlite3
2. 运行 `package-app.bat` 脚本，它会自动处理
3. 或手动运行 `rebuild-final.bat`

### Q2: 打包后图标不显示
**解决方案：**
1. 准备 ICO 格式的图标文件
2. 放在 `build/icon.ico`
3. 重新打包

### Q3: 安装程序太大
**原因：** 包含了完整的 Electron 运行时和 Node.js 模块

**优化方案：**
1. 在 `package.json` 的 `build.files` 中排除不需要的文件
2. 使用 `asar` 打包（electron-builder 默认启用）
3. 考虑使用 7-Zip 压缩安装程序

### Q4: 如何更新应用版本
1. 修改 `package.json` 中的 `version` 字段
2. 重新打包
3. 新版本会生成新的安装程序文件名

### Q5: 如何实现自动更新
需要额外配置 electron-updater：
1. 安装 `electron-updater`
2. 配置更新服务器
3. 在主进程中添加更新检查逻辑

## 分发应用

### 方式一：直接分发安装程序
将 `release\加密笔记本 Setup 1.0.0.exe` 发送给用户

### 方式二：压缩后分发
```bash
# 使用 7-Zip 或 WinRAR 压缩
7z a 加密笔记本-v1.0.0.7z "release\加密笔记本 Setup 1.0.0.exe"
```

### 方式三：创建便携版
1. 使用 `npm run pack` 生成未打包版本
2. 将 `release\win-unpacked` 目录压缩
3. 用户解压后直接运行 `加密笔记本.exe`

## 代码签名（可选）

为了避免 Windows SmartScreen 警告，建议对应用进行代码签名：

1. 购买代码签名证书
2. 配置 `package.json`：
```json
{
  "build": {
    "win": {
      "certificateFile": "path/to/cert.pfx",
      "certificatePassword": "password"
    }
  }
}
```
3. 重新打包

## 技术细节

### 单实例实现
在 `src/main/main.ts` 中：
```typescript
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}
```

### 打包流程
1. `npm run build` - 编译 TypeScript 和 React 代码
2. `electron-builder` - 打包 Electron 应用
3. NSIS - 创建 Windows 安装程序

### 文件结构
```
打包后的应用/
├── resources/
│   ├── app.asar              # 应用代码（压缩）
│   └── better-sqlite3/       # 原生模块
├── 加密笔记本.exe            # 主程序
└── 其他 Electron 运行时文件
```

## 下一步

- [ ] 添加应用图标
- [ ] 测试打包结果
- [ ] 配置自动更新（可选）
- [ ] 申请代码签名证书（可选）
- [ ] 准备用户文档
- [ ] 发布应用

## 支持

如有问题，请检查：
1. Node.js 版本是否正确（建议 v18+）
2. Visual Studio Build Tools 是否正确安装
3. better-sqlite3 是否正确编译
4. 查看 `release` 目录下的日志文件
