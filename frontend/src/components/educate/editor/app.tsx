import React, { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import { 
  FaBold, FaItalic, FaUnderline, FaListUl, FaListOl, 
  FaQuoteRight, FaCode, FaImage, FaYoutube,
  FaHighlighter, FaAlignLeft, FaAlignCenter, FaAlignRight, FaAlignJustify 
} from 'react-icons/fa';
import { MdFormatColorText } from 'react-icons/md';

// Import editor configuration
import { 
  editorExtensions, 
  editingEditorProps, 
  editorStyles,
  extractYoutubeId 
} from './editorConfig';

interface EditDetailProps {
  value: string;
  onChange: (value: string) => void;
}

const ColorPicker = ({ editor }: { editor: any }) => {
  const [isOpen, setIsOpen] = useState(false);
  const colors = [
    '#000000', '#FF0000', '#008000', '#0000FF', 
    '#FFA500', '#800080', '#FF00FF', '#008080'
  ];

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-center p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
        title="Text Color"
      >
        <MdFormatColorText className="w-5 h-5" />
      </button>
      
      {isOpen && (
        <div className="w-36 absolute z-10 top-full right-2 mt-1 bg-white dark:bg-gray-700 rounded shadow-lg border border-gray-200 dark:border-gray-600 p-6 grid grid-cols-4 gap-1">
          {colors.map((color) => (
            <button
              key={color}
              onClick={() => {
                editor.chain().focus().setColor(color).run();
                setIsOpen(false);
              }}
              className="w-6 h-6 rounded-full border border-gray-300 dark:border-gray-500"
              style={{ backgroundColor: color }}
              title={color}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const HighlightPicker = ({ editor }: { editor: any }) => {
  const [isOpen, setIsOpen] = useState(false);
  const colors = [
    '#FFFF00', '#FF9999', '#99FF99', '#99CCFF', 
    '#FFD700', '#FFB6C1', '#98FB98', '#ADD8E6'
  ];

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center justify-center p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600 ${editor.isActive('highlight') ? 'bg-gray-200 dark:bg-gray-600' : ''}`}
        title="Highlight Text"
      >
        <FaHighlighter className="w-4 h-4" />
      </button>
      
      {isOpen && (
        <div className="w-36 absolute z-10 top-full left-0 mt-1 bg-white dark:bg-gray-700 rounded shadow-lg border border-gray-200 dark:border-gray-600 p-2 grid grid-cols-4 gap-1">
          {colors.map((color) => (
            <button
              key={color}
              onClick={() => {
                editor.chain().focus().toggleHighlight({ color }).run();
                setIsOpen(false);
              }}
              className="w-6 h-6 rounded-full border border-gray-300 dark:border-gray-500"
              style={{ backgroundColor: color }}
              title={color}
            />
          ))}
          <button
            onClick={() => {
              editor.chain().focus().unsetHighlight().run();
              setIsOpen(false);
            }}
            className="w-6 h-6 rounded-full border border-gray-300 dark:border-gray-500 flex items-center justify-center bg-white dark:bg-gray-700"
            title="Remove highlight"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
};

const HeadingSelector = ({ editor }: { editor: any }) => {
  const [isOpen, setIsOpen] = useState(false);
  
  const getCurrentHeading = () => {
    if (editor.isActive('heading', { level: 1 })) return 'H1';
    if (editor.isActive('heading', { level: 2 })) return 'H2';
    if (editor.isActive('heading', { level: 3 })) return 'H3';
    return 'Normal';
  };
  
  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-center p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600 min-w-[80px]"
      >
        {getCurrentHeading()}
      </button>
      
      {isOpen && (
        <div className="absolute z-10 top-full left-0 mt-1 bg-white dark:bg-gray-700 rounded shadow-lg border border-gray-200 dark:border-gray-600 w-40">
          <button
            onClick={() => {
              editor.chain().focus().setParagraph().run();
              setIsOpen(false);
            }}
            className="block w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-900 dark:text-white"
          >
            Normal Text
          </button>
          <button
            onClick={() => {
              editor.chain().focus().toggleHeading({ level: 1 }).run();
              setIsOpen(false);
            }}
            className="block w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 font-bold text-xl text-gray-900 dark:text-white"
          >
            Heading 1
          </button>
          <button
            onClick={() => {
              editor.chain().focus().toggleHeading({ level: 2 }).run();
              setIsOpen(false);
            }}
            className="block w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 font-bold text-lg text-gray-900 dark:text-white"
          >
            Heading 2
          </button>
          <button
            onClick={() => {
              editor.chain().focus().toggleHeading({ level: 3 }).run();
              setIsOpen(false);
            }}
            className="block w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 font-bold text-gray-900 dark:text-white"
          >
            Heading 3
          </button>
        </div>
      )}
    </div>
  );
};

const MenuBar = ({ editor }: { editor: any }) => {
  const imageInputRef = useRef<HTMLInputElement>(null);
  
  if (!editor) {
    return null;
  }

  // Upload image function
  const uploadImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.length) {
      const file = event.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          if (e.target?.result) {
            editor.chain().focus().setImage({ src: e.target.result as string }).run();
          }
        };
        reader.readAsDataURL(file);
      }
      event.target.value = '';
    }
  };

  // Add YouTube video function
  const addYoutubeVideo = () => {
    const url = window.prompt('Enter YouTube URL');
    if (url) {
      let videoId = '';
      
      const youtuBeMatch = url.match(/youtu\.be\/([^?]+)/);
      if (youtuBeMatch) {
        videoId = youtuBeMatch[1];
      }
      
      const youtubeMatch = url.match(/youtube\.com\/watch\?v=([^&]+)/);
      if (youtubeMatch) {
        videoId = youtubeMatch[1];
      }
      
      const embedMatch = url.match(/youtube\.com\/embed\/([^?]+)/);
      if (embedMatch) {
        videoId = embedMatch[1];
      }
      
      if (videoId) {
        const embedUrl = `https://www.youtube.com/embed/${videoId}`;
        editor.chain().focus().setYoutubeVideo({ src: embedUrl }).run();
      } else {
        alert('Invalid YouTube URL. Please use a standard YouTube video URL.');
      }
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-1 p-2 bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-t">
      {/* Heading selector */}
      <div className="border-r border-gray-300 dark:border-gray-600 pr-2 mr-2">
        <HeadingSelector editor={editor} />
      </div>
      
      {/* Text formatting */}
      <div className="flex border-r border-gray-300 dark:border-gray-600 pr-2 mr-2">
        <button
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600 ${editor.isActive('bold') ? 'bg-blue-100 dark:bg-blue-800' : ''}`}
          title="Bold"
        >
          <FaBold className="w-4 h-4" />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600 ${editor.isActive('italic') ? 'bg-blue-100 dark:bg-blue-800' : ''}`}
          title="Italic"
        >
          <FaItalic className="w-4 h-4" />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={`p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600 ${editor.isActive('underline') ? 'bg-blue-100 dark:bg-blue-800' : ''}`}
          title="Underline"
        >
          <FaUnderline className="w-4 h-4" />
        </button>
      </div>
      
      {/* Lists */}
      <div className="flex border-r border-gray-300 dark:border-gray-600 pr-2 mr-2">
        <button
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600 ${editor.isActive('bulletList') ? 'bg-blue-100 dark:bg-blue-800' : ''}`}
          title="Bullet List"
        >
          <FaListUl className="w-4 h-4" />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600 ${editor.isActive('orderedList') ? 'bg-blue-100 dark:bg-blue-800' : ''}`}
          title="Ordered List"
        >
          <FaListOl className="w-4 h-4" />
        </button>
      </div>
      
      {/* Text color and highlight */}
      <div className="flex border-r border-gray-300 dark:border-gray-600 pr-2 mr-2">
        <ColorPicker editor={editor} />
        <HighlightPicker editor={editor} />
      </div>
      
      {/* Text alignment */}
      <div className="flex border-r border-gray-300 dark:border-gray-600 pr-2 mr-2">
        <button
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
          className={`p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600 ${editor.isActive({ textAlign: 'left' }) ? 'bg-blue-100 dark:bg-blue-800' : ''}`}
          title="Align Left"
        >
          <FaAlignLeft className="w-4 h-4" />
        </button>
        <button
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
          className={`p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600 ${editor.isActive({ textAlign: 'center' }) ? 'bg-blue-100 dark:bg-blue-800' : ''}`}
          title="Align Center"
        >
          <FaAlignCenter className="w-4 h-4" />
        </button>
        <button
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
          className={`p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600 ${editor.isActive({ textAlign: 'right' }) ? 'bg-blue-100 dark:bg-blue-800' : ''}`}
          title="Align Right"
        >
          <FaAlignRight className="w-4 h-4" />
        </button>
        <button
          onClick={() => editor.chain().focus().setTextAlign('justify').run()}
          className={`p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600 ${editor.isActive({ textAlign: 'justify' }) ? 'bg-blue-100 dark:bg-blue-800' : ''}`}
          title="Justify"
        >
          <FaAlignJustify className="w-4 h-4" />
        </button>
      </div>
      
      {/* Block styling */}
      <div className="flex border-r border-gray-300 dark:border-gray-600 pr-2 mr-2">
        <button
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600 ${editor.isActive('blockquote') ? 'bg-blue-100 dark:bg-blue-800' : ''}`}
          title="Quote"
        >
          <FaQuoteRight className="w-4 h-4" />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={`p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600 ${editor.isActive('codeBlock') ? 'bg-blue-100 dark:bg-blue-800' : ''}`}
          title="Code Block"
        >
          <FaCode className="w-4 h-4" />
        </button>
      </div>
      
      {/* Media and links */}
      <div className="flex">
        <input
          type="file"
          ref={imageInputRef}
          onChange={uploadImage}
          accept="image/*"
          className="hidden"
        />
        <button 
          onClick={() => imageInputRef.current?.click()} 
          className="p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
          title="Upload Image"
        >
          <FaImage className="w-4 h-4" />
        </button>
        <button 
          onClick={addYoutubeVideo} 
          className="p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
          title="Add YouTube Video"
        >
          <FaYoutube className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

const EditDetail: React.FC<EditDetailProps> = ({ value, onChange }) => {
  const editor = useEditor({
    extensions: editorExtensions,
    content: value,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      ...editingEditorProps,
      handlePaste: (view, event) => {
        const text = event.clipboardData?.getData('text/plain') || '';
        
        if (text.includes('youtube.com') || text.includes('youtu.be')) {
          event.preventDefault();
          const videoId = extractYoutubeId(text);
          if (videoId) {
            const embedUrl = `https://www.youtube.com/embed/${videoId}`;
            editor?.chain().focus().setYoutubeVideo({ src: embedUrl }).run();
            return true;
          }
        }
        return false;
      },
    },
  });

  // Update content when value changes externally
  useEffect(() => {
    if (editor && editor.getHTML() !== value) {
      editor.commands.setContent(value);
    }
  }, [value, editor]);

  return (
    <div className="w-full font-sans">
      <div className="border border-gray-300 dark:border-gray-600 rounded">
        {editor && <MenuBar editor={editor} />}
        <div className="bg-white dark:bg-gray-800 border-t border-gray-300 dark:border-gray-600">
          <EditorContent editor={editor} className="editor-content" />
        </div>
      </div>
      
      {/* Apply editor styles */}
      <style>{editorStyles}</style>
    </div>
  );
};

export default EditDetail;