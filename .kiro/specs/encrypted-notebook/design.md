# 设计文档

## 概述

加密随身记事本是一个基于 Electron 的桌面应用程序，提供安全的笔记存储和管理功能。系统采用 SQLite 作为本地数据库，使用 AES-256-GCM 加密算法保护用户数据，并通过关键词匹配实现自动分类和标签推荐。

### 技术栈

- **前端框架**: Electron + React + TypeScript
- **数据库**: SQLite (better-sqlite3)
- **加密**: Node.js crypto 模块 (AES-256-GCM, PBKDF2)
- **UI 组件**: Tailwind CSS
- **富文本编辑器**: Tiptap (基于 ProseMirror)
- **状态管理**: React Context + useReducer

## 架构

```mermaid
graph TB
    subgraph "Electron 应用"
        subgraph "渲染进程 (React)"
            UI[用户界面]
            Auth[认证模块]
            NoteEditor[笔记编辑器]
            Search[搜索组件]
            TagManager[标签管理]
            CategoryManager[分类管理]
        end
        
        subgraph "主进程 (Node.js)"
            IPC[IPC 通信层]
            EncryptionEngine[加密引擎]
            AutoClassifier[自动分类引擎]
            DatabaseService[数据库服务]
        end
        
        subgraph "数据层"
            SQLite[(SQLite 数据库)]
        end
    end
    
    UI --> IPC
    Auth --> IPC
    NoteEditor --> IPC
    Search --> IPC
    TagManager --> IPC
    CategoryManager --> IPC
    
    IPC --> EncryptionEngine
    IPC --> AutoClassifier
    IPC --> DatabaseService
    
    EncryptionEngine --> DatabaseService
    AutoClassifier --> DatabaseService
    DatabaseService --> SQLite
```

### 分层架构

1. **表示层 (Renderer Process)**: React 组件处理用户交互和界面渲染
2. **通信层 (IPC)**: Electron IPC 实现进程间安全通信
3. **业务逻辑层 (Main Process)**: 加密、分类、数据处理
4. **数据访问层**: SQLite 数据库操作

## 组件和接口

### 核心接口定义

```typescript
// 笔记接口
interface Note {
  id: string;
  title: string;
  content: string;           // 加密存储的 HTML 富文本内容
  categoryId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// 富文本编辑器接口
interface IRichTextEditor {
  // 内容操作
  getHTML(): string;
  setHTML(html: string): void;
  getPlainText(): string;
  
  // 粘贴控制
  pasteWithFormat(html: string): void;
  pasteAsPlainText(text: string): void;
  
  // 格式操作
  toggleBold(): void;
  toggleItalic(): void;
  toggleUnderline(): void;
  toggleBulletList(): void;
  toggleOrderedList(): void;
  setLink(url: string): void;
  removeLink(): void;
}

// 标签接口
interface Tag {
  id: string;
  name: string;
  createdAt: Date;
}

// 笔记-标签关联
interface NoteTag {
  noteId: string;
  tagId: string;
}

// 分类接口
interface Category {
  id: string;
  name: string;
  createdAt: Date;
}

// 用户配置接口
interface UserConfig {
  passwordHash: string;      // PBKDF2 哈希
  salt: string;              // 密码盐值
  encryptionKey: string;     // 加密后的主密钥
  failedAttempts: number;
  lockUntil: Date | null;
}
```

### 加密引擎接口

```typescript
interface IEncryptionEngine {
  // 密码管理
  hashPassword(password: string, salt: string): string;
  verifyPassword(password: string, hash: string, salt: string): boolean;
  generateSalt(): string;
  
  // 密钥派生
  deriveKey(password: string, salt: string): Buffer;
  
  // 数据加密/解密
  encrypt(plaintext: string, key: Buffer): EncryptedData;
  decrypt(encryptedData: EncryptedData, key: Buffer): string;
  
  // 重新加密（密码修改时）
  reEncryptAll(notes: Note[], oldKey: Buffer, newKey: Buffer): Note[];
}

interface EncryptedData {
  ciphertext: string;        // Base64 编码的密文
  iv: string;                // Base64 编码的初始化向量
  authTag: string;           // Base64 编码的认证标签
}
```

### 自动分类引擎接口

