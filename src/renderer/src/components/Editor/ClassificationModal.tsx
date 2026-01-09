import React from 'react';
import { X, Check } from 'lucide-react';
import Button from '../Common/Button';
import type { Category, Tag as TagType } from '../../types';

interface ClassificationModalProps {
  suggestedCategory: Category | null;
  suggestedTags: TagType[];
  onAccept: (categoryId: string | null, tagIds: string[]) => void;
  onReject: () => void;
}

const ClassificationModal: React.FC<ClassificationModalProps> = ({
  suggestedCategory,
  suggestedTags,
  onAccept,
  onReject,
}) => {
  const [selectedCategoryId, setSelectedCategoryId] = React.useState<string | null>(
    suggestedCategory?.id || null
  );
  const [selectedTagIds, setSelectedTagIds] = React.useState<string[]>(
    suggestedTags.map(t => t.id)
  );

  const handleToggleTag = (tagId: string) => {
    if (selectedTagIds.includes(tagId)) {
      setSelectedTagIds(selectedTagIds.filter(id => id !== tagId));
    } else {
      setSelectedTagIds([...selectedTagIds, tagId]);
    }
  };

  const handleAccept = () => {
    onAccept(selectedCategoryId, selectedTagIds);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-surface rounded-large shadow-large w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-text-primary">自动分类推荐</h2>
          <button
            onClick={onReject}
            className="p-1 text-text-secondary hover:text-text-primary rounded transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          {/* 推荐分类 */}
          {suggestedCategory && (
            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">
                推荐分类
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedCategoryId === suggestedCategory.id}
                  onChange={(e) => setSelectedCategoryId(e.target.checked ? suggestedCategory.id : null)}
                  className="w-4 h-4 text-primary border-border rounded focus:ring-primary"
                />
                <span className="text-text-primary">{suggestedCategory.name}</span>
              </div>
            </div>
          )}

          {/* 推荐标签 */}
          {suggestedTags.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">
                推荐标签
              </label>
              <div className="flex flex-wrap gap-2">
                {suggestedTags.map((tag) => (
                  <div
                    key={tag.id}
                    onClick={() => handleToggleTag(tag.id)}
                    className={`
                      cursor-pointer px-3 py-1 rounded-full text-sm
                      transition-colors
                      ${
                        selectedTagIds.includes(tag.id)
                          ? 'bg-primary text-white'
                          : 'bg-background text-text-secondary hover:bg-primary hover:bg-opacity-10'
                      }
                    `}
                  >
                    {tag.name}
                  </div>
                ))}
              </div>
            </div>
          )}

          {!suggestedCategory && suggestedTags.length === 0 && (
            <div className="text-center text-text-secondary py-4">
              暂无推荐
            </div>
          )}
        </div>

        <div className="flex gap-3 mt-6">
          <Button
            variant="secondary"
            onClick={onReject}
            className="flex-1"
          >
            拒绝
          </Button>
          <Button
            variant="primary"
            onClick={handleAccept}
            className="flex-1"
            disabled={!selectedCategoryId && selectedTagIds.length === 0}
          >
            <Check size={18} className="mr-2" />
            应用
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ClassificationModal;
