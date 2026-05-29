import { DatabaseService } from '../database-service';
import { EncryptionEngine } from '../encryption-engine';
import { unlinkSync, existsSync } from 'fs';
import { join } from 'path';

describe('DatabaseService', () => {
  let dbService: DatabaseService;
  let encryptionEngine: EncryptionEngine;
  const testDbPath = join(__dirname, 'test-notebook.db');

  beforeEach(() => {
    // Clean up any existing test database
    if (existsSync(testDbPath)) {
      unlinkSync(testDbPath);
    }
    dbService = new DatabaseService(testDbPath);
    encryptionEngine = new EncryptionEngine();
  });

  afterEach(() => {
    dbService.close();
    if (existsSync(testDbPath)) {
      unlinkSync(testDbPath);
    }
  });

  describe('User Config Operations', () => {
    test('should save and retrieve user config', () => {
      const config = {
        passwordHash: 'test-hash',
        salt: 'test-salt',
        kdfAlgorithm: 'pbkdf2-sha256' as const,
      kdfIterations: EncryptionEngine.DEFAULT_KDF_OPTIONS.iterations,
      kdfVersion: EncryptionEngine.DEFAULT_KDF_OPTIONS.version,
        failedAttempts: 0,
        lockUntil: null
      };

      dbService.saveUserConfig(config);
      const retrieved = dbService.getUserConfig();

      expect(retrieved).not.toBeNull();
      expect(retrieved?.passwordHash).toBe(config.passwordHash);
      expect(retrieved?.salt).toBe(config.salt);
      expect(retrieved?.kdfAlgorithm).toBe(config.kdfAlgorithm);
      expect(retrieved?.kdfIterations).toBe(config.kdfIterations);
      expect(retrieved?.kdfVersion).toBe(config.kdfVersion);
      expect(retrieved?.failedAttempts).toBe(0);
      expect(retrieved?.lockUntil).toBeNull();
    });

    test('should update failed attempts', () => {
      const config = {
        passwordHash: 'test-hash',
        salt: 'test-salt',
        kdfAlgorithm: 'pbkdf2-sha256' as const,
      kdfIterations: EncryptionEngine.DEFAULT_KDF_OPTIONS.iterations,
      kdfVersion: EncryptionEngine.DEFAULT_KDF_OPTIONS.version,
        failedAttempts: 0,
        lockUntil: null
      };

      dbService.saveUserConfig(config);
      
      const lockDate = new Date();
      dbService.updateFailedAttempts(3, lockDate);

      const retrieved = dbService.getUserConfig();
      expect(retrieved?.failedAttempts).toBe(3);
      expect(retrieved?.lockUntil?.getTime()).toBe(lockDate.getTime());
    });
  });

  describe('Note CRUD Operations', () => {
    test('should create a note', () => {
      const password = 'test-password-123';
      const salt = encryptionEngine.generateSalt();
      const key = encryptionEngine.deriveKey(password, salt);
      
      const noteContent = 'This is my test note content';
      const encryptedData = encryptionEngine.encrypt(noteContent, key);

      const note = dbService.createNote(
        {
          title: 'Test Note',
          content: noteContent,
          categoryId: null
        },
        encryptedData
      );

      expect(note.id).toBeDefined();
      expect(note.title).toBe('Test Note');
      expect(note.content).toBe(noteContent);
      expect(note.categoryId).toBeNull();
      expect(note.createdAt).toBeInstanceOf(Date);
      expect(note.updatedAt).toBeInstanceOf(Date);
    });

    test('should retrieve a note by id', () => {
      const password = 'test-password-123';
      const salt = encryptionEngine.generateSalt();
      const key = encryptionEngine.deriveKey(password, salt);
      
      const noteContent = 'Test content';
      const encryptedData = encryptionEngine.encrypt(noteContent, key);

      const created = dbService.createNote(
        {
          title: 'Test Note',
          content: noteContent,
          categoryId: null
        },
        encryptedData
      );

      const retrieved = dbService.getNoteById(created.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id).toBe(created.id);
      expect(retrieved?.title).toBe('Test Note');
    });

    test('should update a note', () => {
      const password = 'test-password-123';
      const salt = encryptionEngine.generateSalt();
      const key = encryptionEngine.deriveKey(password, salt);
      
      const noteContent = 'Original content';
      const encryptedData = encryptionEngine.encrypt(noteContent, key);

      const created = dbService.createNote(
        {
          title: 'Original Title',
          content: noteContent,
          categoryId: null
        },
        encryptedData
      );

      const newContent = 'Updated content';
      const newEncryptedData = encryptionEngine.encrypt(newContent, key);

      const updated = dbService.updateNote(
        created.id,
        { title: 'Updated Title' },
        newEncryptedData
      );

      expect(updated.title).toBe('Updated Title');
      expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(created.updatedAt.getTime());
    });

    test('should delete a note', () => {
      const password = 'test-password-123';
      const salt = encryptionEngine.generateSalt();
      const key = encryptionEngine.deriveKey(password, salt);
      
      const noteContent = 'Test content';
      const encryptedData = encryptionEngine.encrypt(noteContent, key);

      const created = dbService.createNote(
        {
          title: 'Test Note',
          content: noteContent,
          categoryId: null
        },
        encryptedData
      );

      dbService.deleteNote(created.id);
      const retrieved = dbService.getNoteById(created.id);
      expect(retrieved).toBeNull();
    });

    test('should get all notes sorted by updated_at DESC', () => {
      const password = 'test-password-123';
      const salt = encryptionEngine.generateSalt();
      const key = encryptionEngine.deriveKey(password, salt);

      // Create multiple notes with slight delays
      const note1 = dbService.createNote(
        { title: 'Note 1', content: 'Content 1', categoryId: null },
        encryptionEngine.encrypt('Content 1', key)
      );

      // Small delay to ensure different timestamps
      const note2 = dbService.createNote(
        { title: 'Note 2', content: 'Content 2', categoryId: null },
        encryptionEngine.encrypt('Content 2', key)
      );

      const note3 = dbService.createNote(
        { title: 'Note 3', content: 'Content 3', categoryId: null },
        encryptionEngine.encrypt('Content 3', key)
      );

      const allNotes = dbService.getAllNotes();
      expect(allNotes.length).toBe(3);
      
      // Should be sorted by updated_at DESC (newest first)
      expect(allNotes[0].id).toBe(note3.id);
      expect(allNotes[1].id).toBe(note2.id);
      expect(allNotes[2].id).toBe(note1.id);
    });
  });

  describe('Search Functionality', () => {
    test('should search notes by title', () => {
      const password = 'test-password-123';
      const salt = encryptionEngine.generateSalt();
      const key = encryptionEngine.deriveKey(password, salt);

      dbService.createNote(
        { title: 'Meeting Notes', content: 'Content 1', categoryId: null },
        encryptionEngine.encrypt('Content 1', key)
      );

      dbService.createNote(
        { title: 'Shopping List', content: 'Content 2', categoryId: null },
        encryptionEngine.encrypt('Content 2', key)
      );

      dbService.createNote(
        { title: 'Meeting Agenda', content: 'Content 3', categoryId: null },
        encryptionEngine.encrypt('Content 3', key)
      );

      const results = dbService.searchNotes('Meeting');
      expect(results.length).toBe(2);
      expect(results.every(note => note.title.includes('Meeting'))).toBe(true);
    });

    test('should return empty array when no matches found', () => {
      const password = 'test-password-123';
      const salt = encryptionEngine.generateSalt();
      const key = encryptionEngine.deriveKey(password, salt);

      dbService.createNote(
        { title: 'Test Note', content: 'Content', categoryId: null },
        encryptionEngine.encrypt('Content', key)
      );

      const results = dbService.searchNotes('NonExistent');
      expect(results.length).toBe(0);
    });

    test('should return all notes when search query is empty', () => {
      const password = 'test-password-123';
      const salt = encryptionEngine.generateSalt();
      const key = encryptionEngine.deriveKey(password, salt);

      dbService.createNote(
        { title: 'Note 1', content: 'Content 1', categoryId: null },
        encryptionEngine.encrypt('Content 1', key)
      );

      dbService.createNote(
        { title: 'Note 2', content: 'Content 2', categoryId: null },
        encryptionEngine.encrypt('Content 2', key)
      );

      const results = dbService.searchNotes('');
      expect(results.length).toBe(2);
    });
  });

  describe('Category Operations', () => {
    test('should create a category', () => {
      const category = dbService.createCategory('Work');
      
      expect(category.id).toBeDefined();
      expect(category.name).toBe('Work');
      expect(category.createdAt).toBeInstanceOf(Date);
    });

    test('should get all categories', () => {
      dbService.createCategory('Work');
      dbService.createCategory('Personal');
      dbService.createCategory('Ideas');

      const categories = dbService.getAllCategories();
      expect(categories.length).toBe(3);
      expect(categories.map(c => c.name)).toEqual(['Work', 'Personal', 'Ideas']);
    });

    test('should update a category', () => {
      const category = dbService.createCategory('Work');
      const updated = dbService.updateCategory(category.id, 'Business');

      expect(updated.id).toBe(category.id);
      expect(updated.name).toBe('Business');
    });

    test('should delete a category and move notes to uncategorized', () => {
      const password = 'test-password-123';
      const salt = encryptionEngine.generateSalt();
      const key = encryptionEngine.deriveKey(password, salt);

      const category = dbService.createCategory('Work');
      
      const note = dbService.createNote(
        { title: 'Work Note', content: 'Content', categoryId: category.id },
        encryptionEngine.encrypt('Content', key)
      );

      expect(note.categoryId).toBe(category.id);

      dbService.deleteCategory(category.id);

      const updatedNote = dbService.getNoteById(note.id);
      expect(updatedNote?.categoryId).toBeNull();
    });

    test('should get notes by category', () => {
      const password = 'test-password-123';
      const salt = encryptionEngine.generateSalt();
      const key = encryptionEngine.deriveKey(password, salt);

      const workCategory = dbService.createCategory('Work');
      const personalCategory = dbService.createCategory('Personal');

      dbService.createNote(
        { title: 'Work Note 1', content: 'Content', categoryId: workCategory.id },
        encryptionEngine.encrypt('Content', key)
      );

      dbService.createNote(
        { title: 'Work Note 2', content: 'Content', categoryId: workCategory.id },
        encryptionEngine.encrypt('Content', key)
      );

      dbService.createNote(
        { title: 'Personal Note', content: 'Content', categoryId: personalCategory.id },
        encryptionEngine.encrypt('Content', key)
      );

      const workNotes = dbService.getNotesByCategory(workCategory.id);
      expect(workNotes.length).toBe(2);
      expect(workNotes.every(note => note.categoryId === workCategory.id)).toBe(true);
    });
  });

  describe('Tag Operations', () => {
    test('should create a tag', () => {
      const tag = dbService.createTag('important');
      
      expect(tag.id).toBeDefined();
      expect(tag.name).toBe('important');
      expect(tag.createdAt).toBeInstanceOf(Date);
    });

    test('should get all tags', () => {
      dbService.createTag('important');
      dbService.createTag('urgent');
      dbService.createTag('todo');

      const tags = dbService.getAllTags();
      expect(tags.length).toBe(3);
      expect(tags.map(t => t.name)).toEqual(['important', 'urgent', 'todo']);
    });

    test('should delete a tag', () => {
      const tag = dbService.createTag('temporary');
      dbService.deleteTag(tag.id);

      const tags = dbService.getAllTags();
      expect(tags.length).toBe(0);
    });

    test('should add tag to note', () => {
      const password = 'test-password-123';
      const salt = encryptionEngine.generateSalt();
      const key = encryptionEngine.deriveKey(password, salt);

      const note = dbService.createNote(
        { title: 'Test Note', content: 'Content', categoryId: null },
        encryptionEngine.encrypt('Content', key)
      );

      const tag = dbService.createTag('important');
      dbService.addTagToNote(note.id, tag.id);

      const tags = dbService.getTagsByNoteId(note.id);
      expect(tags.length).toBe(1);
      expect(tags[0].id).toBe(tag.id);
      expect(tags[0].name).toBe('important');
    });

    test('should remove tag from note', () => {
      const password = 'test-password-123';
      const salt = encryptionEngine.generateSalt();
      const key = encryptionEngine.deriveKey(password, salt);

      const note = dbService.createNote(
        { title: 'Test Note', content: 'Content', categoryId: null },
        encryptionEngine.encrypt('Content', key)
      );

      const tag = dbService.createTag('important');
      dbService.addTagToNote(note.id, tag.id);
      
      let tags = dbService.getTagsByNoteId(note.id);
      expect(tags.length).toBe(1);

      dbService.removeTagFromNote(note.id, tag.id);
      
      tags = dbService.getTagsByNoteId(note.id);
      expect(tags.length).toBe(0);
    });

    test('should get notes by tag', () => {
      const password = 'test-password-123';
      const salt = encryptionEngine.generateSalt();
      const key = encryptionEngine.deriveKey(password, salt);

      const tag = dbService.createTag('important');

      const note1 = dbService.createNote(
        { title: 'Note 1', content: 'Content', categoryId: null },
        encryptionEngine.encrypt('Content', key)
      );

      const note2 = dbService.createNote(
        { title: 'Note 2', content: 'Content', categoryId: null },
        encryptionEngine.encrypt('Content', key)
      );

      const note3 = dbService.createNote(
        { title: 'Note 3', content: 'Content', categoryId: null },
        encryptionEngine.encrypt('Content', key)
      );

      dbService.addTagToNote(note1.id, tag.id);
      dbService.addTagToNote(note2.id, tag.id);

      const taggedNotes = dbService.getNotesByTag(tag.id);
      expect(taggedNotes.length).toBe(2);
      expect(taggedNotes.map(n => n.id).sort()).toEqual([note1.id, note2.id].sort());
    });

    test('should handle multiple tags per note', () => {
      const password = 'test-password-123';
      const salt = encryptionEngine.generateSalt();
      const key = encryptionEngine.deriveKey(password, salt);

      const note = dbService.createNote(
        { title: 'Test Note', content: 'Content', categoryId: null },
        encryptionEngine.encrypt('Content', key)
      );

      const tag1 = dbService.createTag('important');
      const tag2 = dbService.createTag('urgent');
      const tag3 = dbService.createTag('todo');

      dbService.addTagToNote(note.id, tag1.id);
      dbService.addTagToNote(note.id, tag2.id);
      dbService.addTagToNote(note.id, tag3.id);

      const tags = dbService.getTagsByNoteId(note.id);
      expect(tags.length).toBe(3);
      expect(tags.map(t => t.name).sort()).toEqual(['important', 'todo', 'urgent']);
    });
  });
});
