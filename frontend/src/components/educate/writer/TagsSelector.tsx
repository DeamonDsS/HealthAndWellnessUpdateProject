import React from 'react';
import { Tag } from '../../../interface/articles';

interface TagsSelectorProps {
  tags: Tag[];
  selectedTags: Tag[];
  onTagSelection: (tag: Tag) => void;
  onRemoveTag: (tagId: number) => void;
}

export const TagsSelector: React.FC<TagsSelectorProps> = ({
  tags,
  selectedTags,
  onTagSelection,
  onRemoveTag,
}) => {
  return (
    <div>
      <label
        htmlFor="tags"
        className="block text-sm font-medium text-gray-700 mb-2"
      >
        Tags ({selectedTags.length}/5)
      </label>
      
      {/* Selected Tags */}
      <div className="flex flex-wrap gap-2 mb-4">
        {selectedTags.map((tag) => (
          <div
            key={tag.ID}
            className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full flex items-center gap-1 text-sm font-medium"
          >
            {tag.name}
            <button
              type="button"
              className="text-blue-600 hover:text-blue-800"
              onClick={() => onRemoveTag(tag.ID)}
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {/* Available Tags */}
      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => {
          const isSelected = selectedTags.some((t) => t.ID === tag.ID);
          const isDisabled = !isSelected && selectedTags.length >= 5;
          
          return (
            <button
              key={tag.ID}
              type="button"
              onClick={() => onTagSelection(tag)}
              className={`px-4 py-2 rounded-full text-sm font-medium cursor-pointer transition-colors duration-200 ${
                isSelected
                  ? "bg-blue-500 text-white"
                  : isDisabled
                  ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                  : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-300"
              }`}
              disabled={isDisabled}
            >
              {tag.name}
            </button>
          );
        })}
      </div>
    </div>
  );
};