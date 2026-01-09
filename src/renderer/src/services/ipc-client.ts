import type { Note, Category, Tag, ClassificationResult } from '../types';

/**
 * IPC 客户端类
 * 提供类型安全的 IPC 调用封装和错误处理
 */
export class IPCClient {
  private api = window.electronAPI;

  // ==================== 认证相关 ====================

  /**
   * 创建主密码
   * @param password 密码
   * @returns 操作结果
   */
  async createPassword(password: string): Promise<{ success: boolean; error?: string }> {
    try {
      return await this.api.auth.createPassword(password);
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create password'
      };
    }
  }

  /**
   * 验证密码
   * @param password 密码
   * @returns 操作结果
   */
  async verifyPassword(password: string): Promise<{ success: boolean; error?: string }> {
    try {
      return await this.api.auth.verifyPassword(password);
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to verify password'
      };
    }
  }

  /**
   * 修改密码
   * @param oldPassword 旧密码
   * @param newPassword 新密码
   * @returns 操作结果
   */
  async changePassword(
    oldPassword: string,
    newPassword: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      return await this.api.auth.changePassword(oldPassword, newPassword);
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to change password'
      };
    }
  }

  /**
   * 获取登录状态
   * @returns 登录状态
   */
  async getLoginStatus(): Promise<{ isLoggedIn: boolean; needsSetup: boolean }> {
    try {
      return await this.api.auth.getLoginStatus();
    } catch (error) {
      return {
        isLoggedIn: false,
        needsSetup: true
      };
    }
  }

  // ==================== 笔记相关 ====================

  /**
   * 创建笔记
   * @param note 笔记数据
   * @returns 创建的笔记
   */
  async createNote(note: {
    title: string;
    content: string;
    categoryId?: string | null;
  }): Promise<Note> {
    try {
      return await this.api.notes.create(note);
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to create note'
      );
    }
  }

  /**
   * 更新笔记
   * @param id 笔记 ID
   * @param updates 更新的字段
   * @returns 更新后的笔记
   */
  async updateNote(
    id: string,
    updates: {
      title?: string;
      content?: string;
      categoryId?: string | null;
    }
  ): Promise<Note> {
    try {
      return await this.api.notes.update(id, updates);
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to update note'
      );
    }
  }

  /**
   * 删除笔记
   * @param id 笔记 ID
   */
  async deleteNote(id: string): Promise<void> {
    try {
      await this.api.notes.delete(id);
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to delete note'
      );
    }
  }

  /**
   * 根据 ID 获取笔记
   * @param id 笔记 ID
   * @returns 笔记对象，如果不存在则返回 null
   */
  async getNoteById(id: string): Promise<Note | null> {
    try {
      return await this.api.notes.getById(id);
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to get note'
      );
    }
  }

  /**
   * 获取所有笔记
   * @returns 笔记数组
   */
  async getAllNotes(): Promise<Note[]> {
    try {
      return await this.api.notes.getAll();
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to get notes'
      );
    }
  }

  /**
   * 搜索笔记
   * @param query 搜索关键词
   * @returns 匹配的笔记数组
   */
  async searchNotes(query: string): Promise<Note[]> {
    try {
      return await this.api.notes.search(query);
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to search notes'
      );
    }
  }

  /**
   * 根据分类获取笔记
   * @param categoryId 分类 ID
   * @returns 该分类下的笔记数组
   */
  async getNotesByCategory(categoryId: string): Promise<Note[]> {
    try {
      return await this.api.notes.getByCategory(categoryId);
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to get notes by category'
      );
    }
  }

  /**
   * 根据标签获取笔记
   * @param tagId 标签 ID
   * @returns 包含该标签的笔记数组
   */
  async getNotesByTag(tagId: string): Promise<Note[]> {
    try {
      return await this.api.notes.getByTag(tagId);
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to get notes by tag'
      );
    }
  }

  // ==================== 分类相关 ====================

  /**
   * 创建分类
   * @param name 分类名称
   * @returns 创建的分类
   */
  async createCategory(name: string): Promise<Category> {
    try {
      return await this.api.categories.create(name);
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to create category'
      );
    }
  }

  /**
   * 更新分类
   * @param id 分类 ID
   * @param name 新的分类名称
   * @returns 更新后的分类
   */
  async updateCategory(id: string, name: string): Promise<Category> {
    try {
      return await this.api.categories.update(id, name);
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to update category'
      );
    }
  }

  /**
   * 删除分类
   * @param id 分类 ID
   */
  async deleteCategory(id: string): Promise<void> {
    try {
      await this.api.categories.delete(id);
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to delete category'
      );
    }
  }

  /**
   * 获取所有分类
   * @returns 分类数组
   */
  async getAllCategories(): Promise<Category[]> {
    try {
      return await this.api.categories.getAll();
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to get categories'
      );
    }
  }

  // ==================== 标签相关 ====================

  /**
   * 创建标签
   * @param name 标签名称
   * @returns 创建的标签
   */
  async createTag(name: string): Promise<Tag> {
    try {
      return await this.api.tags.create(name);
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to create tag'
      );
    }
  }

  /**
   * 删除标签
   * @param id 标签 ID
   */
  async deleteTag(id: string): Promise<void> {
    try {
      await this.api.tags.delete(id);
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to delete tag'
      );
    }
  }

  /**
   * 获取所有标签
   * @returns 标签数组
   */
  async getAllTags(): Promise<Tag[]> {
    try {
      return await this.api.tags.getAll();
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to get tags'
      );
    }
  }

  /**
   * 根据笔记 ID 获取标签
   * @param noteId 笔记 ID
   * @returns 标签数组
   */
  async getTagsByNoteId(noteId: string): Promise<Tag[]> {
    try {
      return await this.api.tags.getByNoteId(noteId);
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to get tags for note'
      );
    }
  }

  /**
   * 为笔记添加标签
   * @param noteId 笔记 ID
   * @param tagId 标签 ID
   */
  async addTagToNote(noteId: string, tagId: string): Promise<void> {
    try {
      await this.api.tags.addToNote(noteId, tagId);
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to add tag to note'
      );
    }
  }

  /**
   * 从笔记中移除标签
   * @param noteId 笔记 ID
   * @param tagId 标签 ID
   */
  async removeTagFromNote(noteId: string, tagId: string): Promise<void> {
    try {
      await this.api.tags.removeFromNote(noteId, tagId);
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to remove tag from note'
      );
    }
  }

  // ==================== 自动分类相关 ====================

  /**
   * 分析笔记内容并获取推荐
   * @param title 笔记标题
   * @param content 笔记内容
   * @returns 分类结果
   */
  async analyzeNote(title: string, content: string): Promise<ClassificationResult> {
    try {
      return await this.api.autoClassify.analyze(title, content);
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to analyze note'
      );
    }
  }

  /**
   * 添加关键词规则
   * @param keyword 关键词
   * @param categoryId 分类 ID
   * @param tagIds 标签 ID 数组
   */
  async addKeywordRule(
    keyword: string,
    categoryId: string,
    tagIds: string[]
  ): Promise<void> {
    try {
      await this.api.autoClassify.addKeywordRule(keyword, categoryId, tagIds);
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : 'Failed to add keyword rule'
      );
    }
  }
}

// 导出单例实例
export const ipcClient = new IPCClient();
