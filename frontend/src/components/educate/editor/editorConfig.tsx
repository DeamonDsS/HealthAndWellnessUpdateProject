import React, { useEffect, useRef, useState } from "react";
import { NodeViewWrapper } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextStyle from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import Link from "@tiptap/extension-link";
import Heading from "@tiptap/extension-heading";
import Underline from "@tiptap/extension-underline";
import Youtube from "@tiptap/extension-youtube";
import { NodeViewProps } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";

// Type definitions for better TypeScript support
interface ImageAttributes {
  src?: string;
  alt?: string;
  width?: number | string;
  alignment?: string;
  [key: string]: any;
}

interface HTMLAttributes {
  [key: string]: any;
}

// Resizable Image component for editing
const ResizableImageView = ({ node, updateAttributes }: NodeViewProps) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const [resizing, setResizing] = useState(false);
  const [width, setWidth] = useState(node.attrs.width || 300);
  const [alignment, setAlignment] = useState(node.attrs.alignment || "left");
  const [startX, setStartX] = useState(0);
  const [startWidth, setStartWidth] = useState(0);

  const startResize = (e: React.MouseEvent) => {
    if (imageRef.current) {
      setResizing(true);
      setStartX(e.clientX);
      setStartWidth(
        typeof width === "number" ? width : parseInt(width as string) || 300
      );
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const handleAlignmentChange = (newAlignment: string) => {
    setAlignment(newAlignment);
    updateAttributes({ alignment: newAlignment });
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!resizing) return;
      e.preventDefault();

      const newWidth = startWidth + (e.clientX - startX);
      if (newWidth > 50 && newWidth <= 800) {
        setWidth(newWidth);
        // อัปเดตทันทีระหว่าง resize
        updateAttributes({ width: newWidth });
      }
    };

    const handleMouseUp = () => {
      if (resizing) {
        setResizing(false);
        // บันทึกขนาดสุดท้าย
        updateAttributes({
          width:
            typeof width === "number"
              ? width
              : parseInt(width as string) || 300,
          alignment: alignment,
        });
      }
    };

    if (resizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "se-resize";
      document.body.style.userSelect = "none";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      if (resizing) {
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      }
    };
  }, [resizing, startX, startWidth, updateAttributes, width, alignment]);

  // อัปเดต width จาก node attributes
  useEffect(() => {
    if (node.attrs.width && node.attrs.width !== width) {
      setWidth(node.attrs.width);
    }
    if (node.attrs.alignment && node.attrs.alignment !== alignment) {
      setAlignment(node.attrs.alignment);
    }
  }, [node.attrs.width, node.attrs.alignment]);

  const getWrapperStyle = (): React.CSSProperties => {
    const baseStyle: React.CSSProperties = {
      position: "relative",
      display: "inline-block",
      margin: "0.5rem",
      maxWidth: "100%",
    };

    switch (alignment) {
      case "center":
        return {
          ...baseStyle,
          display: "block",
          textAlign: "center",
          margin: "1rem auto",
        };
      case "right":
        return {
          ...baseStyle,
          float: "right",
          marginLeft: "1rem",
        };
      case "left":
      default:
        return {
          ...baseStyle,
          float: "left",
          marginRight: "1rem",
        };
    }
  };

  return (
    <NodeViewWrapper className="resizable-image-wrapper">
      <div ref={wrapperRef} style={getWrapperStyle()}>
        {/* Alignment controls */}
        <div className="alignment-controls">
          <button
            onClick={() => handleAlignmentChange("left")}
            className={`px-2 py-1 text-xs rounded ${
              alignment === "left" ? "bg-blue-500 text-white" : "bg-gray-200"
            }`}
            title="Align Left"
          >
            L
          </button>
          <button
            onClick={() => handleAlignmentChange("center")}
            className={`px-2 py-1 text-xs rounded ${
              alignment === "center" ? "bg-blue-500 text-white" : "bg-gray-200"
            }`}
            title="Align Center"
          >
            C
          </button>
          <button
            onClick={() => handleAlignmentChange("right")}
            className={`px-2 py-1 text-xs rounded ${
              alignment === "right" ? "bg-blue-500 text-white" : "bg-gray-200"
            }`}
            title="Align Right"
          >
            R
          </button>
        </div>

        <img
          ref={imageRef}
          src={node.attrs.src}
          alt={node.attrs.alt || ""}
          style={{
            width: typeof width === "number" ? `${width}px` : width,
            maxWidth: "100%",
            height: "auto",
            display: "block",
          }}
          className="rounded-lg"
          draggable={false}
        />

        {/* Resize handle */}
        <div
          className="resize-handle"
          onMouseDown={startResize}
          title="Drag to resize"
        />
      </div>
    </NodeViewWrapper>
  );
};

