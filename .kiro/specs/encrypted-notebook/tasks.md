# 实现计划

- [x] 1. 项目初始化和基础架构




  - [x] 1.1 创建 Electron + React + TypeScript 项目结构

    - 初始化 npm 项目，配置 Electron 主进程和渲染进程
    - 配置 TypeScript、Tailwind CSS
    - 设置 IPC 通信基础框架
    - _Requirements: 5.1_
  - [x] 1.2 配置测试框架


    - 安装配置 Jest 和 fast-check
    - 创建测试目录结构
    - _Requirements: 测试策略_

- [x] 2. 加密引擎实现




  - [x] 2.1 实现密码哈希和验证功能


    - 实现 `hashPassword`、`verifyPassword`、`generateSalt` 方法
    - 使用 PBKDF2 算法进行密码哈希
    - _Requirements: 1.3, 3.3_
  - [ ]* 2.2 编写属性测试：密码验证一致性
    - **Property 1: 密码验证一致性**
    - **Validates: Requirements 1.3, 1.5**
  - [ ]* 2.3 编写属性测试：弱密码拒绝
    - **Property 2: 弱密码拒绝**
    - **Validates: Requirements 1.2**
  - [x] 2.4 实现密钥派生功能


    - 实现 `deriveKey` 方法，使用 PBKDF2 派生 AES-256 密钥
    - _Requirements: 3.3_
  - [ ]* 2.5 编写属性测试：密钥派生确定性
    - **Property 8: 密钥派生确定性**
    - **Validates: Requirements 3.3**
  - [x] 2.6 实现加密和解密功能


    - 实现 `encrypt`、`decrypt` 方法，使用 AES-256-GCM
    - 为每次加密生成唯一 IV
    - _Requirements: 3.1, 3.2, 3.4_
  - [ ]* 2.7 编写属性测试：加密解密往返
    - **Property 3: 加密解密往返**
    - **Validates: Requirements 2.2, 2.4, 3.1, 3.2**
  - [ ]* 2.8 编写属性测试：IV唯一性
    - **Property 7: IV唯一性**
    - **Validates: Requirements 3.4**
  - [ ]* 2.9 编写属性测试：存储数据不可读
    - **Property 9: 存储数据不可读**
    - **Validates: Requirements 3.5**

- [x] 3. 检查点 - 确保所有测试通过




  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. 数据库服务实现




  - [x] 4.1 实现数据库初始化


    - 创建 SQLite 数据库连接
    - 实现表结构创建（user_config, notes, categories, tags, note_tags, keyword_rules, keyword_tags）
    - _Requirements: 5.1, 5.4_
  - [x] 4.2 实现用户配置存储


    - 实现 `getUserConfig`、`saveUserConfig`、`updateFailedAttempts` 方法
    - _Requirements: 1.3, 1.6_
  - [x] 4.3 实现笔记 CRUD 操作


    - 实现 `createNote`、`updateNote`、`deleteNote`、`getNoteById`、`getAllNotes` 方法
    - _Requirements: 2.2, 2.4, 2.5, 2.6_
  - [ ]* 4.4 编写属性测试：删除后不存在
    - **Property 5: 删除后不存在**
    - **Validates: Requirements 2.5**
  - [ ]* 4.5 编写属性测试：修改时间戳更新
    - **Property 6: 修改时间戳更新**
    - **Validates: Requirements 2.6**
  - [ ]* 4.6 编写属性测试：数据持久化一致性
    - **Property 12: 数据持久化一致性**
    - **Validates: Requirements 5.2**
  - [x] 4.7 实现笔记搜索功能


    - 实现 `searchNotes` 方法，在标题中搜索关键词
    - _Requirements: 4.1, 4.2_
  - [ ]* 4.8 编写属性测试：搜索结果完整性
    - **Property 10: 搜索结果完整性**
    - **Validates: Requirements 4.1, 4.2**
  - [ ]* 4.9 编写属性测试：清空搜索恢复全部
    - **Property 11: 清空搜索恢复全部**
    - **Validates: Requirements 4.4**
  - [x] 4.10 实现笔记排序功能


    - 实现按修改时间降序排列
    - _Requirements: 7.1, 7.2_
  - [ ]* 4.11 编写属性测试：时间排序正确性
    - **Property 15: 时间排序正确性**
    - **Validates: Requirements 7.1, 7.2**

