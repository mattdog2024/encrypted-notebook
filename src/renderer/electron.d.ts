import type { Note, Category, Tag, ClassificationResult } from './src/types';

declare global {
  interface Window {
    electronAPI: {
      auth: {
        createPassword: (password: string) => Promise<{ success: boolean; error?: string }>;
        verifyPassword: (password: string) => Promise<{ success: boolean; error?: string }>;
        changePassword: (oldPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
        getLoginStatus: () => Promise<{ isLoggedIn: boolean; needsSetup: boolean }>;
      };
      notes: {
        create: (note: any) => Promise<Note>;
        update: (id: string, updates: any) => Promise<Note>;
        delete: (id: string) => Promise<void>;
        getById: (id: string) => Promise<Note>;
        getAll: () => Promise<Note[]>;
        search: (query: string) => Promise<Note[]>;
        getByCategory: (categoryId: string) => Promise<Note[]>;
        getByTag: (tagId: string) => Promise<Note[]>;
      };
      categories: {
        create: (name: string) => Promise<Category>;
        update: (id: string, name: string) => Promise<Category>;
        delete: (id: string) => Promise<void>;
        getAll: () => Promise<Category[]>;
      };
      tags: {
        create: (name: string) => Promise<Tag>;
        delete: (id: string) => Promise<void>;
        getAll: () => Promise<Tag[]>;
        getByNoteId: (noteId: string) => Promise<Tag[]>;
        addToNote: (noteId: string, tagId: string) => Promise<void>;
        removeFromNote: (noteId: string, tagId: string) => Promise<void>;
      };
      autoClassify: {
        analyze: (title: string, content: string) => Promise<ClassificationResult>;
        addKeywordRule: (keyword: string, categoryId: string, tagIds: string[]) => Promise<void>;
      };
    };
  }
}

export {};
