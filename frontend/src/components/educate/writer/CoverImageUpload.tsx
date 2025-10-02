import React, { ChangeEvent } from 'react';
import { MdOutlineInsertPhoto, MdClose } from "react-icons/md";

interface CoverImageUploadProps {
  coverPreview: string | null;
  onCoverChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onRemoveCover: () => void;
}

export const CoverImageUpload: React.FC<CoverImageUploadProps> = ({
  coverPreview,
  onCoverChange,
  onRemoveCover,
}) => {
  return (
    <div>
      <label
        htmlFor="cover"
        className="block text-sm font-medium text-gray-700"
      >
        Cover Image
      </label>
      <div className="mt-1 flex items-center gap-4">
        {coverPreview ? (
          <div className="relative">
            <img
              src={coverPreview}
              alt="Preview"
              className="rounded w-16 h-16 object-cover"
            />
            <button
              type="button"
              onClick={onRemoveCover}
              className="absolute top-[-8px] right-[-8px] bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
            >
              <MdClose className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <label
            htmlFor="cover"
            className="cursor-pointer inline-flex items-center justify-center w-12 h-12 bg-blue-500 text-white rounded-full hover:bg-blue-600"
          >
            <MdOutlineInsertPhoto className="h-7 w-7" />
          </label>
        )}
        <input
          type="file"
          id="cover"
          name="cover"
          accept="image/*"
          onChange={onCoverChange}
          className="hidden"
        />
        {!coverPreview && (
          <span className="text-gray-500 text-sm">Select image file</span>
        )}
      </div>
    </div>
  );
};