```typescript
interface IAutoClassifier {
  // 分析笔记内容
  analyze(title: string, content: string): ClassificationResult;
  
  // 获取推荐
  suggestCategory(title: string, content: string, existingCategories: Category[]): Category | null;
  suggestTags(title: string, content: string, existingTags: Tag[]): Tag[];
  
  // 关键词规则管理
  addKeywordRule(keyword: string, categoryId: string, tagIds: string[]): void;
  getKeywordRules(): KeywordRule[];
}

interface ClassificationResult {
  suggestedCategory: Category | null;
  suggestedTags: Tag[];
  confidence: number;        // 0-1 置信度
}

interface KeywordRule {
  keyword: string;
  categoryId: string | null;
  tagIds: string[];
}
```

### 数据库服务接口

```typescript
interface IDatabaseService {
  // 初始化
  initialize(): void;
  
  // 笔记操作
  createNote(note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>): Note;
  updateNote(id: string, updates: Partial<Note>): Note;
  deleteNote(id: string): void;
  getNoteById(id: string): Note | null;
  getAllNotes(): Note[];
  searchNotes(query: string): Note[];
  getNotesByCategory(categoryId: string): Note[];
  getNotesByTag(tagId: string): Note[];
  
  // 分类操作
  createCategory(name: string): Category;
  updateCategory(id: string, name: string): Category;
  deleteCategory(id: string): void;
  getAllCategories(): Category[];
  
  // 标签操作
  createTag(name: string): Tag;
  deleteTag(id: string): void;
  getAllTags(): Tag[];
  getTagsByNoteId(noteId: string): Tag[];
  addTagToNote(noteId: string, tagId: string): void;
  removeTagFromNote(noteId: string, tagId: string): void;
  
  // 用户配置
  getUserConfig(): UserConfig | null;
  saveUserConfig(config: UserConfig): void;
  updateFailedAttempts(attempts: number, lockUntil: Date | null): void;
}
```

## 数据模型

### 数据库 Schema

```sql
-- 用户配置表
CREATE TABLE user_config (
  id INTEGER PRIMARY KEY DEFAULT 1,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  encryption_key TEXT NOT NULL,
  failed_attempts INTEGER DEFAULT 0,
  lock_until TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 分类表
CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 笔记表
CREATE TABLE notes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,          -- 加密的内容
  iv TEXT NOT NULL,               -- 初始化向量
  auth_tag TEXT NOT NULL,         -- 认证标签
  category_id TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- 标签表
CREATE TABLE tags (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 笔记-标签关联表
CREATE TABLE note_tags (
  note_id TEXT NOT NULL,
  tag_id TEXT NOT NULL,
  PRIMARY KEY (note_id, tag_id),
  FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
);

-- 关键词规则表（用于自动分类）
CREATE TABLE keyword_rules (
  id TEXT PRIMARY KEY,
  keyword TEXT NOT NULL,
  category_id TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

-- 关键词-标签关联表
CREATE TABLE keyword_tags (
  keyword_rule_id TEXT NOT NULL,
  tag_id TEXT NOT NULL,
  PRIMARY KEY (keyword_rule_id, tag_id),
  FOREIGN KEY (keyword_rule_id) REFERENCES keyword_rules(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
);

-- 索引
CREATE INDEX idx_notes_category ON notes(category_id);
CREATE INDEX idx_notes_updated ON notes(updated_at DESC);
CREATE INDEX idx_note_tags_note ON note_tags(note_id);
CREATE INDEX idx_note_tags_tag ON note_tags(tag_id);
CREATE INDEX idx_keyword_rules_keyword ON keyword_rules(keyword);
```

### 实体关系图

