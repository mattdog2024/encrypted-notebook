// Electron 初始化测试数据脚本
const { app } = require('electron');
const path = require('path');
const { DatabaseService } = require('./dist/main/database-service');
const { AutoClassifier } = require('./dist/main/auto-classifier');

app.whenReady().then(() => {
  // 使用应用数据目录
  const userDataPath = app.getPath('userData');
  const dbPath = path.join(userDataPath, 'notebook.db');
  console.log('数据库路径:', dbPath);

  const db = new DatabaseService(dbPath);
  const classifier = new AutoClassifier(db);

  try {
    console.log('\n开始初始化测试数据...\n');

    // 1. 创建分类
    console.log('创建分类...');
    const workCategory = db.createCategory('工作');
    const studyCategory = db.createCategory('学习');
    const lifeCategory = db.createCategory('生活');
    const ideaCategory = db.createCategory('想法');
    console.log('✓ 创建了 4 个分类');

    // 2. 创建标签
    console.log('\n创建标签...');
    const importantTag = db.createTag('重要');
    const urgentTag = db.createTag('紧急');
    const todoTag = db.createTag('待办');
    const ideaTag = db.createTag('灵感');
    const meetingTag = db.createTag('会议');
    const projectTag = db.createTag('项目');
    const learningTag = db.createTag('学习笔记');
    const shoppingTag = db.createTag('购物清单');
    console.log('✓ 创建了 8 个标签');

    // 3. 添加关键词规则
    console.log('\n添加关键词规则...');
    
    // 工作相关
    classifier.addKeywordRule('会议', workCategory.id, [meetingTag.id, importantTag.id]);
    classifier.addKeywordRule('项目', workCategory.id, [projectTag.id, importantTag.id]);
    classifier.addKeywordRule('任务', workCategory.id, [todoTag.id]);
    classifier.addKeywordRule('工作', workCategory.id, []);
    classifier.addKeywordRule('报告', workCategory.id, [importantTag.id]);
    classifier.addKeywordRule('deadline', workCategory.id, [urgentTag.id, todoTag.id]);
    classifier.addKeywordRule('截止', workCategory.id, [urgentTag.id, todoTag.id]);
    
    // 学习相关
    classifier.addKeywordRule('学习', studyCategory.id, [learningTag.id]);
    classifier.addKeywordRule('课程', studyCategory.id, [learningTag.id]);
    classifier.addKeywordRule('笔记', studyCategory.id, [learningTag.id]);
    classifier.addKeywordRule('教程', studyCategory.id, [learningTag.id]);
    classifier.addKeywordRule('复习', studyCategory.id, [learningTag.id, todoTag.id]);
    classifier.addKeywordRule('考试', studyCategory.id, [importantTag.id, urgentTag.id]);
    
    // 生活相关
    classifier.addKeywordRule('购物', lifeCategory.id, [shoppingTag.id, todoTag.id]);
    classifier.addKeywordRule('买', lifeCategory.id, [shoppingTag.id]);
    classifier.addKeywordRule('超市', lifeCategory.id, [shoppingTag.id]);
    classifier.addKeywordRule('生活', lifeCategory.id, []);
    classifier.addKeywordRule('健康', lifeCategory.id, [importantTag.id]);
    classifier.addKeywordRule('运动', lifeCategory.id, []);
    
    // 想法相关
    classifier.addKeywordRule('想法', ideaCategory.id, [ideaTag.id]);
    classifier.addKeywordRule('灵感', ideaCategory.id, [ideaTag.id]);
    classifier.addKeywordRule('创意', ideaCategory.id, [ideaTag.id]);
    classifier.addKeywordRule('点子', ideaCategory.id, [ideaTag.id]);
    
    console.log('✓ 添加了 24 条关键词规则');

    console.log('\n✅ 测试数据初始化完成！\n');
    console.log('现在你可以测试自动分类功能了：');
    console.log('- 创建包含"会议"的笔记 → 会推荐"工作"分类和"会议"、"重要"标签');
    console.log('- 创建包含"学习"的笔记 → 会推荐"学习"分类和"学习笔记"标签');
    console.log('- 创建包含"购物"的笔记 → 会推荐"生活"分类和"购物清单"、"待办"标签');
    console.log('- 创建包含"想法"的笔记 → 会推荐"想法"分类和"灵感"标签\n');

  } catch (error) {
    console.error('❌ 初始化失败:', error.message);
    console.error(error);
  } finally {
    db.close();
    app.quit();
  }
});