- [x] 5. 检查点 - 确保所有测试通过





  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. 分类和标签功能实现




  - [x] 6.1 实现分类 CRUD 操作


    - 实现 `createCategory`、`updateCategory`、`deleteCategory`、`getAllCategories` 方法
    - 实现删除分类时笔记移至"未分类"逻辑
    - _Requirements: 9.1, 9.5, 9.6_
  - [ ]* 6.2 编写属性测试：分类创建持久性
    - **Property 20: 分类创建持久性**
    - **Validates: Requirements 9.1**
  - [ ]* 6.3 编写属性测试：分类删除后笔记归属
    - **Property 23: 分类删除后笔记归属**
    - **Validates: Requirements 9.5**
  - [ ]* 6.4 编写属性测试：默认分类正确性
    - **Property 24: 默认分类正确性**
    - **Validates: Requirements 9.6**
  - [x] 6.5 实现标签 CRUD 操作


    - 实现 `createTag`、`deleteTag`、`getAllTags`、`getTagsByNoteId` 方法
    - _Requirements: 8.2, 8.5_
  - [x] 6.6 实现笔记-标签关联操作


    - 实现 `addTagToNote`、`removeTagFromNote` 方法
    - _Requirements: 8.2, 8.3, 8.6_
  - [ ]* 6.7 编写属性测试：标签关联完整性
    - **Property 16: 标签关联完整性**
    - **Validates: Requirements 8.2, 8.3**
  - [ ]* 6.8 编写属性测试：标签复用一致性
    - **Property 18: 标签复用一致性**
    - **Validates: Requirements 8.5**
  - [ ]* 6.9 编写属性测试：标签移除完整性
    - **Property 19: 标签移除完整性**
    - **Validates: Requirements 8.6**
  - [x] 6.10 实现分类和标签筛选功能


    - 实现 `getNotesByCategory`、`getNotesByTag` 方法
    - _Requirements: 8.4, 9.4_
  - [ ]* 6.11 编写属性测试：标签筛选准确性
    - **Property 17: 标签筛选准确性**
    - **Validates: Requirements 8.4**
  - [ ]* 6.12 编写属性测试：分类筛选准确性
    - **Property 22: 分类筛选准确性**
    - **Validates: Requirements 9.4**
  - [ ]* 6.13 编写属性测试：分类关联正确性
    - **Property 21: 分类关联正确性**
    - **Validates: Requirements 9.3, 10.4**

- [x] 7. 检查点 - 确保所有测试通过





  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. 自动分类引擎实现





  - [x] 8.1 实现关键词规则管理


    - 实现 `addKeywordRule`、`getKeywordRules` 方法
    - 存储关键词与分类、标签的映射关系
    - _Requirements: 10.7_
  - [x] 8.2 实现自动分类分析功能


    - 实现 `analyze`、`suggestCategory`、`suggestTags` 方法
    - 基于关键词匹配生成推荐
    - _Requirements: 10.1, 10.2, 10.3, 10.7_
  - [ ]* 8.3 编写属性测试：关键词推荐一致性
    - **Property 25: 关键词推荐一致性**
    - **Validates: Requirements 10.7**
  - [ ]* 8.4 编写属性测试：拒绝推荐状态不变
    - **Property 26: 拒绝推荐状态不变**
    - **Validates: Requirements 10.6**

