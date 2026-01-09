import { DatabaseService, Category, Tag } from './database-service';

/**
 * 关键词规则接口
 */
export interface KeywordRule {
  id: string;
  keyword: string;
  categoryId: string | null;
  tagIds: string[];
  createdAt: Date;
}

/**
 * 分类结果接口
 */
export interface ClassificationResult {
  suggestedCategory: Category | null;
  suggestedTags: Tag[];
  confidence: number; // 0-1 置信度
}

/**
 * 自动分类引擎类
 * 负责基于关键词匹配的自动分类和标签推荐
 */
export class AutoClassifier {
  private db: DatabaseService;

  constructor(db: DatabaseService) {
    this.db = db;
  }

  /**
   * 添加关键词规则
   * @param keyword 关键词
   * @param categoryId 关联的分类 ID（可选）
   * @param tagIds 关联的标签 ID 数组
   * @returns 创建的关键词规则对象
   */
  addKeywordRule(keyword: string, categoryId: string | null, tagIds: string[]): KeywordRule {
    const id = this.generateId();
    const now = new Date().toISOString();

    // 插入关键词规则
    const stmt = (this.db as any).db.prepare(`
      INSERT INTO keyword_rules (id, keyword, category_id, created_at)
      VALUES (?, ?, ?, ?)
    `);
    stmt.run(id, keyword, categoryId, now);

    // 插入关键词-标签关联
    if (tagIds.length > 0) {
      const tagStmt = (this.db as any).db.prepare(`
        INSERT INTO keyword_tags (keyword_rule_id, tag_id)
        VALUES (?, ?)
      `);

      for (const tagId of tagIds) {
        tagStmt.run(id, tagId);
      }
    }

    return {
      id,
      keyword,
      categoryId,
      tagIds,
      createdAt: new Date(now)
    };
  }

  /**
   * 获取所有关键词规则
   * @returns 关键词规则数组
   */
  getKeywordRules(): KeywordRule[] {
    const rows = (this.db as any).db.prepare(`
      SELECT * FROM keyword_rules ORDER BY created_at ASC
    `).all() as any[];

    return rows.map(row => {
      // 获取该规则关联的标签 IDs
      const tagRows = (this.db as any).db.prepare(`
        SELECT tag_id FROM keyword_tags WHERE keyword_rule_id = ?
      `).all(row.id) as any[];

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
   * 分析笔记内容并生成分类和标签推荐
   * @param title 笔记标题
   * @param content 笔记内容
   * @returns 分类结果对象
   */
  analyze(title: string, content: string): ClassificationResult {
    const rules = this.getKeywordRules();
    const matchedRules: KeywordRule[] = [];
    
    // 将标题和内容合并为小写以进行不区分大小写的匹配
    const searchText = `${title} ${content}`.toLowerCase();
    
    // 查找匹配的关键词规则
    for (const rule of rules) {
      if (searchText.includes(rule.keyword.toLowerCase())) {
        matchedRules.push(rule);
      }
    }
    
    // 如果没有匹配的规则，返回空结果
    if (matchedRules.length === 0) {
      return {
        suggestedCategory: null,
        suggestedTags: [],
        confidence: 0
      };
    }
    
    // 提取推荐的分类（取第一个匹配规则的分类）
    const suggestedCategory = this.extractSuggestedCategory(matchedRules);
    
    // 提取推荐的标签（合并所有匹配规则的标签）
    const suggestedTags = this.extractSuggestedTags(matchedRules);
    
    // 计算置信度（基于匹配规则的数量）
    const confidence = Math.min(matchedRules.length / 3, 1.0);
    
    return {
      suggestedCategory,
      suggestedTags,
      confidence
    };
  }

  /**
   * 推荐分类
   * @param title 笔记标题
   * @param content 笔记内容
   * @param existingCategories 现有分类列表
   * @returns 推荐的分类，如果没有推荐则返回 null
   */
  suggestCategory(title: string, content: string, existingCategories: Category[]): Category | null {
    const result = this.analyze(title, content);
    return result.suggestedCategory;
  }

  /**
   * 推荐标签
   * @param title 笔记标题
   * @param content 笔记内容
   * @param existingTags 现有标签列表
   * @returns 推荐的标签数组
   */
  suggestTags(title: string, content: string, existingTags: Tag[]): Tag[] {
    const result = this.analyze(title, content);
    return result.suggestedTags;
  }

  /**
   * 从匹配的规则中提取推荐的分类
   * @param matchedRules 匹配的关键词规则数组
   * @returns 推荐的分类，如果没有则返回 null
   */
  private extractSuggestedCategory(matchedRules: KeywordRule[]): Category | null {
    // 找到第一个有分类的规则
    for (const rule of matchedRules) {
      if (rule.categoryId) {
        const categories = this.db.getAllCategories();
        const category = categories.find(c => c.id === rule.categoryId);
        if (category) {
          return category;
        }
      }
    }
    return null;
  }

  /**
   * 从匹配的规则中提取推荐的标签
   * @param matchedRules 匹配的关键词规则数组
   * @returns 推荐的标签数组（去重）
   */
  private extractSuggestedTags(matchedRules: KeywordRule[]): Tag[] {
    const allTags = this.db.getAllTags();
    const tagIdSet = new Set<string>();
    
    // 收集所有匹配规则的标签 IDs
    for (const rule of matchedRules) {
      for (const tagId of rule.tagIds) {
        tagIdSet.add(tagId);
      }
    }
    
    // 将标签 IDs 转换为标签对象
    const suggestedTags: Tag[] = [];
    for (const tagId of tagIdSet) {
      const tag = allTags.find(t => t.id === tagId);
      if (tag) {
        suggestedTags.push(tag);
      }
    }
    
    return suggestedTags;
  }

  /**
   * 生成唯一 ID
   * @returns UUID 字符串
   */
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}
