import React, { useState, useEffect } from 'react';
import { Search, Plus } from 'lucide-react';
import type { Note } from '../../types';
import Tag from '../Common/Tag';

interface NoteListProps {
  categoryId: string | null;
  selectedNoteId: string | null;
  onSelectNote: (noteId: string) => void;
  refreshTrigger?: number;
}

const NoteList: React.FC<NoteListProps> = ({ categoryId, selectedNoteId, onSelectNote, refreshTrigger }) => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredNotes, setFilteredNotes] = useState<Note[]>([]);

  useEffect(() => {
    loadNotes();
  }, [categoryId, refreshTrigger]);

  useEffect(() => {
    if (searchQuery) {
      searchNotes(searchQuery);
    } else {
      setFilteredNotes(notes);
    }
  }, [searchQuery, notes]);

  const loadNotes = async () => {
    try {
      let data;
      if (categoryId) {
        data = await window.electronAPI.notes.getByCategory(categoryId);
      } else {
        data = await window.electronAPI.notes.getAll();
      }
      setNotes(data);
    } catch (error) {
      console.error('Failed to load notes:', error);
    }
  };

  const searchNotes = async (query: string) => {
    try {
      const data = await window.electronAPI.notes.search(query);
      setFilteredNotes(data);
    } catch (error) {
      console.error('Failed to search notes:', error);
    }
  };

  const handleCreateNote = () => {
    onSelectNote('new');
  };

  const formatDate = (date: Date) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      return '今天';
    } else if (days === 1) {
      return '昨天';
    } else if (days < 7) {
      return `${days}天前`;
    } else {
      return d.toLocaleDateString('zh-CN');
    }
  };

  const stripHtml = (html: string) => {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  };

  return (
    <div className="w-[280px] bg-surface border-r border-border flex flex-col">
      <div className="p-4 space-y-4 border-b border-border">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-text-primary">笔记</h2>
          <button
            onClick={handleCreateNote}
            className="p-2 text-primary hover:bg-background rounded-small transition-colors"
          >
            <Plus size={20} />
          </button>
        </div>

        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-disabled" />
          <input
            type="text"
            placeholder="搜索笔记..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-10 pr-3 border border-border rounded-small text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {filteredNotes.length === 0 ? (
          <div className="p-4 text-center text-text-secondary text-sm">
            {searchQuery ? '未找到匹配笔记' : '暂无笔记'}
          </div>
        ) : (
          filteredNotes.map((note) => (
            <div
              key={note.id}
              className={`
                p-3 border-b border-border cursor-pointer
                hover:bg-background transition-colors
                ${selectedNoteId === note.id ? 'bg-primary bg-opacity-10' : ''}
              `}
              onClick={() => onSelectNote(note.id)}
            >
              <h3 className="text-sm font-medium text-text-primary truncate mb-1">
                {note.title || '无标题'}
              </h3>
              <p className="text-xs text-text-secondary line-clamp-2 mb-2">
                {stripHtml(note.content)}
              </p>
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-disabled">
                  {formatDate(note.updatedAt)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default NoteList;
