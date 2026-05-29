import Database from 'better-sqlite3';
import { join, dirname } from 'path';
import { mkdirSync, existsSync } from 'fs';
import { app } from 'electron';
import { randomUUID } from 'crypto';
import { EncryptedData, EncryptionEngine } from './encryption-engine';

/**
 * 笔记接口
 */
export interface Note {
  id: string;
  title: string;
  content: string;
  categoryId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 标签接口
 */
export interface Tag {
  id: string;
  name: string;
  createdAt: Date;
}

/**
 * 分类接口
 */
export interface Category {
  id: string;
  name: string;
  createdAt: Date;
}

/**
 * 用户配置接口
 */
export interface UserConfig {
  passwordHash: string;
  salt: string;
  failedAttempts: number;
  lockUntil: Date | null;
  kdfAlgorithm: 'pbkdf2-sha256';
  kdfIterations: number;
  kdfVersion: number;
}

export interface KeywordRuleRecord {
  id: string;
  keyword: string;
  categoryId: string | null;
  tagIds: string[];
  createdAt: Date;
}

/**
 * 数据库服务类
 * 负责所有数据库操作
 */
export class DatabaseService {
  private db: Database.Database;

  constructor(dbPath?: string) {
    // 默认数据库放在 Electron 用户数据目录中，避免生产环境安装目录无写权限或升级覆盖数据。
    const defaultPath = join(app.getPath('userData'), 'notebook.db');
    const path = dbPath || defaultPath;
    
    // 确保目录存在
    const dir = dirname(path);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    
    this.db = new Database(path);
    this.db.pragma('foreign_keys = ON');
    this.initialize();
  }

  /**
   * 初始化数据库，创建所有必要的表并执行轻量迁移
   */
  initialize(): void {
    // 用户配置表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS user_config (
        id INTEGER PRIMARY KEY DEFAULT 1,
        password_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        failed_attempts INTEGER DEFAULT 0,
        lock_until TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
        kdf_algorithm TEXT NOT NULL DEFAULT 'pbkdf2-sha256',
        kdf_iterations INTEGER NOT NULL DEFAULT ${EncryptionEngine.DEFAULT_KDF_OPTIONS.iterations},
        kdf_version INTEGER NOT NULL DEFAULT ${EncryptionEngine.DEFAULT_KDF_OPTIONS.version}
      )
    `);

    this.migrateUserConfigSchema();

    // 分类表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 笔记表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS notes (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        iv TEXT NOT NULL,
        auth_tag TEXT NOT NULL,
        category_id TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
      )
    `);

