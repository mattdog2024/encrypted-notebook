import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import { DatabaseService } from './database-service';
import { EncryptionEngine } from './encryption-engine';
import { PasswordService } from './password-service';
import { AutoClassifier } from './auto-classifier';

let mainWindow: BrowserWindow | null = null;

// 初始化服务
const encryptionEngine = new EncryptionEngine();
let databaseService: DatabaseService;
let passwordService: PasswordService;
let autoClassifier: AutoClassifier;

// 当前会话的加密密钥（用户登录后设置）
let currentEncryptionKey: Buffer | null = null;

// 单实例锁定
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  // 如果获取锁失败，说明已经有一个实例在运行，退出当前实例
  app.quit();
} else {
  // 当第二个实例尝试启动时，聚焦到第一个实例的窗口
  app.on('second-instance', (event, commandLine, workingDirectory) => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.focus();
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    titleBarStyle: 'default',
    show: false,
  });

  // 开发环境加载 Vite 开发服务器
  const isDev = !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    // 生产环境加载构建后的文件
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  // 初始化数据库和服务
  databaseService = new DatabaseService();
  passwordService = new PasswordService(encryptionEngine, databaseService);
  autoClassifier = new AutoClassifier(databaseService);

  // 注册 IPC 处理器
  registerAuthHandlers();
  registerNoteHandlers();
  registerCategoryHandlers();
  registerTagHandlers();
  registerAutoClassifyHandlers();

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// ==================== 认证相关 IPC 处理器 ====================

/**
 * 注册认证相关的 IPC 处理器
 */
