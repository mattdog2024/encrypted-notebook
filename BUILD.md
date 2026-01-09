# 打包说明

## 准备工作

### 1. 安装 electron-builder
```bash
npm install --save-dev electron-builder
```

### 2. 准备图标文件
将应用图标放在 `build/icon.ico` 路径下（Windows 图标文件）。

如果没有图标，可以暂时跳过这一步，electron-builder 会使用默认图标。

### 3. 确保 better-sqlite3 已为 Electron 编译
在打包前，需要确保 better-sqlite3 是为 Electron 编译的：

```bash
# 使用你的 rebuild-final.bat 脚本
rebuild-final.bat
```

或者手动编译：
```bash
node-gyp rebuild --target=28.3.3 --arch=x64 --dist-url=https://electronjs.org/headers
```

## 打包步骤

### 方式一：打包成安装程序（推荐）
```bash
npm run dist
```

这会在 `release` 目录下生成：
- `加密笔记本 Setup 1.0.0.exe` - NSIS 安装程序
- 用户可以选择安装位置
- 自动创建桌面快捷方式和开始菜单项

### 方式二：仅打包不生成安装程序（用于测试）
```bash
npm run pack
```

这会在 `release` 目录下生成未打包的应用文件，用于测试。

## 单实例限制

应用已配置为单实例运行：
- 当尝试启动第二个实例时，会自动聚焦到已运行的实例
- 第二个实例会自动退出
- 实现代码在 `src/main/main.ts` 中使用 `app.requestSingleInstanceLock()`

## 打包配置说明

在 `package.json` 中的 `build` 配置：

```json
{
  "build": {
    "appId": "com.encrypted.notebook",
    "productName": "加密笔记本",
    "directories": {
      "output": "release"
    },
    "win": {
      "target": "nsis",
      "icon": "build/icon.ico"
    },
    "nsis": {
      "oneClick": false,
      "allowToChangeInstallationDirectory": true,
      "perMachine": false,
      "createDesktopShortcut": true,
      "createStartMenuShortcut": true
    }
  }
}
```

## 常见问题

### 1. 打包后数据库路径问题
应用会自动将数据库保存在用户数据目录：
- Windows: `C:\Users\{用户名}\AppData\Roaming\encrypted-notebook\notebook.db`

### 2. better-sqlite3 模块问题
如果打包后运行出现 better-sqlite3 相关错误：
1. 确保在打包前使用正确的 Electron 版本编译了 better-sqlite3
2. 检查 `extraResources` 配置是否正确包含了 `.node` 文件

### 3. 图标不显示
如果没有准备图标文件，可以：
1. 使用在线工具将 PNG 转换为 ICO 格式
2. 将图标文件放在 `build/icon.ico`
3. 重新打包

## 测试打包结果

1. 打包完成后，在 `release` 目录找到安装程序
2. 运行安装程序进行安装
3. 测试应用功能是否正常
4. 尝试启动第二个实例，验证单实例限制是否生效

## 分发

打包完成后，可以将 `release` 目录下的安装程序分发给用户：
- `加密笔记本 Setup 1.0.0.exe` - 用户双击即可安装
