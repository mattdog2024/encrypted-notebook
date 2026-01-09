# 打包配置完成总结

## ✅ 已完成的配置

### 1. 单实例锁定
- **文件**: `src/main/main.ts`
- **功能**: 使用 `app.requestSingleInstanceLock()` 实现
- **效果**: 
  - 只允许运行一个应用实例
  - 尝试启动第二个实例时，自动聚焦到第一个实例
  - 第二个实例自动退出

### 2. 打包配置
- **文件**: `package.json`
- **添加的依赖**: `electron-builder@^24.9.1`
- **配置项**:
  - 应用 ID: `com.encrypted.notebook`
  - 产品名称: `加密笔记本`
  - 输出目录: `release`
  - 目标平台: Windows x64
  - 安装程序类型: NSIS

### 3. 打包脚本
- **npm run pack**: 打包但不生成安装程序（测试用）
- **npm run dist**: 完整打包并生成安装程序
- **package-app.bat**: 一键打包脚本（自动处理所有步骤）

### 4. 文档
- **BUILD.md**: 基础打包说明
- **PACKAGE_GUIDE.md**: 详细打包指南
- **build/README.md**: 图标文件说明

## 📋 使用步骤

### 快速打包（推荐）
```bash
# 运行一键打包脚本
package-app.bat
```

### 手动打包
```bash
# 1. 安装 electron-builder
npm install

# 2. 编译 better-sqlite3 for Electron
rebuild-final.bat

# 3. 打包应用
npm run dist
```

## 📦 打包输出

打包完成后，在 `release` 目录下：
```
release/
├── 加密笔记本 Setup 1.0.0.exe    # 👈 这是要分发的安装程序
├── win-unpacked/                  # 未打包的应用文件
└── builder-effective-config.yaml  # 构建配置
```

## 🎯 功能特性

### 单实例运行
✅ 只允许运行一个实例  
✅ 自动聚焦已运行的窗口  
✅ 第二个实例自动退出  

### 安装程序
✅ 用户可选择安装位置  
✅ 自动创建桌面快捷方式  
✅ 自动创建开始菜单项  
✅ 支持完整卸载  

### 数据安全
✅ 数据库保存在用户目录  
✅ 卸载不会删除用户数据  
✅ 支持数据备份和迁移  

## 🧪 测试清单

### 打包前测试
- [ ] 运行 `npm run dev` 确保应用正常工作
- [ ] 运行 `test-single-instance.bat` 测试单实例功能
- [ ] 确保 better-sqlite3 已为 Electron 编译

### 打包后测试
- [ ] 运行安装程序，测试安装过程
- [ ] 启动应用，测试基本功能
- [ ] 尝试启动第二个实例，验证单实例限制
- [ ] 测试创建笔记、加密、搜索等功能
- [ ] 测试卸载程序

## 📝 注意事项

### 1. better-sqlite3 编译
**重要**: 打包前必须使用 Electron 版本编译 better-sqlite3

```bash
# 使用提供的脚本
rebuild-final.bat

# 或手动编译
node-gyp rebuild --target=28.3.3 --arch=x64 --dist-url=https://electronjs.org/headers
```

### 2. 图标文件（可选）
如果需要自定义图标：
1. 准备 256x256 或更大的 PNG 图片
2. 转换为 ICO 格式（使用在线工具）
3. 保存为 `build/icon.ico`
4. 重新打包

### 3. 版本号
修改 `package.json` 中的 `version` 字段来更新版本号：
```json
{
  "version": "1.0.0"  // 修改这里
}
```

## 🚀 分发应用

### 方式一：直接分发（推荐）
将 `release\加密笔记本 Setup 1.0.0.exe` 发送给用户

### 方式二：压缩后分发
```bash
# 压缩安装程序
7z a 加密笔记本-v1.0.0.7z "release\加密笔记本 Setup 1.0.0.exe"
```

### 方式三：便携版
```bash
# 生成便携版
npm run pack

# 压缩 win-unpacked 目录
7z a 加密笔记本-便携版-v1.0.0.7z release\win-unpacked\*
```

## 🔧 常见问题

### Q: 打包后运行报错
**A**: 确保 better-sqlite3 使用 Electron 版本编译，运行 `rebuild-final.bat`

### Q: 图标不显示
**A**: 准备 ICO 格式图标，放在 `build/icon.ico`，重新打包

### Q: 安装程序太大
**A**: 这是正常的，包含了完整的 Electron 运行时（约 150-200MB）

### Q: 如何更新版本
**A**: 修改 `package.json` 的 `version` 字段，重新打包

## 📚 相关文档

- **BUILD.md** - 基础打包说明
- **PACKAGE_GUIDE.md** - 详细打包指南（推荐阅读）
- **build/README.md** - 图标文件说明

## 🎉 下一步

1. [ ] 运行 `package-app.bat` 进行打包
2. [ ] 测试生成的安装程序
3. [ ] 准备应用图标（可选）
4. [ ] 准备用户文档
5. [ ] 分发应用

---

**配置完成时间**: 2025-12-24  
**Electron 版本**: 28.1.0  
**Node.js 版本**: 建议 v18+  
**目标平台**: Windows x64