function registerAuthHandlers() {
  // 创建密码
  ipcMain.handle('auth:create-password', async (event, password: string) => {
    try {
      // 验证密码强度
      if (password.length < 8) {
        return { success: false, error: 'Password must be at least 8 characters long' };
      }

      // 检查是否已经设置过密码
      const existingConfig = databaseService.getUserConfig();
      if (existingConfig) {
        return { success: false, error: 'Password already exists' };
      }

      // 生成盐值和密码哈希
      const salt = encryptionEngine.generateSalt();
      const passwordHash = encryptionEngine.hashPassword(password, salt);

      // 派生加密密钥
      const encryptionKey = encryptionEngine.deriveKey(password, salt);

      // 保存用户配置
      databaseService.saveUserConfig({
        passwordHash,
        salt,
        encryptionKey: encryptionKey.toString('base64'),
        failedAttempts: 0,
        lockUntil: null
      });

      // 设置当前会话的加密密钥
      currentEncryptionKey = encryptionKey;

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  });

  // 验证密码
  ipcMain.handle('auth:verify-password', async (event, password: string) => {
    try {
      const config = databaseService.getUserConfig();
      if (!config) {
        return { success: false, error: 'No password configured' };
      }

      // 检查是否被锁定
      if (config.lockUntil && new Date() < config.lockUntil) {
        const remainingSeconds = Math.ceil((config.lockUntil.getTime() - Date.now()) / 1000);
        return {
          success: false,
          error: `Account locked. Please try again in ${remainingSeconds} seconds`
        };
      }

      // 验证密码
      const isValid = encryptionEngine.verifyPassword(password, config.passwordHash, config.salt);

      if (isValid) {
        // 重置失败次数
        databaseService.updateFailedAttempts(0, null);

        // 设置当前会话的加密密钥
        currentEncryptionKey = encryptionEngine.deriveKey(password, config.salt);

        return { success: true };
      } else {
        // 增加失败次数
        const newFailedAttempts = config.failedAttempts + 1;
        let lockUntil: Date | null = null;

        // 如果失败3次，锁定30秒
        if (newFailedAttempts >= 3) {
          lockUntil = new Date(Date.now() + 30000); // 30秒
        }

        databaseService.updateFailedAttempts(newFailedAttempts, lockUntil);

        return {
          success: false,
          error: lockUntil
            ? 'Too many failed attempts. Account locked for 30 seconds'
            : `Incorrect password. ${3 - newFailedAttempts} attempts remaining`
        };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  });

  // 修改密码
  ipcMain.handle('auth:change-password', async (event, oldPassword: string, newPassword: string) => {
    try {
      // 验证新密码强度
      if (newPassword.length < 8) {
        return { success: false, error: 'New password must be at least 8 characters long' };
      }

      // 使用密码服务修改密码
      passwordService.changePassword(oldPassword, newPassword);

      // 更新当前会话的加密密钥
      const config = databaseService.getUserConfig();
      if (config) {
        currentEncryptionKey = encryptionEngine.deriveKey(newPassword, config.salt);
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  });

  // 获取登录状态
  ipcMain.handle('auth:get-login-status', async () => {
    try {
      const config = databaseService.getUserConfig();

      return {
        isLoggedIn: currentEncryptionKey !== null,
        needsSetup: config === null
      };
    } catch (error) {
      return {
        isLoggedIn: false,
        needsSetup: true
      };
    }
  });
}

// ==================== 笔记相关 IPC 处理器 ====================

/**
 * 注册笔记相关的 IPC 处理器
 */
function registerNoteHandlers() {
  // 创建笔记
  ipcMain.handle('notes:create', async (event, noteData: any) => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      // 验证标题不为空
      if (!noteData.title || noteData.title.trim().length === 0) {
        throw new Error('Note title cannot be empty');
      }

      // 加密笔记内容
      const encryptedData = encryptionEngine.encrypt(noteData.content || '', currentEncryptionKey);

      // 创建笔记
      const note = databaseService.createNote(
        {
          title: noteData.title,
          content: noteData.content || '',
          categoryId: noteData.categoryId || null
        },
        encryptedData
      );

      return note;
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to create note');
    }
  });

  // 更新笔记
  ipcMain.handle('notes:update', async (event, id: string, updates: any) => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      // 验证标题不为空（如果更新了标题）
      if (updates.title !== undefined && updates.title.trim().length === 0) {
        throw new Error('Note title cannot be empty');
      }

      // 如果更新了内容，需要重新加密
      let encryptedData;
      if (updates.content !== undefined) {
        encryptedData = encryptionEngine.encrypt(updates.content, currentEncryptionKey);
      }

      // 更新笔记
      const note = databaseService.updateNote(id, updates, encryptedData);

      // 解密内容返回给前端
      const dbNote = databaseService.getNoteById(id);
      if (dbNote) {
        const encData = databaseService.getAllNotesEncryptedData().find(n => n.id === id);
        if (encData) {
          note.content = encryptionEngine.decrypt(encData.encryptedData, currentEncryptionKey);
        }
      }

      return note;
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to update note');
    }
  });

  // 删除笔记
  ipcMain.handle('notes:delete', async (event, id: string) => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      databaseService.deleteNote(id);
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to delete note');
    }
  });

  // 根据 ID 获取笔记
  ipcMain.handle('notes:get-by-id', async (event, id: string) => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      const note = databaseService.getNoteById(id);
      if (!note) {
        return null;
      }

      // 解密内容
      const encData = databaseService.getAllNotesEncryptedData().find(n => n.id === id);
      if (encData) {
        note.content = encryptionEngine.decrypt(encData.encryptedData, currentEncryptionKey);
      }

      return note;
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to get note');
    }
  });

  // 获取所有笔记
  ipcMain.handle('notes:get-all', async () => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      const notes = databaseService.getAllNotes();
      const encryptedNotes = databaseService.getAllNotesEncryptedData();

      // 解密所有笔记内容
      return notes.map(note => {
        const encData = encryptedNotes.find(n => n.id === note.id);
        if (encData) {
          note.content = encryptionEngine.decrypt(encData.encryptedData, currentEncryptionKey!);
        }
        return note;
      });
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to get notes');
    }
  });

  // 搜索笔记
  ipcMain.handle('notes:search', async (event, query: string) => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      const notes = databaseService.searchNotes(query);
      const encryptedNotes = databaseService.getAllNotesEncryptedData();

      // 解密所有笔记内容
      return notes.map(note => {
        const encData = encryptedNotes.find(n => n.id === note.id);
        if (encData) {
          note.content = encryptionEngine.decrypt(encData.encryptedData, currentEncryptionKey!);
        }
        return note;
      });
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to search notes');
    }
  });

  // 根据分类获取笔记
  ipcMain.handle('notes:get-by-category', async (event, categoryId: string) => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      const notes = databaseService.getNotesByCategory(categoryId);
      const encryptedNotes = databaseService.getAllNotesEncryptedData();

      // 解密所有笔记内容
      return notes.map(note => {
        const encData = encryptedNotes.find(n => n.id === note.id);
        if (encData) {
          note.content = encryptionEngine.decrypt(encData.encryptedData, currentEncryptionKey!);
        }
        return note;
      });
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to get notes by category');
    }
  });

  // 根据标签获取笔记
  ipcMain.handle('notes:get-by-tag', async (event, tagId: string) => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      const notes = databaseService.getNotesByTag(tagId);
      const encryptedNotes = databaseService.getAllNotesEncryptedData();

      // 解密所有笔记内容
      return notes.map(note => {
        const encData = encryptedNotes.find(n => n.id === note.id);
        if (encData) {
          note.content = encryptionEngine.decrypt(encData.encryptedData, currentEncryptionKey!);
        }
        return note;
      });
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to get notes by tag');
    }
  });
}

