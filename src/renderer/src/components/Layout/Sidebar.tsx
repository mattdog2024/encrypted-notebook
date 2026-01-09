import React, { useState, useEffect } from 'react';
import { Folder, Plus, Edit2, Trash2, MoreVertical } from 'lucide-react';
import type { Category } from '../../types';

interface SidebarProps {
  selectedCategoryId: string | null;
  onSelectCategory: (categoryId: string | null) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ selectedCategoryId, onSelectCategory }) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [showMenuId, setShowMenuId] = useState<string | null>(null);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const data = await window.electronAPI.categories.getAll();
      setCategories(data);
    } catch (error) {
      console.error('Failed to load categories:', error);
    }
  };

  const handleCreateCategory = async () => {
    const name = prompt('请输入分类名称:');
    if (name && name.trim()) {
      try {
        await window.electronAPI.categories.create(name.trim());
        loadCategories();
      } catch (error) {
        console.error('Failed to create category:', error);
        alert('创建分类失败');
      }
    }
  };

  const handleStartEdit = (category: Category) => {
    setEditingId(category.id);
    setEditingName(category.name);
    setShowMenuId(null);
  };

  const handleSaveEdit = async (categoryId: string) => {
    if (!editingName.trim()) {
      alert('分类名称不能为空');
      return;
    }

    try {
      await window.electronAPI.categories.update(categoryId, editingName.trim());
      setEditingId(null);
      setEditingName('');
      loadCategories();
    } catch (error) {
      console.error('Failed to update category:', error);
      alert('更新分类失败');
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingName('');
  };

  const handleDelete = async (categoryId: string, categoryName: string) => {
    if (confirm(`确定要删除分类"${categoryName}"吗？该分类下的笔记将移至"未分类"。`)) {
      try {
        await window.electronAPI.categories.delete(categoryId);
        if (selectedCategoryId === categoryId) {
          onSelectCategory(null);
        }
        loadCategories();
      } catch (error) {
        console.error('Failed to delete category:', error);
        alert('删除分类失败');
      }
    }
    setShowMenuId(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent, categoryId: string) => {
    if (e.key === 'Enter') {
      handleSaveEdit(categoryId);
    } else if (e.key === 'Escape') {
      handleCancelEdit();
    }
  };

  return (
    <div className="w-[200px] bg-surface border-r border-border flex flex-col">
      <div className="p-4 border-b border-border">
        <h2 className="text-lg font-semibold text-text-primary">分类</h2>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div
          className={`
            flex items-center gap-3 px-4 py-3 cursor-pointer
            hover:bg-background transition-colors
            ${selectedCategoryId === null ? 'bg-primary text-white' : 'text-text-primary'}
          `}
          onClick={() => onSelectCategory(null)}
        >
          <Folder size={20} />
          <span>全部笔记</span>
        </div>

        {categories.map((category) => (
          <div
            key={category.id}
            className={`
              group relative flex items-center gap-3 px-4 py-3 cursor-pointer
              hover:bg-background transition-colors
              ${selectedCategoryId === category.id ? 'bg-primary bg-opacity-10' : ''}
            `}
          >
            {editingId === category.id ? (
              <div className="flex-1 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                <Folder size={20} className="flex-shrink-0 text-text-primary" />
                <input
                  type="text"
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  onKeyDown={(e) => handleKeyDown(e, category.id)}
                  onBlur={() => handleSaveEdit(category.id)}
                  autoFocus
                  className="flex-1 px-2 py-1 text-sm border border-primary rounded focus:outline-none"
                />
              </div>
            ) : (
              <>
                <div
                  className="flex-1 flex items-center gap-3"
                  onClick={() => onSelectCategory(category.id)}
                >
                  <Folder size={20} />
                  <span className="truncate">{category.name}</span>
                </div>
                
                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowMenuId(showMenuId === category.id ? null : category.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-background rounded transition-opacity"
                  >
                    <MoreVertical size={16} />
                  </button>

                  {showMenuId === category.id && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setShowMenuId(null)}
                      />
                      <div className="absolute right-0 top-full mt-1 w-32 bg-surface border border-border rounded-small shadow-large z-20">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartEdit(category);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-background text-left"
                        >
                          <Edit2 size={14} />
                          编辑
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(category.id, category.name);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-background text-error text-left"
                        >
                          <Trash2 size={14} />
                          删除
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-border">
        <button
          onClick={handleCreateCategory}
          className="flex items-center gap-2 w-full px-4 py-2 text-primary hover:bg-background rounded-small transition-colors"
        >
          <Plus size={20} />
          <span>新建分类</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