// Display Image component for reading
const DisplayImageView = ({ node }: NodeViewProps) => {
  const alignment = node.attrs.alignment || "left";

  const getWrapperStyle = (): React.CSSProperties => {
    const baseStyle: React.CSSProperties = {
      margin: "1rem 0",
      maxWidth: "100%",
    };

    switch (alignment) {
      case "center":
        return {
          ...baseStyle,
          display: "block",
          textAlign: "center",
        };
      case "right":
        return {
          ...baseStyle,
          display: "block",
          textAlign: "right",
        };
      case "left":
      default:
        return {
          ...baseStyle,
          display: "block",
          textAlign: "left",
        };
    }
  };

  return (
    <NodeViewWrapper
      className="display-image-wrapper"
      style={getWrapperStyle()}
    >
      <img
        src={node.attrs.src}
        alt={node.attrs.alt || ""}
        style={{
          width: node.attrs.width
            ? typeof node.attrs.width === "number"
              ? `${node.attrs.width}px`
              : node.attrs.width
            : "auto",
          maxWidth: "100%",
          height: "auto",
          display: "inline-block",
        }}
        className="rounded-lg"
      />
    </NodeViewWrapper>
  );
};

// YouTube component for both editing and reading
const StandardYoutubeView = ({ node }: NodeViewProps) => {
  return (
    <NodeViewWrapper className="youtube-wrapper my-4">
      <div className="youtube-embed mx-auto">
        <div className="relative w-full" style={{ aspectRatio: "16 / 9" }}>
          <iframe
            src={node.attrs.src}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="absolute top-0 left-0 w-full h-full rounded-lg"
          />
        </div>
      </div>
    </NodeViewWrapper>
  );
};

// Configure Image extension for editing (with resize)
export const EditableImage = Image.extend({
  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageView);
  },
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: 300,
        parseHTML: (element: HTMLElement) => {
          const width = element.getAttribute("width") || element.style.width;
          return width ? parseInt(width) : 300;
        },
        renderHTML: (attributes: ImageAttributes): HTMLAttributes => {
          if (!attributes.width) return {};
          return {
            width: attributes.width,
            style: `width: ${attributes.width}px`,
          };
        },
      },
      alignment: {
        default: "left",
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("data-alignment") || "left",
        renderHTML: (attributes: ImageAttributes): HTMLAttributes => {
          if (!attributes.alignment) return {};
          return { "data-alignment": attributes.alignment };
        },
      },
    };
  },
}).configure({
  inline: false,
  allowBase64: true,
  HTMLAttributes: {
    class: "resizable-image",
  },
});

// Configure Image extension for display only
export const DisplayImage = Image.extend({
  addNodeView() {
    return ReactNodeViewRenderer(DisplayImageView);
  },
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: 300,
        parseHTML: (element: HTMLElement) => {
          const width = element.getAttribute("width") || element.style.width;
          return width ? parseInt(width) : 300;
        },
        renderHTML: (attributes: ImageAttributes): HTMLAttributes => {
          if (!attributes.width) return {};
          return {
            width: attributes.width,
            style: `width: ${attributes.width}px`,
          };
        },
      },
      alignment: {
        default: "left",
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("data-alignment") || "left",
        renderHTML: (attributes: ImageAttributes): HTMLAttributes => {
          if (!attributes.alignment) return {};
          return { "data-alignment": attributes.alignment };
        },
      },
    };
  },
}).configure({
  inline: false,
  allowBase64: true,
  HTMLAttributes: {
    class: "display-image",
  },
});

// Configure YouTube extension (same for both)
export const CustomYoutube = Youtube.extend({
  addNodeView() {
    return ReactNodeViewRenderer(StandardYoutubeView);
  },
});

// Base extensions used by both editor and reader
export const baseExtensions = [
  StarterKit, // ใช้ default configuration ของ TipTap
  TextStyle,
  Color,
  Highlight.configure({
    multicolor: true,
  }),
  Link.configure({
    openOnClick: false,
  }),
  Heading.configure({
    levels: [1, 2, 3],
  }),
  Underline,
  TextAlign.configure({
    types: ["heading", "paragraph"],
  }),
  CustomYoutube,
];