// ==================== 分类相关 IPC 处理器 ====================

/**
 * 注册分类相关的 IPC 处理器
 */
function registerCategoryHandlers() {
  // 创建分类
  ipcMain.handle('categories:create', async (event, name: string) => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      return databaseService.createCategory(name);
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to create category');
    }
  });

  // 更新分类
  ipcMain.handle('categories:update', async (event, id: string, name: string) => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      return databaseService.updateCategory(id, name);
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to update category');
    }
  });

  // 删除分类
  ipcMain.handle('categories:delete', async (event, id: string) => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      databaseService.deleteCategory(id);
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to delete category');
    }
  });

  // 获取所有分类
  ipcMain.handle('categories:get-all', async () => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      return databaseService.getAllCategories();
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to get categories');
    }
  });
}

// ==================== 标签相关 IPC 处理器 ====================

/**
 * 注册标签相关的 IPC 处理器
 */
function registerTagHandlers() {
  // 创建标签
  ipcMain.handle('tags:create', async (event, name: string) => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      return databaseService.createTag(name);
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to create tag');
    }
  });

  // 删除标签
  ipcMain.handle('tags:delete', async (event, id: string) => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      databaseService.deleteTag(id);
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to delete tag');
    }
  });

  // 获取所有标签
  ipcMain.handle('tags:get-all', async () => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      return databaseService.getAllTags();
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to get tags');
    }
  });

  // 根据笔记 ID 获取标签
  ipcMain.handle('tags:get-by-note-id', async (event, noteId: string) => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      return databaseService.getTagsByNoteId(noteId);
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to get tags for note');
    }
  });

  // 为笔记添加标签
  ipcMain.handle('tags:add-to-note', async (event, noteId: string, tagId: string) => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      databaseService.addTagToNote(noteId, tagId);
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to add tag to note');
    }
  });

  // 从笔记中移除标签
  ipcMain.handle('tags:remove-from-note', async (event, noteId: string, tagId: string) => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      databaseService.removeTagFromNote(noteId, tagId);
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to remove tag from note');
    }
  });
}

// ==================== 自动分类相关 IPC 处理器 ====================

/**
 * 注册自动分类相关的 IPC 处理器
 */
