# IPC 客户端集成示例

## React 组件中使用 IPC 客户端

### 示例 1: 登录组件

```typescript
import { useState } from 'react';
import { ipcClient } from '../services/ipc-client';

function LoginScreen() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    setError('');
    
    const result = await ipcClient.verifyPassword(password);
    
    if (result.success) {
      // 登录成功，跳转到主界面
      console.log('登录成功');
    } else {
      setError(result.error || '登录失败');
    }
    
    setLoading(false);
  };

  return (
    <div>
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="输入密码"
      />
      <button onClick={handleLogin} disabled={loading}>
        {loading ? '登录中...' : '登录'}
      </button>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
```

### 示例 2: 笔记列表组件

```typescript
import { useState, useEffect } from 'react';
import { ipcClient } from '../services/ipc-client';
import type { Note } from '../types';

function NoteList() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    try {
      setLoading(true);
      const allNotes = await ipcClient.getAllNotes();
      setNotes(allNotes);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载笔记失败');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await ipcClient.deleteNote(id);
      // 重新加载笔记列表
      await loadNotes();
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除失败');
    }
  };

  if (loading) return <div>加载中...</div>;
  if (error) return <div>错误: {error}</div>;

  return (
    <div>
      {notes.map(note => (
        <div key={note.id}>
          <h3>{note.title}</h3>
          <p>{note.content.substring(0, 100)}...</p>
          <button onClick={() => handleDelete(note.id)}>删除</button>
        </div>
      ))}
    </div>
  );
}
```

### 示例 3: 笔记编辑器组件

```typescript
import { useState, useEffect } from 'react';
import { ipcClient } from '../services/ipc-client';
import type { Note, Category, Tag, ClassificationResult } from '../types';

function NoteEditor({ noteId }: { noteId?: string }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [suggestion, setSuggestion] = useState<ClassificationResult | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadCategories();
    loadTags();
    if (noteId) {
      loadNote(noteId);
    }
  }, [noteId]);

  const loadCategories = async () => {
    const cats = await ipcClient.getAllCategories();
    setCategories(cats);
  };

  const loadTags = async () => {
    const allTags = await ipcClient.getAllTags();
    setTags(allTags);
  };

  const loadNote = async (id: string) => {
    try {
      const note = await ipcClient.getNoteById(id);
      if (note) {
        setTitle(note.title);
        setContent(note.content);
        setCategoryId(note.categoryId);
        
        const noteTags = await ipcClient.getTagsByNoteId(id);
        setSelectedTags(noteTags.map(t => t.id));
      }
    } catch (err) {
      console.error('加载笔记失败:', err);
    }
  };

  const handleAnalyze = async () => {
    if (title || content) {
      const result = await ipcClient.analyzeNote(title, content);
      setSuggestion(result);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      
      if (noteId) {
        // 更新现有笔记
        await ipcClient.updateNote(noteId, {
          title,
          content,
          categoryId
        });
      } else {
        // 创建新笔记
        const newNote = await ipcClient.createNote({
          title,
          content,
          categoryId
        });
        
        // 添加标签
        for (const tagId of selectedTags) {
          await ipcClient.addTagToNote(newNote.id, tagId);
        }
      }
      
      console.log('保存成功');
    } catch (err) {
      console.error('保存失败:', err);
    } finally {
      setSaving(false);
    }
  };

  const applySuggestion = async () => {
    if (suggestion) {
      if (suggestion.suggestedCategory) {
        setCategoryId(suggestion.suggestedCategory.id);
      }
      
      const newTagIds = suggestion.suggestedTags.map(t => t.id);
      setSelectedTags([...new Set([...selectedTags, ...newTagIds])]);
      
      setSuggestion(null);
    }
  };

  return (
    <div>
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="标题"
      />
      
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="内容"
      />
      
      <select
        value={categoryId || ''}
        onChange={(e) => setCategoryId(e.target.value || null)}
      >
        <option value="">未分类</option>
        {categories.map(cat => (
          <option key={cat.id} value={cat.id}>{cat.name}</option>
        ))}
      </select>
      
      <button onClick={handleAnalyze}>分析内容</button>
      
      {suggestion && (
        <div className="suggestion">
          <p>推荐分类: {suggestion.suggestedCategory?.name || '无'}</p>
          <p>推荐标签: {suggestion.suggestedTags.map(t => t.name).join(', ')}</p>
          <button onClick={applySuggestion}>应用推荐</button>
        </div>
      )}
      
      <button onClick={handleSave} disabled={saving}>
        {saving ? '保存中...' : '保存'}
      </button>
    </div>
  );
}
```

### 示例 4: 搜索组件

```typescript
import { useState } from 'react';
import { ipcClient } from '../services/ipc-client';
import type { Note } from '../types';

function SearchBar() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Note[]>([]);
  const [searching, setSearching] = useState(false);

  const handleSearch = async (searchQuery: string) => {
    setQuery(searchQuery);
    
    if (!searchQuery.trim()) {
      // 清空搜索，显示所有笔记
      const allNotes = await ipcClient.getAllNotes();
      setResults(allNotes);
      return;
    }
    
    try {
      setSearching(true);
      const searchResults = await ipcClient.searchNotes(searchQuery);
      setResults(searchResults);
    } catch (err) {
      console.error('搜索失败:', err);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div>
      <input
        type="text"
        value={query}
        onChange={(e) => handleSearch(e.target.value)}
        placeholder="搜索笔记..."
      />
      
      {searching && <p>搜索中...</p>}
      
      <div className="results">
        {results.length === 0 ? (
          <p>未找到匹配的笔记</p>
        ) : (
          results.map(note => (
            <div key={note.id}>
              <h4>{note.title}</h4>
              <p>{note.content.substring(0, 100)}...</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
```

## 最佳实践

1. **错误处理**: 始终使用 try-catch 包裹 IPC 调用
2. **加载状态**: 在异步操作期间显示加载指示器
3. **用户反馈**: 操作成功或失败后给用户明确的反馈
4. **类型安全**: 充分利用 TypeScript 类型定义
5. **状态管理**: 考虑使用 React Context 或状态管理库来共享数据
