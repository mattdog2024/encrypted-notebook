import React, { useCallback, useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  Link as LinkIcon,
  Unlink,
} from 'lucide-react';

interface RichTextEditorProps {
  content: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

const isSafeUrl = (url: string) => {
  const trimmedUrl = url.trim();

  if (trimmedUrl.startsWith('#')) {
    return true;
  }

  try {
    const parsed = new URL(trimmedUrl);
    return ['http:', 'https:', 'mailto:'].includes(parsed.protocol);
  } catch {
    return false;
  }
};

const RichTextEditor: React.FC<RichTextEditorProps> = ({
  content,
  onChange,
  placeholder = '开始写作...',
}) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false, // Disable headings for simplicity
      }),
      Link.configure({
        openOnClick: false,
        validate: isSafeUrl,
        HTMLAttributes: {
          class: 'text-primary underline cursor-pointer',
          rel: 'noopener noreferrer',
          target: '_blank',
        },
      }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none focus:outline-none min-h-[400px] p-4',
      },
    },
  });

  useEffect(() => {
    if (!editor || editor.getHTML() === content) return;
    editor.commands.setContent(content, false);
  }, [content, editor]);

  // Handle Ctrl+Shift+V for plain text paste
  useEffect(() => {
    if (!editor) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Ctrl+Shift+V or Cmd+Shift+V for plain text paste
      if (event.shiftKey && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'v') {
        event.preventDefault();
        
        // Use the Clipboard API to get plain text
        navigator.clipboard.readText().then(text => {
          if (text && editor) {
            editor.chain().focus().insertContent(text).run();
          }
        }).catch(err => {
          console.error('Failed to read clipboard:', err);
        });
      }
    };

    const editorElement = editor.view.dom;
    editorElement.addEventListener('keydown', handleKeyDown);
    
    return () => {
      editorElement.removeEventListener('keydown', handleKeyDown);
    };
  }, [editor]);

  const setLink = useCallback(() => {
    if (!editor) return;

    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('输入链接地址:', previousUrl);

    // cancelled
    if (url === null) {
      return;
    }

    const normalizedUrl = url.trim();

    // empty
    if (normalizedUrl === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    if (!isSafeUrl(normalizedUrl)) {
      alert('链接地址不安全，仅支持 http、https、mailto 或 #锚点链接。');
      return;
    }

    // update link
    editor.chain().focus().extendMarkRange('link').setLink({ href: normalizedUrl }).run();
  }, [editor]);

  if (!editor) {
    return null;
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-1 p-2 border-b border-border bg-surface">
        <button
          onClick={() => editor.chain().focus().toggleBold().run()}
          disabled={!editor.can().chain().focus().toggleBold().run()}
          className={`p-2 rounded hover:bg-background transition-colors ${
            editor.isActive('bold') ? 'bg-background text-primary' : 'text-text-secondary'
          }`}
          title="粗体 (Ctrl+B)"
        >
          <Bold size={18} />
        </button>

        <button
          onClick={() => editor.chain().focus().toggleItalic().run()}
          disabled={!editor.can().chain().focus().toggleItalic().run()}
          className={`p-2 rounded hover:bg-background transition-colors ${
            editor.isActive('italic') ? 'bg-background text-primary' : 'text-text-secondary'
          }`}
          title="斜体 (Ctrl+I)"
        >
          <Italic size={18} />
        </button>

        <button
          onClick={() => editor.chain().focus().toggleStrike().run()}
          disabled={!editor.can().chain().focus().toggleStrike().run()}
          className={`p-2 rounded hover:bg-background transition-colors ${
            editor.isActive('strike') ? 'bg-background text-primary' : 'text-text-secondary'
          }`}
          title="删除线"
        >
          <UnderlineIcon size={18} />
        </button>

        <div className="w-px h-6 bg-border mx-1" />

        <button
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-2 rounded hover:bg-background transition-colors ${
            editor.isActive('bulletList') ? 'bg-background text-primary' : 'text-text-secondary'
          }`}
          title="无序列表"
        >
          <List size={18} />
        </button>

        <button
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`p-2 rounded hover:bg-background transition-colors ${
            editor.isActive('orderedList') ? 'bg-background text-primary' : 'text-text-secondary'
          }`}
          title="有序列表"
        >
          <ListOrdered size={18} />
        </button>

        <div className="w-px h-6 bg-border mx-1" />

        <button
          onClick={setLink}
          className={`p-2 rounded hover:bg-background transition-colors ${
            editor.isActive('link') ? 'bg-background text-primary' : 'text-text-secondary'
          }`}
          title="插入链接"
        >
          <LinkIcon size={18} />
        </button>

        <button
          onClick={() => editor.chain().focus().unsetLink().run()}
          disabled={!editor.isActive('link')}
          className="p-2 rounded hover:bg-background transition-colors text-text-secondary disabled:opacity-30"
          title="移除链接"
        >
          <Unlink size={18} />
        </button>
      </div>

      {/* Editor Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
};

export default RichTextEditor;