function registerAutoClassifyHandlers() {
  // 分析笔记内容
  ipcMain.handle('auto-classify:analyze', async (event, title: string, content: string) => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      return autoClassifier.analyze(title, content);
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to analyze note');
    }
  });

  // 添加关键词规则
  ipcMain.handle('auto-classify:add-keyword-rule', async (event, keyword: string, categoryId: string, tagIds: string[]) => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      autoClassifier.addKeywordRule(keyword, categoryId, tagIds);
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to add keyword rule');
    }
  });

  // 初始化测试数据
  ipcMain.handle('auto-classify:init-test-data', async () => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      // 1. 创建分类
      const workCategory = databaseService.createCategory('工作');
      const studyCategory = databaseService.createCategory('学习');
      const lifeCategory = databaseService.createCategory('生活');
      const ideaCategory = databaseService.createCategory('想法');

      // 2. 创建标签
      const importantTag = databaseService.createTag('重要');
      const urgentTag = databaseService.createTag('紧急');
      const todoTag = databaseService.createTag('待办');
      const ideaTag = databaseService.createTag('灵感');
      const meetingTag = databaseService.createTag('会议');
      const projectTag = databaseService.createTag('项目');
      const learningTag = databaseService.createTag('学习笔记');
      const shoppingTag = databaseService.createTag('购物清单');

      // 3. 添加关键词规则
      // 工作相关
      autoClassifier.addKeywordRule('会议', workCategory.id, [meetingTag.id, importantTag.id]);
      autoClassifier.addKeywordRule('项目', workCategory.id, [projectTag.id, importantTag.id]);
      autoClassifier.addKeywordRule('任务', workCategory.id, [todoTag.id]);
      autoClassifier.addKeywordRule('工作', workCategory.id, []);
      autoClassifier.addKeywordRule('报告', workCategory.id, [importantTag.id]);
      autoClassifier.addKeywordRule('deadline', workCategory.id, [urgentTag.id, todoTag.id]);
      autoClassifier.addKeywordRule('截止', workCategory.id, [urgentTag.id, todoTag.id]);

      // 学习相关
      autoClassifier.addKeywordRule('学习', studyCategory.id, [learningTag.id]);
      autoClassifier.addKeywordRule('课程', studyCategory.id, [learningTag.id]);
      autoClassifier.addKeywordRule('笔记', studyCategory.id, [learningTag.id]);
      autoClassifier.addKeywordRule('教程', studyCategory.id, [learningTag.id]);
      autoClassifier.addKeywordRule('复习', studyCategory.id, [learningTag.id, todoTag.id]);
      autoClassifier.addKeywordRule('考试', studyCategory.id, [importantTag.id, urgentTag.id]);

      // 生活相关
      autoClassifier.addKeywordRule('购物', lifeCategory.id, [shoppingTag.id, todoTag.id]);
      autoClassifier.addKeywordRule('买', lifeCategory.id, [shoppingTag.id]);
      autoClassifier.addKeywordRule('超市', lifeCategory.id, [shoppingTag.id]);
      autoClassifier.addKeywordRule('生活', lifeCategory.id, []);
      autoClassifier.addKeywordRule('健康', lifeCategory.id, [importantTag.id]);
      autoClassifier.addKeywordRule('运动', lifeCategory.id, []);

      // 想法相关
      autoClassifier.addKeywordRule('想法', ideaCategory.id, [ideaTag.id]);
      autoClassifier.addKeywordRule('灵感', ideaCategory.id, [ideaTag.id]);
      autoClassifier.addKeywordRule('创意', ideaCategory.id, [ideaTag.id]);
      autoClassifier.addKeywordRule('点子', ideaCategory.id, [ideaTag.id]);

      // 获取规则数量用于验证
      const rules = autoClassifier.getKeywordRules();

      return {
        success: true,
        message: `测试数据初始化成功！创建了 4 个分类、8 个标签、${rules.length} 条关键词规则`
      };
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to initialize test data');
    }
  });

  // 获取关键词规则（用于调试）
  ipcMain.handle('auto-classify:get-keyword-rules', async () => {
    try {
      if (!currentEncryptionKey) {
        throw new Error('Not authenticated');
      }

      return autoClassifier.getKeywordRules();
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to get keyword rules');
    }
  });
}

// IPC 处理器已实现
