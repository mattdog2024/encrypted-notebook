# 快速打包参考

## 🚀 一键打包

```bash
package-app.bat
```

就这么简单！脚本会自动完成所有步骤。

## 📦 打包输出

```
release/加密笔记本 Setup 1.0.0.exe  ← 分发这个文件
```

## ✅ 已实现功能

- ✅ **单实例运行** - 只能运行一个应用实例
- ✅ **自动聚焦** - 尝试启动第二个实例时，聚焦到第一个窗口
- ✅ **NSIS 安装程序** - 用户友好的安装向导
- ✅ **桌面快捷方式** - 自动创建
- ✅ **开始菜单项** - 自动创建
- ✅ **可选安装位置** - 用户可以选择安装目录

## 🧪 测试步骤

1. 运行 `package-app.bat`
2. 等待打包完成
3. 运行 `release\加密笔记本 Setup 1.0.0.exe`
4. 安装应用
5. 启动应用
6. 再次双击桌面图标（测试单实例）
7. 验证是否聚焦到已运行的窗口

## 📝 可选配置

### 添加自定义图标
1. 准备 PNG 图片（256x256 或更大）
2. 转换为 ICO 格式：https://www.icoconverter.com/
3. 保存为 `build/icon.ico`
4. 重新运行 `package-app.bat`

### 修改版本号
编辑 `package.json`:
```json
{
  "version": "1.0.0"  ← 修改这里
}
```

## 🔧 故障排除

### 问题：打包失败
**解决**：确保已安装 Visual Studio Build Tools

### 问题：运行报错 "better-sqlite3"
**解决**：运行 `rebuild-final.bat`，然后重新打包

### 问题：图标不显示
**解决**：添加 `build/icon.ico` 文件，重新打包

## 📚 详细文档

- **PACKAGING_SUMMARY.md** - 完整配置总结
- **PACKAGE_GUIDE.md** - 详细打包指南
- **BUILD.md** - 基础说明

## 💡 提示

- 打包时间约 2-5 分钟
- 安装程序大小约 150-200MB（包含 Electron 运行时）
- 用户数据保存在 `%APPDATA%\encrypted-notebook\`
- 卸载不会删除用户数据

---

**准备好了吗？运行 `package-app.bat` 开始打包！** 🎉