// Extensions for editing (with resizable images)
export const editorExtensions = [...baseExtensions, EditableImage];

// Extensions for reading (with display images and clickable links)
// ปัญหาหลัก: readerExtensions ใช้ StarterKit แบบไม่มีการกำหนดค่า
// ซึ่งอาจทำให้ extensions บางตัวไม่ทำงานในโหมดอ่าน
export const readerExtensions = [
  StarterKit.configure({
    // ปิด history เพื่อไม่ให้มีปัญหาในโหมดอ่าน
    history: false,
    // เปิดใช้งาน extensions ที่จำเป็นสำหรับการแสดงผล
    // StarterKit รวม: Document, Paragraph, Text, Bold, Italic, Strike, Code, 
    // CodeBlock, Blockquote, BulletList, OrderedList, ListItem, HardBreak, Heading, HorizontalRule
  }),
  TextStyle,
  Color,
  Highlight.configure({
    multicolor: true,
  }),
  Link.configure({
    openOnClick: false,
  }),
  Heading.configure({
    levels: [1, 2, 3],
  }),
  Underline,
  TextAlign.configure({
    types: ["heading", "paragraph"],
  }),
  DisplayImage, // เพิ่ม DisplayImage สำหรับการแสดงผลรูปภาพ
  CustomYoutube, // เพิ่ม CustomYoutube สำหรับการแสดงผลวิดีโอ
];

// Common editor props
export const baseEditorProps = {
  attributes: {
    class: "prose prose-base max-w-none p-4 min-h-[250px] focus:outline-none",
  },
};

// Editor props for editing mode
export const editingEditorProps = {
  ...baseEditorProps,
  handlePaste: (view: any, event: ClipboardEvent) => {
    const text = event.clipboardData?.getData("text/plain") || "";

    // Check if it\'s a YouTube URL
    if (isYoutubeUrl(text)) {
      event.preventDefault();
      const videoId = extractYoutubeId(text);
      if (videoId) {
        const embedUrl = `https://www.youtube.com/embed/${videoId}`;
        // Access editor through view
        const { state, dispatch } = view;
        const { tr } = state;
        const youtubeNode = state.schema.nodes.youtube.create({
          src: embedUrl,
        } );
        const transaction = tr.replaceSelectionWith(youtubeNode);
        dispatch(transaction);
        return true;
      }
    }
    return false;
  },
};

// Utility functions
export const isYoutubeUrl = (url: string): boolean => {
  return /youtu\.be|youtube\.com\/(watch\?v=|embed\/)/.test(url);
};

export const extractYoutubeId = (url: string): string | null => {
  const regExp =
    /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
};


