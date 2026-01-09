# 加密随身记事本

一个安全的个人笔记应用程序，使用密码保护和 AES-256 加密存储您的重要信息。

## 功能特性

- 🔒 **密码保护** - 主密码保护，登录失败锁定机制
- 🔐 **数据加密** - AES-256-GCM 加密算法，PBKDF2 密钥派生
- 📝 **富文本编辑** - 所见即所得编辑器，支持格式化文本
- 🏷️ **标签管理** - 为笔记添加多个标签，快速分类
- 📁 **分类组织** - 创建分类，整理笔记
- 🔍 **搜索功能** - 快速搜索笔记标题
- 🤖 **自动分类** - 基于关键词自动推荐分类和标签
- 💾 **本地存储** - SQLite 数据库，完全离线可用

## 技术栈

- **前端**: Electron + React + TypeScript
- **样式**: Tailwind CSS
- **数据库**: SQLite (better-sqlite3)
- **加密**: Node.js crypto 模块
- **富文本**: Tiptap
- **图标**: Lucide React

## 开发

### 安装依赖

\`\`\`bash
npm install
\`\`\`

### 开发模式

\`\`\`bash
npm run dev
\`\`\`

### 构建

\`\`\`bash
npm run build
\`\`\`

### 测试

\`\`\`bash
npm test
\`\`\`

### 打包应用

#### 快速打包（推荐）
\`\`\`bash
package-app.bat
\`\`\`

#### 手动打包
\`\`\`bash
# 1. 安装 electron-builder
npm install

# 2. 编译 better-sqlite3 for Electron
rebuild-final.bat

# 3. 打包应用
npm run dist
\`\`\`

打包完成后，安装程序位于 `release/加密笔记本 Setup 1.0.0.exe`

详细打包说明请查看：
- **QUICK_START_PACKAGING.md** - 快速参考
- **PACKAGE_GUIDE.md** - 详细指南
- **PACKAGING_SUMMARY.md** - 配置总结

## 应用特性

### 单实例运行
- 应用只允许运行一个实例
- 尝试启动第二个实例时，会自动聚焦到已运行的窗口
- 第二个实例会自动退出

### 安装程序
- 用户可以选择安装位置
- 自动创建桌面快捷方式
- 自动创建开始菜单项
- 支持完整卸载

### 数据持久化
- 数据库自动保存在用户数据目录
- Windows: `C:\Users\{用户名}\AppData\Roaming\encrypted-notebook\`
- 卸载应用不会删除用户数据

## 项目结构

\`\`\`
encrypted-notebook/
├── src/
│   ├── main/              # Electron 主进程
│   │   ├── main.ts
│   │   └── preload.ts
│   └── renderer/          # React 渲染进程
│       └── src/
│           ├── components/
│           │   ├── Auth/
│           │   ├── Layout/
│           │   ├── Editor/
│           │   ├── Modal/
│           │   └── Common/
│           ├── types/
│           ├── App.tsx
│           └── main.tsx
├── .kiro/
│   └── specs/
│       └── encrypted-notebook/
│           ├── requirements.md
│           ├── design.md
│           ├── tasks.md
│           └── ui-design.md
└── package.json
\`\`\`

## 安全性

- 所有笔记内容使用 AES-256-GCM 加密
- 密码使用 PBKDF2 算法进行哈希存储
- 每条笔记使用唯一的初始化向量 (IV)
- 数据库文件中不包含任何明文内容
- 登录失败3次后锁定30秒

## 许可证

MIT
