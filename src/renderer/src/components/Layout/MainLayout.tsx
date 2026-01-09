import React, { useState } from 'react';
import Sidebar from './Sidebar';
import NoteList from './NoteList';
import NoteEditor from '../Editor/NoteEditor';
import ChangePasswordModal from '../Auth/ChangePasswordModal';
import { Settings } from 'lucide-react';

const MainLayout: React.FC = () => {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handlePasswordChangeSuccess = () => {
    // Could add additional logic here if needed
  };

  const handleNoteClose = () => {
    setSelectedNoteId(null);
    // Trigger refresh of note list
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="flex h-screen bg-background">
      {/* 分类侧边栏 */}
      <Sidebar
        selectedCategoryId={selectedCategoryId}
        onSelectCategory={setSelectedCategoryId}
      />

      {/* 笔记列表 */}
      <NoteList
        categoryId={selectedCategoryId}
        selectedNoteId={selectedNoteId}
        onSelectNote={setSelectedNoteId}
        refreshTrigger={refreshTrigger}
      />

      {/* 笔记编辑器 */}
      <NoteEditor
        noteId={selectedNoteId}
        onClose={handleNoteClose}
      />

      {/* 设置按钮 */}
      <div className="absolute top-4 right-4">
        <button
          onClick={() => setShowChangePassword(true)}
          className="p-2 text-text-secondary hover:text-text-primary hover:bg-surface rounded-small transition-colors"
          title="修改密码"
        >
          <Settings size={20} />
        </button>
      </div>

      {/* 密码修改弹窗 */}
      {showChangePassword && (
        <ChangePasswordModal
          onClose={() => setShowChangePassword(false)}
          onSuccess={handlePasswordChangeSuccess}
        />
      )}
    </div>
  );
};

export default MainLayout;