export const editorStyles = `
  .editor-content {
    min-height: 200px;
    max-height: 500px;
    overflow-y: auto;
    padding: 12px 16px;
    font-size: 14px;
    line-height: 1.6;
    color: #1f2937;
    background-color: #ffffff;
  }

  /* Dark mode styles */
  .dark .editor-content {
    color: #f3f4f6;
    background-color: #1f2937;
  }

  .editor-content .ProseMirror {
    outline: none;
    min-height: 180px;
    color: #1f2937;
    background-color: transparent;
  }

  .dark .editor-content .ProseMirror {
    color: #f3f4f6;
  }

  /* Text styles */
  .editor-content p {
    margin: 0 0 8px 0;
    color: inherit;
  }

  .editor-content p:last-child {
    margin-bottom: 0;
  }

  /* Heading styles - light mode */
  .editor-content h1 {
    font-size: 2em;
    font-weight: bold;
    margin: 16px 0 8px 0;
    color: #111827;
    line-height: 1.2;
  }

  .editor-content h2 {
    font-size: 1.5em;
    font-weight: bold;
    margin: 14px 0 6px 0;
    color: #111827;
    line-height: 1.3;
  }

  .editor-content h3 {
    font-size: 1.25em;
    font-weight: bold;
    margin: 12px 0 6px 0;
    color: #111827;
    line-height: 1.4;
  }

  /* Heading styles - dark mode */
  .dark .editor-content h1 {
    color: #f9fafb;
  }

  .dark .editor-content h2 {
    color: #f9fafb;
  }

  .dark .editor-content h3 {
    color: #f9fafb;
  }

  /* List styles - light mode */
  .editor-content ul,
  .editor-content ol {
    padding-left: 24px;
    margin: 8px 0;
    color: #374151;
  }

  .editor-content li {
    margin: 4px 0;
    color: inherit;
  }

  /* List styles - dark mode */
  .dark .editor-content ul,
  .dark .editor-content ol {
    color: #d1d5db;
  }

  .dark .editor-content li {
    color: #d1d5db;
  }

  /* Blockquote styles - light mode */
  .editor-content blockquote {
    border-left: 4px solid #d1d5db;
    padding-left: 16px;
    margin: 16px 0;
    font-style: italic;
    color: #6b7280;
    background-color: #f9fafb;
    padding: 12px 16px;
    border-radius: 4px;
  }

  /* Blockquote styles - dark mode */
  .dark .editor-content blockquote {
    border-left-color: #4b5563;
    color: #9ca3af;
    background-color: #374151;
  }

  /* Code styles - light mode */
  .editor-content code {
    background-color: #f3f4f6;
    color: #dc2626;
    padding: 2px 6px;
    border-radius: 3px;
    font-family: \'Courier New\', monospace;
    font-size: 0.9em;
  }

  /* Code styles - dark mode */
  .dark .editor-content code {
    background-color: #374151;
    color: #fca5a5;
  }

  /* Code block styles - light mode */
  .editor-content pre {
    background-color: #f3f4f6;
    color: #1f2937;
    padding: 16px;
    border-radius: 6px;
    margin: 16px 0;
    overflow-x: auto;
    font-family: \'Courier New\', monospace;
    font-size: 0.9em;
    line-height: 1.4;
    border: 1px solid #d1d5db;
  }

  .editor-content pre code {
    background-color: transparent;
    color: inherit;
    padding: 0;
    border-radius: 0;
    border: none;
  }

  /* Code block styles - dark mode */
  .dark .editor-content pre {
    background-color: #111827;
    color: #f9fafb;
    border-color: #374151;
  }

  /* Image styles */
  .editor-content img {
    max-width: 100%;
    height: auto;
    border-radius: 6px;
    margin: 12px 0;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  .dark .editor-content img {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  }

  /* YouTube video styles */
  .editor-content iframe {
    width: 100%;
    height: 315px;
    border: none;
    border-radius: 6px;
    margin: 12px 0;
  }

  /* Link styles - light mode */
  .editor-content a {
    color: #2563eb;
    text-decoration: underline;
  }

  .editor-content a:hover {
    color: #1d4ed8;
  }

  /* Link styles - dark mode */
  .dark .editor-content a {
    color: #60a5fa;
  }

  .dark .editor-content a:hover {
    color: #93c5fd;
  }

  /* Strong/Bold text */
  .editor-content strong {
    font-weight: bold;
    color: inherit;
  }

  /* Italic text */
  .editor-content em {
    font-style: italic;
    color: inherit;
  }

  /* Underline text */
  .editor-content u {
    text-decoration: underline;
    color: inherit;
  }

  /* Highlight styles remain as set by the color picker */
  .editor-content mark {
    border-radius: 2px;
    padding: 1px 2px;
  }

  /* Text alignment */
  .editor-content .text-left {
    text-align: left;
  }

  .editor-content .text-center {
    text-align: center;
  }

  .editor-content .text-right {
    text-align: right;
  }

  .editor-content .text-justify {
    text-align: justify;
  }

  /* Focus styles for better visibility in dark mode */
  .editor-content .ProseMirror-focused {
    outline: 2px solid transparent;
    outline-offset: 2px;
  }

  /* Selection styles */
  .editor-content .ProseMirror ::selection {
    background-color: #3b82f6;
    color: white;
  }

  .dark .editor-content .ProseMirror ::selection {
    background-color: #60a5fa;
    color: #111827;
  }

  /* Placeholder text - light mode */
  .editor-content .ProseMirror p.is-editor-empty:first-child::before {
    content: attr(data-placeholder);
    float: left;
    color: #9ca3af;
    pointer-events: none;
    height: 0;
  }

  /* Placeholder text - dark mode */
  .dark .editor-content .ProseMirror p.is-editor-empty:first-child::before {
    color: #6b7280;
  }

  /* Table styles if needed - light mode */
  .editor-content table {
    border-collapse: collapse;
    width: 100%;
    margin: 16px 0;
    background-color: white;
  }

  .editor-content table td,
  .editor-content table th {
    border: 1px solid #d1d5db;
    padding: 8px 12px;
    text-align: left;
  }

  .editor-content table th {
    background-color: #f3f4f6;
    font-weight: bold;
  }

  /* Table styles - dark mode */
  .dark .editor-content table {
    background-color: #374151;
  }

  .dark .editor-content table td,
  .dark .editor-content table th {
    border-color: #4b5563;
    color: #f3f4f6;
  }

  .dark .editor-content table th {
    background-color: #4b5563;
  }

  /* Horizontal rule */
  .editor-content hr {
    border: none;
    height: 2px;
    background-color: #e5e7eb;
    margin: 24px 0;
  }

  .dark .editor-content hr {
    background-color: #4b5563;
  }

  /* Scrollbar styles for editor content */
  .editor-content::-webkit-scrollbar {
    width: 8px;
  }

  .editor-content::-webkit-scrollbar-track {
    background: #f3f4f6;
    border-radius: 4px;
  }

  .editor-content::-webkit-scrollbar-thumb {
    background: #d1d5db;
    border-radius: 4px;
  }

  .editor-content::-webkit-scrollbar-thumb:hover {
    background: #9ca3af;
  }

  /* Dark mode scrollbar */
  .dark .editor-content::-webkit-scrollbar-track {
    background: #374151;
  }

  .dark .editor-content::-webkit-scrollbar-thumb {
    background: #6b7280;
  }

  .dark .editor-content::-webkit-scrollbar-thumb:hover {
    background: #9ca3af;
  }

  /* เพิ่ม CSS สำหรับ reader-content เพื่อให้แสดงผลได้ดีขึ้น */
  .reader-content .ProseMirror {
    outline: none !important;
  }

  /* ปรับปรุง CSS สำหรับ reader-wrapper */
  .reader-wrapper {
    line-height: 1.7;
  }

  .reader-wrapper .ProseMirror {
    padding: 0;
    margin: 0;
  }

  /* ปรับปรุงการแสดงผลของ blockquote ใน reader */
  .reader-wrapper blockquote {
    border-left: 4px solid #3b82f6;
    padding-left: 20px;
    margin: 20px 0;
    font-style: italic;
    color: #6b7280;
    background-color: #f8fafc;
    padding: 16px 20px;
    border-radius: 8px;
  }

  .dark .reader-wrapper blockquote {
    border-left-color: #60a5fa;
    color: #9ca3af;
    background-color: #1e293b;
  }

  /* ปรับปรุงการแสดงผลของ code block ใน reader */
  .reader-wrapper pre {
    background-color: #f1f5f9;
    color: #334155;
    padding: 20px;
    border-radius: 8px;
    margin: 20px 0;
    overflow-x: auto;
    font-family: \'Monaco\', \'Menlo\', \'Ubuntu Mono\', monospace;
    font-size: 0.9em;
    line-height: 1.5;
    border: 1px solid #e2e8f0;
  }

  .dark .reader-wrapper pre {
    background-color: #0f172a;
    color: #f1f5f9;
    border-color: #334155;
  }

  /* ปรับปรุงการแสดงผลของ inline code ใน reader */
  .reader-wrapper code {
    background-color: #f1f5f9;
    color: #e11d48;
    padding: 3px 8px;
    border-radius: 4px;
    font-family: \'Monaco\', \'Menlo\', \'Ubuntu Mono\', monospace;
    font-size: 0.9em;
  }

  .dark .reader-wrapper code {
    background-color: #1e293b;
    color: #fb7185;
  }

  /* ปรับปรุงการแสดงผลของ list ใน reader */
  .reader-wrapper ul,
  .reader-wrapper ol {
    padding-left: 28px;
    margin: 16px 0;
  }

  .reader-wrapper li {
    margin: 8px 0;
    line-height: 1.6;
  }

  .reader-wrapper ul li {
    list-style-type: disc;
  }

  .reader-wrapper ol li {
    list-style-type: decimal;
  }

  /* ปรับปรุงการแสดงผลของ nested lists */
  .reader-wrapper ul ul,
  .reader-wrapper ol ol,
  .reader-wrapper ul ol,
  .reader-wrapper ol ul {
    margin: 8px 0;
    padding-left: 24px;
  }

  .reader-wrapper ul ul li {
    list-style-type: circle;
  }

  .reader-wrapper ul ul ul li {
    list-style-type: square;
  }
`;

export default {
  editorExtensions,
  readerExtensions,
  baseEditorProps,
  editingEditorProps,
  editorStyles,
  isYoutubeUrl,
  extractYoutubeId,
};