- [x] 9. 密码修改功能实现




  - [x] 9.1 实现密码修改和重新加密

    - 实现 `reEncryptAll` 方法
    - 验证旧密码，使用新密码重新加密所有笔记
    - 实现事务回滚机制
    - _Requirements: 6.1, 6.2, 6.3, 6.4_
  - [ ]* 9.2 编写属性测试：密码修改后解密一致性
    - **Property 13: 密码修改后解密一致性**
    - **Validates: Requirements 6.3**
  - [ ]* 9.3 编写属性测试：密码修改回滚
    - **Property 14: 密码修改回滚**
    - **Validates: Requirements 6.4**

- [x] 10. 检查点 - 确保所有测试通过




  - Ensure all tests pass, ask the user if questions arise.

- [x] 11. 富文本编辑器实现




  - [x] 11.1 集成 Tiptap 富文本编辑器


    - 安装配置 Tiptap 及扩展
    - 实现基本格式工具栏（粗体、斜体、下划线、列表、链接）
    - _Requirements: 11.1, 11.5_
  - [x] 11.2 实现粘贴格式控制


    - 实现保留格式粘贴（默认）
    - 实现纯文本粘贴功能
    - 绑定 Ctrl+Shift+V 快捷键
    - _Requirements: 11.2, 11.3, 11.4_
  - [x] 11.3 实现富文本序列化


    - 实现 HTML 内容的序列化和反序列化
    - 与加密引擎集成
    - _Requirements: 11.6, 11.7_
  - [ ]* 11.4 编写属性测试：富文本序列化往返
    - **Property 27: 富文本序列化往返**
    - **Validates: Requirements 11.6, 11.7**
  - [ ]* 11.5 编写属性测试：纯文本粘贴格式移除
    - **Property 28: 纯文本粘贴格式移除**
    - **Validates: Requirements 11.3, 11.4**

- [ ] 12. 检查点 - 确保所有测试通过
  - Ensure all tests pass, ask the user if questions arise.

- [x] 13. 用户界面实现





  - [x] 13.1 实现认证界面


    - 创建密码设置界面（首次启动）
    - 创建登录界面
    - 实现登录锁定显示
    - _Requirements: 1.1, 1.4, 1.6_
  - [x] 13.2 实现笔记列表界面


    - 创建侧边栏笔记列表组件
    - 显示笔记标题和修改时间
    - 实现搜索框
    - _Requirements: 4.1, 4.3, 4.4, 7.3_
  - [x] 13.3 实现笔记编辑界面


    - 集成富文本编辑器
    - 实现标题输入和验证
    - 实现分类选择下拉菜单
    - 实现标签输入和自动补全
    - _Requirements: 2.1, 2.3, 8.1, 9.2_
  - [ ]* 13.4 编写属性测试：空标题拒绝
    - **Property 4: 空标题拒绝**
    - **Validates: Requirements 2.3**
  - [x] 13.5 实现分类管理界面


    - 创建分类侧边栏
    - 实现分类创建、编辑、删除功能
    - _Requirements: 9.1, 9.4, 9.5_
  - [x] 13.6 实现自动分类推荐界面


    - 创建推荐弹窗组件
    - 显示推荐的分类和标签
    - 实现确认/拒绝操作
    - _Requirements: 10.2, 10.3, 10.4, 10.5, 10.6_
  - [x] 13.7 实现密码修改界面


    - 创建密码修改对话框
    - 实现旧密码验证和新密码设置
    - _Requirements: 6.1, 6.2_

- [x] 14. IPC 通信层实现




  - [x] 14.1 实现主进程 IPC 处理器


    - 创建认证相关 IPC 处理器
    - 创建笔记 CRUD IPC 处理器
    - 创建分类和标签 IPC 处理器
    - 创建自动分类 IPC 处理器
    - _Requirements: 全部_
  - [x] 14.2 实现渲染进程 IPC 客户端


    - 创建类型安全的 IPC 调用封装
    - 实现错误处理和状态管理
    - _Requirements: 全部_

- [x] 15. 最终检查点 - 确保所有测试通过





  - Ensure all tests pass, ask the user if questions arise.
