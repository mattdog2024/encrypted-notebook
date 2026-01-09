import { AutoClassifier } from '../auto-classifier';
import { DatabaseService } from '../database-service';
import { EncryptionEngine } from '../encryption-engine';
import { unlinkSync, existsSync } from 'fs';
import { join } from 'path';

describe('AutoClassifier', () => {
  let dbService: DatabaseService;
  let autoClassifier: AutoClassifier;
  let encryptionEngine: EncryptionEngine;
  const testDbPath = join(__dirname, 'test-auto-classifier.db');

  beforeEach(() => {
    // Clean up any existing test database
    if (existsSync(testDbPath)) {
      unlinkSync(testDbPath);
    }
    dbService = new DatabaseService(testDbPath);
    autoClassifier = new AutoClassifier(dbService);
    encryptionEngine = new EncryptionEngine();
  });

  afterEach(() => {
    dbService.close();
    if (existsSync(testDbPath)) {
      unlinkSync(testDbPath);
    }
  });

  describe('Keyword Rule Management', () => {
    test('should add a keyword rule with category and tags', () => {
      const category = dbService.createCategory('Work');
      const tag1 = dbService.createTag('meeting');
      const tag2 = dbService.createTag('important');

      const rule = autoClassifier.addKeywordRule('project', category.id, [tag1.id, tag2.id]);

      expect(rule.id).toBeDefined();
      expect(rule.keyword).toBe('project');
      expect(rule.categoryId).toBe(category.id);
      expect(rule.tagIds).toEqual([tag1.id, tag2.id]);
      expect(rule.createdAt).toBeInstanceOf(Date);
    });

    test('should add a keyword rule with only tags', () => {
      const tag1 = dbService.createTag('urgent');

      const rule = autoClassifier.addKeywordRule('deadline', null, [tag1.id]);

      expect(rule.id).toBeDefined();
      expect(rule.keyword).toBe('deadline');
      expect(rule.categoryId).toBeNull();
      expect(rule.tagIds).toEqual([tag1.id]);
    });

    test('should add a keyword rule with only category', () => {
      const category = dbService.createCategory('Personal');

      const rule = autoClassifier.addKeywordRule('family', category.id, []);

      expect(rule.id).toBeDefined();
      expect(rule.keyword).toBe('family');
      expect(rule.categoryId).toBe(category.id);
      expect(rule.tagIds).toEqual([]);
    });

    test('should get all keyword rules', () => {
      const category1 = dbService.createCategory('Work');
      const category2 = dbService.createCategory('Personal');
      const tag1 = dbService.createTag('important');
      const tag2 = dbService.createTag('urgent');

      autoClassifier.addKeywordRule('project', category1.id, [tag1.id]);
      autoClassifier.addKeywordRule('meeting', category1.id, [tag1.id, tag2.id]);
      autoClassifier.addKeywordRule('family', category2.id, []);

      const rules = autoClassifier.getKeywordRules();
      expect(rules.length).toBe(3);
      expect(rules.map(r => r.keyword)).toEqual(['project', 'meeting', 'family']);
    });
  });

  describe('Auto-Classification Analysis', () => {
    test('should analyze and suggest category based on keyword match', () => {
      const workCategory = dbService.createCategory('Work');
      const tag1 = dbService.createTag('meeting');

      autoClassifier.addKeywordRule('project', workCategory.id, [tag1.id]);

      const result = autoClassifier.analyze('New Project Plan', 'This is about the project timeline');

      expect(result.suggestedCategory).not.toBeNull();
      expect(result.suggestedCategory?.id).toBe(workCategory.id);
      expect(result.suggestedTags.length).toBe(1);
      expect(result.suggestedTags[0].id).toBe(tag1.id);
      expect(result.confidence).toBeGreaterThan(0);
    });

    test('should return empty result when no keywords match', () => {
      const workCategory = dbService.createCategory('Work');
      autoClassifier.addKeywordRule('project', workCategory.id, []);

      const result = autoClassifier.analyze('Random Note', 'This is about something else');

      expect(result.suggestedCategory).toBeNull();
      expect(result.suggestedTags.length).toBe(0);
      expect(result.confidence).toBe(0);
    });

    test('should match keywords case-insensitively', () => {
      const workCategory = dbService.createCategory('Work');
      autoClassifier.addKeywordRule('meeting', workCategory.id, []);

      const result = autoClassifier.analyze('MEETING Notes', 'Discussion about the MEETING');

      expect(result.suggestedCategory).not.toBeNull();
      expect(result.suggestedCategory?.id).toBe(workCategory.id);
    });

    test('should combine tags from multiple matching rules', () => {
      const workCategory = dbService.createCategory('Work');
      const tag1 = dbService.createTag('important');
      const tag2 = dbService.createTag('urgent');
      const tag3 = dbService.createTag('meeting');

      autoClassifier.addKeywordRule('project', workCategory.id, [tag1.id, tag2.id]);
      autoClassifier.addKeywordRule('deadline', null, [tag2.id, tag3.id]);

      const result = autoClassifier.analyze(
        'Project Deadline',
        'We need to meet the project deadline'
      );

      expect(result.suggestedCategory).not.toBeNull();
      expect(result.suggestedTags.length).toBe(3); // Should have all unique tags
      const tagIds = result.suggestedTags.map(t => t.id).sort();
      expect(tagIds).toEqual([tag1.id, tag2.id, tag3.id].sort());
    });

    test('should calculate confidence based on number of matches', () => {
      const category = dbService.createCategory('Work');
      autoClassifier.addKeywordRule('project', category.id, []);
      autoClassifier.addKeywordRule('meeting', category.id, []);
      autoClassifier.addKeywordRule('deadline', category.id, []);

      const result1 = autoClassifier.analyze('Project', 'Single match');
      expect(result1.confidence).toBeCloseTo(0.33, 1);

      const result2 = autoClassifier.analyze('Project Meeting', 'Two matches');
      expect(result2.confidence).toBeCloseTo(0.67, 1);

      const result3 = autoClassifier.analyze('Project Meeting Deadline', 'Three matches');
      expect(result3.confidence).toBe(1.0);
    });
  });

  describe('Suggest Category', () => {
    test('should suggest category for matching content', () => {
      const workCategory = dbService.createCategory('Work');
      autoClassifier.addKeywordRule('project', workCategory.id, []);

      const existingCategories = dbService.getAllCategories();
      const suggested = autoClassifier.suggestCategory(
        'New Project',
        'Project details',
        existingCategories
      );

      expect(suggested).not.toBeNull();
      expect(suggested?.id).toBe(workCategory.id);
    });

    test('should return null when no match found', () => {
      const workCategory = dbService.createCategory('Work');
      autoClassifier.addKeywordRule('project', workCategory.id, []);

      const existingCategories = dbService.getAllCategories();
      const suggested = autoClassifier.suggestCategory(
        'Random Note',
        'Random content',
        existingCategories
      );

      expect(suggested).toBeNull();
    });
  });

  describe('Suggest Tags', () => {
    test('should suggest tags for matching content', () => {
      const tag1 = dbService.createTag('important');
      const tag2 = dbService.createTag('urgent');
      autoClassifier.addKeywordRule('deadline', null, [tag1.id, tag2.id]);

      const existingTags = dbService.getAllTags();
      const suggested = autoClassifier.suggestTags(
        'Project Deadline',
        'We have a deadline',
        existingTags
      );

      expect(suggested.length).toBe(2);
      const tagIds = suggested.map(t => t.id).sort();
      expect(tagIds).toEqual([tag1.id, tag2.id].sort());
    });

    test('should return empty array when no match found', () => {
      const tag1 = dbService.createTag('important');
      autoClassifier.addKeywordRule('deadline', null, [tag1.id]);

      const existingTags = dbService.getAllTags();
      const suggested = autoClassifier.suggestTags(
        'Random Note',
        'Random content',
        existingTags
      );

      expect(suggested.length).toBe(0);
    });
  });
});
