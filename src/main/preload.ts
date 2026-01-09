import { contextBridge, ipcRenderer } from 'electron';

// 暴露安全的 IPC 通信接口给渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
  // 认证相关
  auth: {
    createPassword: (password: string) => ipcRenderer.invoke('auth:create-password', password),
    verifyPassword: (password: string) => ipcRenderer.invoke('auth:verify-password', password),
    changePassword: (oldPassword: string, newPassword: string) => 
      ipcRenderer.invoke('auth:change-password', oldPassword, newPassword),
    getLoginStatus: () => ipcRenderer.invoke('auth:get-login-status'),
  },

  // 笔记相关
  notes: {
    create: (note: any) => ipcRenderer.invoke('notes:create', note),
    update: (id: string, updates: any) => ipcRenderer.invoke('notes:update', id, updates),
    delete: (id: string) => ipcRenderer.invoke('notes:delete', id),
    getById: (id: string) => ipcRenderer.invoke('notes:get-by-id', id),
    getAll: () => ipcRenderer.invoke('notes:get-all'),
    search: (query: string) => ipcRenderer.invoke('notes:search', query),
    getByCategory: (categoryId: string) => ipcRenderer.invoke('notes:get-by-category', categoryId),
    getByTag: (tagId: string) => ipcRenderer.invoke('notes:get-by-tag', tagId),
  },

  // 分类相关
  categories: {
    create: (name: string) => ipcRenderer.invoke('categories:create', name),
    update: (id: string, name: string) => ipcRenderer.invoke('categories:update', id, name),
    delete: (id: string) => ipcRenderer.invoke('categories:delete', id),
    getAll: () => ipcRenderer.invoke('categories:get-all'),
  },

  // 标签相关
  tags: {
    create: (name: string) => ipcRenderer.invoke('tags:create', name),
    delete: (id: string) => ipcRenderer.invoke('tags:delete', id),
    getAll: () => ipcRenderer.invoke('tags:get-all'),
    getByNoteId: (noteId: string) => ipcRenderer.invoke('tags:get-by-note-id', noteId),
    addToNote: (noteId: string, tagId: string) => ipcRenderer.invoke('tags:add-to-note', noteId, tagId),
    removeFromNote: (noteId: string, tagId: string) => ipcRenderer.invoke('tags:remove-from-note', noteId, tagId),
  },

  // 自动分类相关
  autoClassify: {
    analyze: (title: string, content: string) => ipcRenderer.invoke('auto-classify:analyze', title, content),
    addKeywordRule: (keyword: string, categoryId: string, tagIds: string[]) => 
      ipcRenderer.invoke('auto-classify:add-keyword-rule', keyword, categoryId, tagIds),
    initTestData: () => ipcRenderer.invoke('auto-classify:init-test-data'),
    getKeywordRules: () => ipcRenderer.invoke('auto-classify:get-keyword-rules'),
  },
});

// 类型定义
export interface ElectronAPI {
  auth: {
    createPassword: (password: string) => Promise<{ success: boolean; error?: string }>;
    verifyPassword: (password: string) => Promise<{ success: boolean; error?: string }>;
    changePassword: (oldPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
    getLoginStatus: () => Promise<{ isLoggedIn: boolean; needsSetup: boolean }>;
  };
  notes: {
    create: (note: any) => Promise<any>;
    update: (id: string, updates: any) => Promise<any>;
    delete: (id: string) => Promise<void>;
    getById: (id: string) => Promise<any>;
    getAll: () => Promise<any[]>;
    search: (query: string) => Promise<any[]>;
    getByCategory: (categoryId: string) => Promise<any[]>;
    getByTag: (tagId: string) => Promise<any[]>;
  };
  categories: {
    create: (name: string) => Promise<any>;
    update: (id: string, name: string) => Promise<any>;
    delete: (id: string) => Promise<void>;
    getAll: () => Promise<any[]>;
  };
  tags: {
    create: (name: string) => Promise<any>;
    delete: (id: string) => Promise<void>;
    getAll: () => Promise<any[]>;
    getByNoteId: (noteId: string) => Promise<any[]>;
    addToNote: (noteId: string, tagId: string) => Promise<void>;
    removeFromNote: (noteId: string, tagId: string) => Promise<void>;
  };
  autoClassify: {
    analyze: (title: string, content: string) => Promise<any>;
    addKeywordRule: (keyword: string, categoryId: string, tagIds: string[]) => Promise<void>;
    initTestData: () => Promise<{ success: boolean; message: string }>;
    getKeywordRules: () => Promise<any[]>;
  };
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
