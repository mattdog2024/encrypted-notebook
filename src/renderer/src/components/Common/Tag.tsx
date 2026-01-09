import React from 'react';
import { X } from 'lucide-react';

interface TagProps {
  label: string;
  onRemove?: () => void;
  onClick?: () => void;
}

const Tag: React.FC<TagProps> = ({ label, onRemove, onClick }) => {
  return (
    <span
      className={`
        inline-flex items-center gap-1
        h-6 px-3 rounded-full
        bg-primary-light bg-opacity-10 text-primary
        text-sm font-medium
        ${onClick ? 'cursor-pointer hover:bg-opacity-20' : ''}
        transition-colors duration-200
      `}
      onClick={onClick}
    >
      {label}
      {onRemove && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="ml-1 hover:text-primary-dark focus:outline-none"
        >
          <X size={14} />
        </button>
      )}
    </span>
  );
};

export default Tag;
