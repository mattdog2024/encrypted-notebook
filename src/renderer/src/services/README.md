# IPC Client 使用指南

## 概述

`ipc-client.ts` 提供了类型安全的 IPC 通信封装，用于渲染进程与主进程之间的通信。

## 使用方法

### 导入客户端

```typescript
import { ipcClient } from './services/ipc-client';
```

### 认证操作

```typescript
// 创建密码
const result = await ipcClient.createPassword('mypassword123');
if (result.success) {
  console.log('密码创建成功');
} else {
  console.error('错误:', result.error);
}

// 验证密码
const loginResult = await ipcClient.verifyPassword('mypassword123');

// 修改密码
const changeResult = await ipcClient.changePassword('oldpass', 'newpass');

// 获取登录状态
const status = await ipcClient.getLoginStatus();
```

### 笔记操作

```typescript
// 创建笔记
const note = await ipcClient.createNote({
  title: '我的笔记',
  content: '笔记内容',
  categoryId: 'category-id'
});

// 更新笔记
const updatedNote = await ipcClient.updateNote('note-id', {
  title: '新标题',
  content: '新内容'
});

// 删除笔记
await ipcClient.deleteNote('note-id');

// 获取所有笔记
const notes = await ipcClient.getAllNotes();

// 搜索笔记
const searchResults = await ipcClient.searchNotes('关键词');

// 根据分类获取笔记
const categoryNotes = await ipcClient.getNotesByCategory('category-id');

// 根据标签获取笔记
const tagNotes = await ipcClient.getNotesByTag('tag-id');
```

### 分类操作

```typescript
// 创建分类
const category = await ipcClient.createCategory('工作');

// 更新分类
const updated = await ipcClient.updateCategory('category-id', '新名称');

// 删除分类
await ipcClient.deleteCategory('category-id');

// 获取所有分类
const categories = await ipcClient.getAllCategories();
```

### 标签操作

```typescript
// 创建标签
const tag = await ipcClient.createTag('重要');

// 删除标签
await ipcClient.deleteTag('tag-id');

// 获取所有标签
const tags = await ipcClient.getAllTags();

// 获取笔记的标签
const noteTags = await ipcClient.getTagsByNoteId('note-id');

// 为笔记添加标签
await ipcClient.addTagToNote('note-id', 'tag-id');

// 从笔记移除标签
await ipcClient.removeTagFromNote('note-id', 'tag-id');
```

### 自动分类

```typescript
// 分析笔记内容
const result = await ipcClient.analyzeNote('标题', '内容');
console.log('推荐分类:', result.suggestedCategory);
console.log('推荐标签:', result.suggestedTags);
console.log('置信度:', result.confidence);

// 添加关键词规则
await ipcClient.addKeywordRule('关键词', 'category-id', ['tag-id-1', 'tag-id-2']);
```

## 错误处理

所有方法都包含错误处理：

- 认证方法返回 `{ success: boolean; error?: string }` 格式
- 其他方法在失败时抛出错误，需要使用 try-catch 捕获

```typescript
try {
  const notes = await ipcClient.getAllNotes();
  // 处理笔记
} catch (error) {
  console.error('获取笔记失败:', error.message);
}
```

## 类型安全

所有方法都有完整的 TypeScript 类型定义，IDE 会提供自动补全和类型检查。