    // 标签表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS tags (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 笔记-标签关联表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS note_tags (
        note_id TEXT NOT NULL,
        tag_id TEXT NOT NULL,
        PRIMARY KEY (note_id, tag_id),
        FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE,
        FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
      )
    `);

    // 关键词规则表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS keyword_rules (
        id TEXT PRIMARY KEY,
        keyword TEXT NOT NULL,
        category_id TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
      )
    `);

    // 关键词-标签关联表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS keyword_tags (
        keyword_rule_id TEXT NOT NULL,
        tag_id TEXT NOT NULL,
        PRIMARY KEY (keyword_rule_id, tag_id),
        FOREIGN KEY (keyword_rule_id) REFERENCES keyword_rules(id) ON DELETE CASCADE,
        FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
      )
    `);

    // 创建索引
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_notes_category ON notes(category_id);
      CREATE INDEX IF NOT EXISTS idx_notes_updated ON notes(updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_note_tags_note ON note_tags(note_id);
      CREATE INDEX IF NOT EXISTS idx_note_tags_tag ON note_tags(tag_id);
      CREATE INDEX IF NOT EXISTS idx_keyword_rules_keyword ON keyword_rules(keyword);
    `);
  }

  private migrateUserConfigSchema(): void {
    const columns = this.db.prepare('PRAGMA table_info(user_config)').all() as Array<{ name: string }>;
    const columnNames = new Set(columns.map(column => column.name));

    if (!columnNames.has('kdf_algorithm')) {
      this.db.exec("ALTER TABLE user_config ADD COLUMN kdf_algorithm TEXT NOT NULL DEFAULT 'pbkdf2-sha256'");
    }

    if (!columnNames.has('kdf_iterations')) {
      this.db.exec(`ALTER TABLE user_config ADD COLUMN kdf_iterations INTEGER NOT NULL DEFAULT ${EncryptionEngine.DEFAULT_KDF_OPTIONS.iterations}`);
      // 旧版本固定使用 100000 次 PBKDF2；迁移已有配置时保留旧参数，避免用户无法登录。
      this.db.prepare('UPDATE user_config SET kdf_iterations = ? WHERE kdf_iterations = ?').run(100000, EncryptionEngine.DEFAULT_KDF_OPTIONS.iterations);
    }

    if (!columnNames.has('kdf_version')) {
      this.db.exec(`ALTER TABLE user_config ADD COLUMN kdf_version INTEGER NOT NULL DEFAULT ${EncryptionEngine.DEFAULT_KDF_OPTIONS.version}`);
      this.db.prepare('UPDATE user_config SET kdf_version = 1 WHERE kdf_version = ?').run(EncryptionEngine.DEFAULT_KDF_OPTIONS.version);
    }
  }

  /**
   * 获取用户配置
   * @returns 用户配置对象，如果不存在则返回 null
   */
  getUserConfig(): UserConfig | null {
    const row = this.db.prepare('SELECT * FROM user_config WHERE id = 1').get() as any;
    
    if (!row) {
      return null;
    }

    return {
      passwordHash: row.password_hash,
      salt: row.salt,
      failedAttempts: row.failed_attempts,
      lockUntil: row.lock_until ? new Date(row.lock_until) : null,
      kdfAlgorithm: row.kdf_algorithm || EncryptionEngine.DEFAULT_KDF_OPTIONS.algorithm,
      kdfIterations: row.kdf_iterations || EncryptionEngine.DEFAULT_KDF_OPTIONS.iterations,
      kdfVersion: row.kdf_version || EncryptionEngine.DEFAULT_KDF_OPTIONS.version
    };
  }

  /**
   * 保存用户配置。注意：不会保存派生加密密钥，避免数据库泄露后直接暴露解密材料。
   * @param config 用户配置对象
   */
  saveUserConfig(config: UserConfig): void {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO user_config (
        id,
        password_hash,
        salt,
        failed_attempts,
        lock_until,
        updated_at,
        kdf_algorithm,
        kdf_iterations,
        kdf_version
      )
      VALUES (1, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?, ?, ?)
    `);

    stmt.run(
      config.passwordHash,
      config.salt,
      config.failedAttempts,
      config.lockUntil ? config.lockUntil.toISOString() : null,
      config.kdfAlgorithm,
      config.kdfIterations,
      config.kdfVersion
    );
  }

  /**
   * 更新失败尝试次数
   * @param attempts 失败尝试次数
   * @param lockUntil 锁定截止时间
   */
  updateFailedAttempts(attempts: number, lockUntil: Date | null): void {
    const stmt = this.db.prepare(`
      UPDATE user_config 
      SET failed_attempts = ?, lock_until = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = 1
    `);

    stmt.run(attempts, lockUntil ? lockUntil.toISOString() : null);
  }

  /**
   * 创建笔记
   * @param note 笔记数据（不包含 id, createdAt, updatedAt）
   * @param encryptedData 加密后的笔记内容数据
   * @returns 创建的笔记对象
   */
  createNote(
    note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>,
    encryptedData: EncryptedData
  ): Note {
    const id = this.generateId();
    const now = new Date().toISOString();
    const title = this.normalizeRequiredText(note.title, 'Note title', 200);

    const stmt = this.db.prepare(`
      INSERT INTO notes (id, title, content, iv, auth_tag, category_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      title,
      encryptedData.ciphertext,
      encryptedData.iv,
      encryptedData.authTag,
      note.categoryId,
      now,
      now
    );

    return {
      id,
      title,
      content: note.content,
      categoryId: note.categoryId,
      createdAt: new Date(now),
      updatedAt: new Date(now)
    };
  }

  /**
   * 更新笔记
   * @param id 笔记 ID
   * @param updates 要更新的字段
   * @param encryptedData 如果更新内容，需要提供加密数据
   * @returns 更新后的笔记对象
   */
  updateNote(
    id: string,
    updates: Partial<Omit<Note, 'id' | 'createdAt' | 'updatedAt'>>,
    encryptedData?: EncryptedData
  ): Note {
    const now = new Date().toISOString();
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.title !== undefined) {
      fields.push('title = ?');
      values.push(this.normalizeRequiredText(updates.title, 'Note title', 200));
    }

    if (encryptedData) {
      fields.push('content = ?', 'iv = ?', 'auth_tag = ?');
      values.push(encryptedData.ciphertext, encryptedData.iv, encryptedData.authTag);
    }

    if (updates.categoryId !== undefined) {
      fields.push('category_id = ?');
      values.push(updates.categoryId);
    }

    fields.push('updated_at = ?');
    values.push(now);

    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE notes SET ${fields.join(', ')} WHERE id = ?
    `);

    stmt.run(...values);

    const note = this.getNoteById(id);
    if (!note) {
      throw new Error(`Note with id ${id} not found after update`);
    }

    return note;
  }

  /**
   * 删除笔记
   * @param id 笔记 ID
   */
  deleteNote(id: string): void {
    const stmt = this.db.prepare('DELETE FROM notes WHERE id = ?');
    stmt.run(id);
  }

  /**
   * 根据 ID 获取笔记
   * @param id 笔记 ID
   * @returns 笔记对象，如果不存在则返回 null
   */
  getNoteById(id: string): Note | null {
    const row = this.db.prepare('SELECT * FROM notes WHERE id = ?').get(id) as any;
    
    if (!row) {
      return null;
    }

    return this.mapRowToNote(row);
  }

  /**
   * 获取所有笔记
   * @returns 笔记数组
   */
  getAllNotes(): Note[] {
    const rows = this.db.prepare('SELECT * FROM notes ORDER BY updated_at DESC').all() as any[];
    return rows.map(row => this.mapRowToNote(row));
  }

  /**
   * 搜索笔记
   * 在笔记标题中搜索关键词
   * @param query 搜索关键词
   * @returns 匹配的笔记数组，按修改时间降序排列
   */
  searchNotes(query: string): Note[] {
    const normalizedQuery = query.trim();
    const rows = this.db.prepare(`
      SELECT * FROM notes 
      WHERE title LIKE ? 
      ORDER BY updated_at DESC
    `).all(`%${normalizedQuery}%`) as any[];
    
    return rows.map(row => this.mapRowToNote(row));
  }

  /**
   * 根据分类获取笔记
   * @param categoryId 分类 ID
   * @returns 该分类下的所有笔记，按修改时间降序排列
   */
  getNotesByCategory(categoryId: string): Note[] {
    const rows = this.db.prepare(`
      SELECT * FROM notes 
      WHERE category_id = ? 
      ORDER BY updated_at DESC
    `).all(categoryId) as any[];
    
    return rows.map(row => this.mapRowToNote(row));
  }

  /**
   * 根据标签获取笔记
   * @param tagId 标签 ID
   * @returns 包含该标签的所有笔记，按修改时间降序排列
   */
  getNotesByTag(tagId: string): Note[] {
    const rows = this.db.prepare(`
      SELECT n.* FROM notes n
      INNER JOIN note_tags nt ON n.id = nt.note_id
      WHERE nt.tag_id = ?
      ORDER BY n.updated_at DESC
    `).all(tagId) as any[];
    
    return rows.map(row => this.mapRowToNote(row));
  }

  /**
   * 获取单篇笔记的加密数据
   */
  getNoteEncryptedDataById(id: string): { id: string; encryptedData: EncryptedData } | null {
    const row = this.db.prepare('SELECT id, content, iv, auth_tag FROM notes WHERE id = ?').get(id) as any;

    if (!row) {
      return null;
    }

    return this.mapRowToEncryptedData(row);
  }

  /**
   * 生成唯一 ID
   * @returns UUID 字符串
   */
  private generateId(): string {
    return randomUUID();
  }

  /**
   * 将数据库行映射为 Note 对象
   * @param row 数据库行
   * @returns Note 对象
   */
  private mapRowToNote(row: any): Note {
    return {
      id: row.id,
      title: row.title,
      content: row.content, // 这里存储的是加密的内容
      categoryId: row.category_id,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at)
    };
  }

  private mapRowToEncryptedData(row: any): { id: string; encryptedData: EncryptedData } {
    return {
      id: row.id,
      encryptedData: {
        ciphertext: row.content,
        iv: row.iv,
        authTag: row.auth_tag
      }
    };
  }

  private normalizeRequiredText(value: string, fieldName: string, maxLength: number): string {
    const normalized = value.trim();

    if (!normalized) {
      throw new Error(`${fieldName} cannot be empty`);
    }

    if (normalized.length > maxLength) {
      throw new Error(`${fieldName} cannot exceed ${maxLength} characters`);
    }

    return normalized;
  }

  /**
   * 创建分类
   * @param name 分类名称
   * @returns 创建的分类对象
   */
  createCategory(name: string): Category {
    const id = this.generateId();
    const now = new Date().toISOString();
    const normalizedName = this.normalizeRequiredText(name, 'Category name', 50);

    const stmt = this.db.prepare(`
      INSERT INTO categories (id, name, created_at)
      VALUES (?, ?, ?)
    `);

    stmt.run(id, normalizedName, now);

    return {
      id,
      name: normalizedName,
      createdAt: new Date(now)
    };
  }

  /**
   * 更新分类
   * @param id 分类 ID
   * @param name 新的分类名称
   * @returns 更新后的分类对象
   */
  updateCategory(id: string, name: string): Category {
    const normalizedName = this.normalizeRequiredText(name, 'Category name', 50);
    const stmt = this.db.prepare(`
      UPDATE categories SET name = ? WHERE id = ?
    `);

    stmt.run(normalizedName, id);

    const row = this.db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as any;
    
    if (!row) {
      throw new Error(`Category with id ${id} not found after update`);
    }

    return {
      id: row.id,
      name: row.name,
      createdAt: new Date(row.created_at)
    };
  }

  /**
   * 删除分类
   * 删除分类时，将该分类下的所有笔记移至"未分类"（category_id 设为 null）
   * @param id 分类 ID
   */
  deleteCategory(id: string): void {
    // 首先将该分类下的所有笔记移至"未分类"
    const updateStmt = this.db.prepare(`
      UPDATE notes SET category_id = NULL WHERE category_id = ?
    `);
    updateStmt.run(id);

    // 然后删除分类
    const deleteStmt = this.db.prepare('DELETE FROM categories WHERE id = ?');
    deleteStmt.run(id);
  }

  /**
   * 获取所有分类
   * @returns 分类数组
   */
  getAllCategories(): Category[] {
    const rows = this.db.prepare('SELECT * FROM categories ORDER BY created_at ASC').all() as any[];
    return rows.map(row => ({
      id: row.id,
      name: row.name,
      createdAt: new Date(row.created_at)
    }));
  }

  /**
   * 创建标签
   * @param name 标签名称
   * @returns 创建的标签对象
   */
  createTag(name: string): Tag {
    const id = this.generateId();
    const now = new Date().toISOString();
    const normalizedName = this.normalizeRequiredText(name, 'Tag name', 50);

    const stmt = this.db.prepare(`
      INSERT INTO tags (id, name, created_at)
      VALUES (?, ?, ?)
    `);

    stmt.run(id, normalizedName, now);

    return {
      id,
      name: normalizedName,
      createdAt: new Date(now)
    };
  }

  /**
   * 删除标签
   * @param id 标签 ID
   */
  deleteTag(id: string): void {
    const stmt = this.db.prepare('DELETE FROM tags WHERE id = ?');
    stmt.run(id);
  }

  /**
   * 获取所有标签
   * @returns 标签数组
   */
  getAllTags(): Tag[] {
    const rows = this.db.prepare('SELECT * FROM tags ORDER BY created_at ASC').all() as any[];
    return rows.map(row => ({
      id: row.id,
      name: row.name,
      createdAt: new Date(row.created_at)
    }));
  }

  /**
   * 根据笔记 ID 获取标签
   * @param noteId 笔记 ID
   * @returns 标签数组
   */
  getTagsByNoteId(noteId: string): Tag[] {
    const rows = this.db.prepare(`
      SELECT t.* FROM tags t
      INNER JOIN note_tags nt ON t.id = nt.tag_id
      WHERE nt.note_id = ?
      ORDER BY t.created_at ASC
    `).all(noteId) as any[];

    return rows.map(row => ({
      id: row.id,
      name: row.name,
      createdAt: new Date(row.created_at)
    }));
  }

  /**
   * 为笔记添加标签
   * @param noteId 笔记 ID
   * @param tagId 标签 ID
   */
  addTagToNote(noteId: string, tagId: string): void {
    const stmt = this.db.prepare(`
      INSERT OR IGNORE INTO note_tags (note_id, tag_id)
      VALUES (?, ?)
    `);

    stmt.run(noteId, tagId);
  }

  /**
   * 从笔记中移除标签
   * @param noteId 笔记 ID
   * @param tagId 标签 ID
   */
  removeTagFromNote(noteId: string, tagId: string): void {
    const stmt = this.db.prepare(`
      DELETE FROM note_tags WHERE note_id = ? AND tag_id = ?
    `);

    stmt.run(noteId, tagId);
  }

  /**
   * 创建关键词规则
   */
  createKeywordRule(keyword: string, categoryId: string | null, tagIds: string[]): KeywordRuleRecord {
    const id = this.generateId();
    const now = new Date().toISOString();
    const normalizedKeyword = this.normalizeRequiredText(keyword, 'Keyword', 100);

    const transaction = this.db.transaction(() => {
      this.db.prepare(`
        INSERT INTO keyword_rules (id, keyword, category_id, created_at)
        VALUES (?, ?, ?, ?)
      `).run(id, normalizedKeyword, categoryId, now);

      if (tagIds.length > 0) {
        const tagStmt = this.db.prepare(`
          INSERT INTO keyword_tags (keyword_rule_id, tag_id)
          VALUES (?, ?)
        `);

        for (const tagId of [...new Set(tagIds)]) {
          tagStmt.run(id, tagId);
        }
      }
    });

    transaction();

    return {
      id,
      keyword: normalizedKeyword,
      categoryId,
      tagIds: [...new Set(tagIds)],
      createdAt: new Date(now)
    };
  }

  /**
   * 获取所有关键词规则
   */
  getKeywordRules(): KeywordRuleRecord[] {
    const rows = this.db.prepare(`
      SELECT * FROM keyword_rules ORDER BY created_at ASC
    `).all() as any[];

    const tagStmt = this.db.prepare(`
      SELECT tag_id FROM keyword_tags WHERE keyword_rule_id = ?
    `);

    return rows.map(row => {
      const tagRows = tagStmt.all(row.id) as any[];

      return {
        id: row.id,
        keyword: row.keyword,
        categoryId: row.category_id,
        tagIds: tagRows.map(tr => tr.tag_id),
        createdAt: new Date(row.created_at)
      };
    });
  }

  /**
   * 获取所有笔记的加密数据（用于密码修改）
   * @returns 包含笔记 ID 和加密数据的数组
   */
  getAllNotesEncryptedData(): Array<{ id: string; encryptedData: EncryptedData }> {
    const rows = this.db.prepare('SELECT id, content, iv, auth_tag FROM notes').all() as any[];
    return rows.map(row => this.mapRowToEncryptedData(row));
  }

  /**
   * 修改密码并重新加密所有笔记
   * 使用事务确保原子性，失败时自动回滚
   * @param oldPasswordHash 旧密码哈希
   * @param newPasswordHash 新密码哈希
   * @param newSalt 新盐值
   * @param newKdfIterations 新 PBKDF2 迭代次数
   * @param newKdfVersion 新 KDF 版本
   * @param reEncryptedNotes 重新加密的笔记数据
   * @throws 如果旧密码验证失败或重新加密过程出错
   */
  changePassword(
    oldPasswordHash: string,
    newPasswordHash: string,
    newSalt: string,
    newKdfIterations: number,
    newKdfVersion: number,
    reEncryptedNotes: Array<{ id: string; encryptedData: EncryptedData }>
  ): void {
    // 验证旧密码
    const config = this.getUserConfig();
    if (!config || config.passwordHash !== oldPasswordHash) {
      throw new Error('Old password verification failed');
    }

    // 开始事务
    const transaction = this.db.transaction(() => {
      try {
        // 更新所有笔记的加密数据
        const updateNoteStmt = this.db.prepare(`
          UPDATE notes 
          SET content = ?, iv = ?, auth_tag = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `);

        for (const note of reEncryptedNotes) {
          updateNoteStmt.run(
            note.encryptedData.ciphertext,
            note.encryptedData.iv,
            note.encryptedData.authTag,
            note.id
          );
        }

        // 更新用户配置
        const updateConfigStmt = this.db.prepare(`
          UPDATE user_config 
          SET password_hash = ?,
              salt = ?,
              kdf_algorithm = 'pbkdf2-sha256',
              kdf_iterations = ?,
              kdf_version = ?,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = 1
        `);

        updateConfigStmt.run(newPasswordHash, newSalt, newKdfIterations, newKdfVersion);
      } catch (error) {
        // 事务会自动回滚
        throw new Error(`Password change failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    });

    // 执行事务
    transaction();
  }

  /**
   * 关闭数据库连接
   */
  close(): void {
    this.db.close();
  }
}