```mermaid
erDiagram
    USER_CONFIG ||--|| NOTES : "加密密钥"
    CATEGORIES ||--o{ NOTES : "包含"
    NOTES ||--o{ NOTE_TAGS : "拥有"
    TAGS ||--o{ NOTE_TAGS : "关联"
    KEYWORD_RULES ||--o{ KEYWORD_TAGS : "映射"
    TAGS ||--o{ KEYWORD_TAGS : "关联"
    CATEGORIES ||--o{ KEYWORD_RULES : "关联"
    
    USER_CONFIG {
        int id PK
        string password_hash
        string salt
        string encryption_key
        int failed_attempts
        datetime lock_until
    }
    
    CATEGORIES {
        string id PK
        string name UK
        datetime created_at
    }
    
    NOTES {
        string id PK
        string title
        string content
        string iv
        string auth_tag
        string category_id FK
        datetime created_at
        datetime updated_at
    }
    
    TAGS {
        string id PK
        string name UK
        datetime created_at
    }
    
    NOTE_TAGS {
        string note_id PK,FK
        string tag_id PK,FK
    }
    
    KEYWORD_RULES {
        string id PK
        string keyword
        string category_id FK
    }
    
    KEYWORD_TAGS {
        string keyword_rule_id PK,FK
        string tag_id PK,FK
    }
```



## 正确性属性

*属性是系统在所有有效执行中应该保持为真的特征或行为——本质上是关于系统应该做什么的形式化陈述。属性作为人类可读规范和机器可验证正确性保证之间的桥梁。*

### Property 1: 密码验证一致性
*对于任意* 有效密码（长度>=8），创建密码后使用相同密码进行验证应该成功
**Validates: Requirements 1.3, 1.5**

### Property 2: 弱密码拒绝
*对于任意* 长度小于8个字符的字符串，系统应该拒绝将其设置为主密码
**Validates: Requirements 1.2**

### Property 3: 加密解密往返
*对于任意* 笔记内容和有效密钥，加密后再解密应该得到原始内容
**Validates: Requirements 2.2, 2.4, 3.1, 3.2**

### Property 4: 空标题拒绝
*对于任意* 仅包含空白字符的标题字符串，系统应该拒绝保存该笔记
**Validates: Requirements 2.3**

### Property 5: 删除后不存在
*对于任意* 笔记，删除后该笔记不应存在于数据库中
**Validates: Requirements 2.5**

### Property 6: 修改时间戳更新
*对于任意* 笔记修改操作，修改后的时间戳应该大于或等于修改前的时间戳
**Validates: Requirements 2.6**

### Property 7: IV唯一性
*对于任意* 两条不同的笔记，它们的初始化向量(IV)应该不同
**Validates: Requirements 3.4**

### Property 8: 密钥派生确定性
*对于任意* 密码和盐值组合，使用PBKDF2派生的密钥应该是确定性的（相同输入产生相同输出）
**Validates: Requirements 3.3**

### Property 9: 存储数据不可读
*对于任意* 存储在数据库中的笔记内容，不应包含原始明文内容
**Validates: Requirements 3.5**

### Property 10: 搜索结果完整性
*对于任意* 搜索关键词，返回的结果应该包含所有标题中包含该关键词的笔记，且不包含不匹配的笔记
**Validates: Requirements 4.1, 4.2**

### Property 11: 清空搜索恢复全部
*对于任意* 笔记集合，清空搜索后显示的笔记数量应该等于总笔记数量
**Validates: Requirements 4.4**

### Property 12: 数据持久化一致性
*对于任意* 笔记保存操作，保存后重新读取应该得到相同的数据
**Validates: Requirements 5.2**

### Property 13: 密码修改后解密一致性
*对于任意* 密码修改操作，修改后所有笔记应该能用新密码正确解密，得到原始内容
**Validates: Requirements 6.3**

### Property 14: 密码修改回滚
*对于任意* 密码修改失败场景，原密码应该仍然有效，所有笔记应该能用原密码解密
**Validates: Requirements 6.4**

### Property 15: 时间排序正确性
*对于任意* 笔记列表，返回的笔记应该按修改时间降序排列
**Validates: Requirements 7.1, 7.2**

### Property 16: 标签关联完整性
*对于任意* 笔记和标签集合，添加的所有标签都应该与笔记正确关联，且能被检索到
**Validates: Requirements 8.2, 8.3**

### Property 17: 标签筛选准确性
*对于任意* 标签筛选操作，返回的笔记应该全部包含该标签，且不遗漏任何包含该标签的笔记
**Validates: Requirements 8.4**

### Property 18: 标签复用一致性
*对于任意* 相同名称的标签，系统中应该只存在一个标签实体
**Validates: Requirements 8.5**

### Property 19: 标签移除完整性
*对于任意* 标签移除操作，移除后笔记不应再包含该标签
**Validates: Requirements 8.6**

