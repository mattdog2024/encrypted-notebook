import React, { useState, useEffect, useRef } from 'react';
import { Save, X as XIcon, Sparkles, Trash2 } from 'lucide-react';
import Button from '../Common/Button';
import Input from '../Common/Input';
import Tag from '../Common/Tag';
import RichTextEditor from './RichTextEditor';
import ClassificationModal from './ClassificationModal';
import type { Category, Tag as TagType, ClassificationResult } from '../../types';

interface NoteEditorProps {
  noteId: string | null;
  onClose: () => void;
}

const NoteEditor: React.FC<NoteEditorProps> = ({ noteId, onClose }) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<TagType[]>([]);
  const [noteTags, setNoteTags] = useState<TagType[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  const [showClassificationModal, setShowClassificationModal] = useState(false);
  const [classificationResult, setClassificationResult] = useState<ClassificationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const tagInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadCategories();
    loadTags();
  }, []);

  useEffect(() => {
    if (noteId && noteId !== 'new') {
      loadNote(noteId);
    } else if (noteId === 'new') {
      setTitle('');
      setContent('');
      setCategoryId(null);
      setNoteTags([]);
    }
  }, [noteId]);

  const loadCategories = async () => {
    try {
      const data = await window.electronAPI.categories.getAll();
      setCategories(data);
    } catch (error) {
      console.error('Failed to load categories:', error);
    }
  };

  const loadTags = async () => {
    try {
      const data = await window.electronAPI.tags.getAll();
      setTags(data);
    } catch (error) {
      console.error('Failed to load tags:', error);
    }
  };

  const loadNote = async (id: string) => {
    setLoading(true);
    try {
      const note = await window.electronAPI.notes.getById(id);
      setTitle(note.title);
      setContent(note.content);
      setCategoryId(note.categoryId);
      
      // Load note tags
      const noteTags = await window.electronAPI.tags.getByNoteId(id);
      setNoteTags(noteTags);
    } catch (error) {
      console.error('Failed to load note:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      alert('请输入笔记标题');
      return;
    }

    setSaving(true);
    try {
      let savedNoteId = noteId;
      
      if (noteId === 'new') {
        const newNote = await window.electronAPI.notes.create({
          title,
          content,
          categoryId,
        });
        savedNoteId = newNote.id;
      } else if (noteId) {
        await window.electronAPI.notes.update(noteId, {
          title,
          content,
          categoryId,
        });
      }

      // Save tags
      if (savedNoteId && savedNoteId !== 'new') {
        // Get current tags for the note
        const currentTags = await window.electronAPI.tags.getByNoteId(savedNoteId);
        const currentTagIds = currentTags.map((t: TagType) => t.id);
        const newTagIds = noteTags.map(t => t.id);

        // Remove tags that are no longer associated
        for (const tagId of currentTagIds) {
          if (!newTagIds.includes(tagId)) {
            await window.electronAPI.tags.removeFromNote(savedNoteId, tagId);
          }
        }

        // Add new tags
        for (const tagId of newTagIds) {
          if (!currentTagIds.includes(tagId)) {
            await window.electronAPI.tags.addToNote(savedNoteId, tagId);
          }
        }
      }

      onClose();
    } catch (error) {
      console.error('Failed to save note:', error);
      alert('保存失败，请重试');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (noteId === 'new') {
      onClose();
      return;
    }

    if (!confirm('确定要删除这篇笔记吗？此操作无法撤销。')) {
      return;
    }

    try {
      await window.electronAPI.notes.delete(noteId!);
      onClose();
    } catch (error) {
      console.error('Failed to delete note:', error);
      alert('删除失败，请重试');
    }
  };

  const handleTagInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setTagInput(value);
    setShowTagSuggestions(value.length > 0);
  };

  const handleAddTag = async (tagName: string) => {
    if (!tagName.trim()) return;

    try {
      // Check if tag already exists
      let tag = tags.find(t => t.name.toLowerCase() === tagName.toLowerCase());
      
      if (!tag) {
        // Create new tag
        tag = await window.electronAPI.tags.create(tagName);
        setTags([...tags, tag]);
      }

      // Add to note tags if not already added
      if (tag && !noteTags.find(t => t.id === tag!.id)) {
        setNoteTags([...noteTags, tag]);
      }

      setTagInput('');
      setShowTagSuggestions(false);
    } catch (error) {
      console.error('Failed to add tag:', error);
    }
  };

  const handleRemoveTag = (tagId: string) => {
    setNoteTags(noteTags.filter(t => t.id !== tagId));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag(tagInput);
    }
  };

  const filteredTags = tags.filter(tag => 
    tag.name.toLowerCase().includes(tagInput.toLowerCase()) &&
    !noteTags.find(t => t.id === tag.id)
  );

  const handleAnalyzeContent = async () => {
    if (!title.trim() && !content.trim()) {
      alert('请先输入标题或内容');
      return;
    }

    try {
      const result = await window.electronAPI.autoClassify.analyze(title, content);
      console.log('分析结果:', result);
      console.log('推荐分类:', result.suggestedCategory);
      console.log('推荐标签:', result.suggestedTags);
      console.log('推荐标签数量:', result.suggestedTags?.length);
      setClassificationResult(result);
      setShowClassificationModal(true);
    } catch (error) {
      console.error('Failed to analyze content:', error);
      alert('分析失败，请重试');
    }
  };

  const handleAcceptClassification = async (categoryId: string | null, tagIds: string[]) => {
    if (categoryId) {
      setCategoryId(categoryId);
    }

    // Add selected tags
    const tagsToAdd = tags.filter(t => tagIds.includes(t.id));
    const newNoteTags = [...noteTags];
    
    for (const tag of tagsToAdd) {
      if (!newNoteTags.find(t => t.id === tag.id)) {
        newNoteTags.push(tag);
      }
    }
    
    setNoteTags(newNoteTags);
    setShowClassificationModal(false);
  };

  const handleRejectClassification = () => {
    setShowClassificationModal(false);
  };

  if (!noteId) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <div className="text-center text-text-secondary">
          <p className="text-lg mb-2">选择一个笔记开始编辑</p>
          <p className="text-sm">或点击 + 创建新笔记</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <div className="text-text-secondary">加载中...</div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-surface">
      {/* 标题栏 */}
      <div className="h-14 px-6 border-b border-border flex items-center justify-between">
        <Input
          type="text"
          placeholder="笔记标题"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="text-xl font-semibold border-none focus:ring-0"
        />
        <button
          onClick={onClose}
          className="p-2 text-text-secondary hover:text-text-primary hover:bg-background rounded-small transition-colors"
        >
          <XIcon size={20} />
        </button>
      </div>

      {/* 编辑区域 */}
      <div className="flex-1 overflow-hidden">
        <RichTextEditor
          content={content}
          onChange={setContent}
          placeholder="开始写作..."
        />
      </div>

      {/* 底部操作栏 */}
      <div className="px-6 py-4 border-t border-border space-y-3">
        {/* 分类和标签行 */}
        <div className="flex items-start gap-4">
          {/* 分类选择 */}
          <div className="flex-shrink-0">
            <select
              value={categoryId || ''}
              onChange={(e) => setCategoryId(e.target.value || null)}
              className="h-10 px-3 border border-border rounded-small focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">未分类</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          {/* 标签输入 */}
          <div className="flex-1 relative">
            <div className="flex items-center gap-2 flex-wrap p-2 border border-border rounded-small min-h-[40px]">
              {noteTags.map((tag) => (
                <Tag
                  key={tag.id}
                  label={tag.name}
                  onRemove={() => handleRemoveTag(tag.id)}
                />
              ))}
              <div className="relative flex-1 min-w-[120px]">
                <input
                  ref={tagInputRef}
                  type="text"
                  placeholder="添加标签..."
                  value={tagInput}
                  onChange={handleTagInputChange}
                  onKeyDown={handleTagKeyDown}
                  onFocus={() => setShowTagSuggestions(tagInput.length > 0)}
                  onBlur={() => setTimeout(() => setShowTagSuggestions(false), 200)}
                  className="w-full outline-none text-sm"
                />
                
                {/* 标签建议下拉 */}
                {showTagSuggestions && filteredTags.length > 0 && (
                  <div className="absolute top-full left-0 mt-1 w-48 bg-surface border border-border rounded-small shadow-large z-10 max-h-48 overflow-y-auto">
                    {filteredTags.map((tag) => (
                      <div
                        key={tag.id}
                        className="px-3 py-2 hover:bg-background cursor-pointer text-sm"
                        onClick={() => handleAddTag(tag.name)}
                      >
                        {tag.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 保存按钮和自动分类按钮 */}
        <div className="flex justify-between items-center">
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={handleAnalyzeContent}
              disabled={!title.trim() && !content.trim()}
            >
              <Sparkles size={18} className="mr-2" />
              智能推荐
            </Button>

            {noteId !== 'new' && (
              <Button
                variant="secondary"
                onClick={handleDelete}
                className="text-error hover:bg-error hover:bg-opacity-10"
              >
                <Trash2 size={18} className="mr-2" />
                删除
              </Button>
            )}
          </div>

          <Button
            onClick={handleSave}
            disabled={saving || !title.trim()}
          >
            <Save size={18} className="mr-2" />
            {saving ? '保存中...' : '保存'}
          </Button>
        </div>
      </div>

      {/* 自动分类推荐弹窗 */}
      {showClassificationModal && classificationResult && (
        <ClassificationModal
          suggestedCategory={classificationResult.suggestedCategory}
          suggestedTags={classificationResult.suggestedTags}
          onAccept={handleAcceptClassification}
          onReject={handleRejectClassification}
        />
      )}
    </div>
  );
};

export default NoteEditor;