### Property 20: 分类创建持久性
*对于任意* 分类创建操作，创建后应该能从数据库中检索到该分类
**Validates: Requirements 9.1**

### Property 21: 分类关联正确性
*对于任意* 笔记分类操作，设置分类后笔记应该属于该分类
**Validates: Requirements 9.3, 10.4**

### Property 22: 分类筛选准确性
*对于任意* 分类筛选操作，返回的笔记应该全部属于该分类
**Validates: Requirements 9.4**

### Property 23: 分类删除后笔记归属
*对于任意* 分类删除操作，原属于该分类的笔记应该变为"未分类"
**Validates: Requirements 9.5**

### Property 24: 默认分类正确性
*对于任意* 未指定分类的笔记，应该属于"未分类"类别
**Validates: Requirements 9.6**

### Property 25: 关键词推荐一致性
*对于任意* 包含已配置关键词的笔记内容，自动分类引擎应该返回与该关键词关联的分类和标签推荐
**Validates: Requirements 10.7**

### Property 26: 拒绝推荐状态不变
*对于任意* 拒绝推荐操作，笔记的分类和标签应该保持不变
**Validates: Requirements 10.6**

### Property 27: 富文本序列化往返
*对于任意* 有效的 HTML 富文本内容，序列化后再反序列化应该得到等效的格式化内容
**Validates: Requirements 11.6, 11.7**

### Property 28: 纯文本粘贴格式移除
*对于任意* 包含 HTML 标签的内容，使用纯文本粘贴后应该只保留文本内容，不包含任何 HTML 标签
**Validates: Requirements 11.3, 11.4**

## 错误处理

### 认证错误

| 错误场景 | 处理方式 |
|---------|---------|
| 密码验证失败 | 增加失败计数，显示剩余尝试次数 |
| 账户锁定 | 显示锁定剩余时间，禁用登录按钮 |
| 密码强度不足 | 显示具体的密码要求提示 |

### 数据操作错误

| 错误场景 | 处理方式 |
|---------|---------|
| 数据库写入失败 | 显示错误提示，保留用户输入数据 |
| 解密失败 | 提示密码可能错误或数据损坏 |
| 笔记保存失败 | 自动保存到临时存储，提示用户重试 |

### 加密错误

| 错误场景 | 处理方式 |
|---------|---------|
| 密钥派生失败 | 记录错误日志，提示用户重新输入密码 |
| 加密操作失败 | 回滚操作，保持原数据不变 |
| 密码修改中断 | 回滚所有更改，保持原密码有效 |

## 测试策略

### 单元测试

使用 Jest 进行单元测试，覆盖以下模块：

1. **加密引擎测试**
   - 密码哈希和验证
   - 密钥派生
   - 加密/解密操作
   - IV 生成唯一性

2. **数据库服务测试**
   - CRUD 操作
   - 搜索功能
   - 分类和标签关联

3. **自动分类引擎测试**
   - 关键词匹配
   - 推荐生成

4. **富文本编辑器测试**
   - HTML 序列化/反序列化
   - 格式保留粘贴
   - 纯文本粘贴

### 属性测试

使用 fast-check 进行属性测试，验证正确性属性：

```typescript
// 示例：加密解密往返测试
// **Feature: encrypted-notebook, Property 3: 加密解密往返**
test('encrypt then decrypt returns original content', () => {
  fc.assert(
    fc.property(fc.string(), fc.string({ minLength: 8 }), (content, password) => {
      const salt = encryptionEngine.generateSalt();
      const key = encryptionEngine.deriveKey(password, salt);
      const encrypted = encryptionEngine.encrypt(content, key);
      const decrypted = encryptionEngine.decrypt(encrypted, key);
      return decrypted === content;
    }),
    { numRuns: 100 }
  );
});
```

### 测试配置

- 每个属性测试运行至少 100 次迭代
- 使用 fast-check 的 `fc.assert` 进行属性验证
- 测试文件使用 `.test.ts` 后缀
- 测试与源代码放在同一目录下

### 集成测试

1. **端到端流程测试**
   - 首次启动 → 创建密码 → 创建笔记 → 搜索 → 编辑 → 删除
   - 密码修改流程
   - 分类和标签管理流程

2. **数据持久化测试**
   - 应用重启后数据恢复
   - 数据库文件完整性
