import { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import { GetArticleById } from "../../../services/articles";
import { ArticleData } from "../../../interface/articles";
import {
  getFileTypeColor,
  getFileIcon,
  getFileName,
} from "../../../components/educate/admin/base";
import { useTranslation } from "react-i18next";

// Tiptap
import { EditorContent, useEditor } from "@tiptap/react";
import {
  readerExtensions,
  baseEditorProps,
  editorStyles,
} from "../../../components/educate/editor/editorConfig";
import { Download, ZoomOut,ZoomIn, Volume2, VolumeX } from "lucide-react";

const PreviewArticle = () => {
  const { t } = useTranslation(["preview_article", "db_content"]);
  const { articleId } = useParams();
  const [data, setData] = useState<ArticleData | null>(null);
  const [fontSize, setFontSize] = useState(16);
  const [isPlaying, setIsPlaying] = useState(false);
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null);

  const editor = useEditor({
    extensions: readerExtensions,
    content: "",
    editable: false,
    editorProps: {
      ...baseEditorProps,
      attributes: {
        ...baseEditorProps.attributes,
        class:
          "prose prose-base max-w-none p-4 focus:outline-none reader-content",
      },
    },
  });

  useEffect(() => {
    const fetchArticle = async () => {
      if (!articleId) return;
      try {
        const res = await GetArticleById(articleId);
        setData(res.data);

        if (editor && res.data.contents) {
          setTimeout(() => {
            editor.commands.setContent(res.data.contents);
          }, 100);
        }
      } catch (err) {
        console.error(t("error_loading"), err);
      }
    };

    fetchArticle();
  }, [articleId, editor, t]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.speechSynthesis.onvoiceschanged = () => {};
    }
    // Clean up speech synthesis when component unmounts
    return () => {
      if (speechRef.current && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSpeak = () => {
    const synth = window.speechSynthesis;
    if (synth.speaking) {
      synth.cancel();
      setIsPlaying(false);
      return;
    }

    if (!data?.contents) return;

    const utterance = new SpeechSynthesisUtterance(
      data.contents.replace(/<[^>]+>/g, " ")
    );

    const voiceToUse = synth
      .getVoices()
      .find(
        (voice) =>
          voice.name ===
          "Microsoft Niwat Online (Natural) - Thai (Thailand)"
      );

    if (voiceToUse) {
      utterance.voice = voiceToUse;
    } else {
      console.warn(t("voice_not_found_warning"));
      utterance.lang = "th-TH";
    }

    utterance.rate = 0.8;
    utterance.pitch = 1.2;
    utterance.onstart = () => setIsPlaying(true);
    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);

    speechRef.current = utterance;
    synth.speak(utterance);
  };

  const increaseFont = () => setFontSize((prev) => Math.min(prev + 2, 30));
  const decreaseFont = () => setFontSize((prev) => Math.max(prev - 2, 12));

  return (
    <>
      <div className="flex flex-col md:flex-row w-full">
        <div className="bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-100 min-h-screen py-6 md:px-16 w-full">
          {/* Content Box */}
          <div className="bg-white dark:bg-gray-800 shadow-lg sm:rounded-2xl p-6 md:p-10 transition-colors duration-300">
            {/* Top Controls */}
            <div className="flex justify-end gap-3 mb-6 flex-wrap">
              <button
                className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-sm px-4 py-2 rounded-lg transition-all duration-200 flex items-center gap-2"
                onClick={decreaseFont}
              >
                <ZoomOut className="w-4 h-4" />
                <span className="hidden sm:inline">{t("font_size_decrease")}</span>
              </button>
              <button
                className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-sm px-4 py-2 rounded-lg transition-all duration-200 flex items-center gap-2"
                onClick={increaseFont}
              >
                <ZoomIn className="w-4 h-4" />
                <span className="hidden sm:inline">{t("font_size_increase")}</span>
              </button>
              <button
                className="bg-blue-500 hover:bg-blue-600 text-white text-sm px-4 py-2 rounded-lg flex items-center gap-2 transition-all duration-200 hover:shadow-md"
                onClick={handleSpeak}
              >
                {isPlaying ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">
                  {isPlaying ? t("speak_stop") : t("speak_start")}
                </span>
              </button>
            </div>

            {/* Title */}
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold mb-6 break-words text-gray-900 dark:text-white leading-tight">
              {data?.title || t("loading")}
            </h1>

            {/* Meta Info */}
            <div className="text-sm text-gray-500 dark:text-gray-400 mb-6">
              <div className="flex flex-wrap items-center gap-1 mb-3">
                <span>{t("meta_written_by")}</span>
                <span className="font-medium text-gray-700 dark:text-gray-200">
                  {data?.User?.user_name}
                </span>
                <span>•</span>
                <span>{data?.views_count?.toLocaleString()} {t("meta_views")}</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {data?.Tags?.map((tag) => (
                  <span
                    key={tag.ID}
                    className="inline-flex items-center text-xs sm:text-sm font-medium px-2 sm:px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-700 transition-colors duration-200 hover:bg-emerald-200 dark:hover:bg-emerald-800 max-w-full"
                  >
                    <span className="truncate">{t(`db_content:${tag.tag_key}`, tag.name)}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Contents */}
            <div
              className="reader-wrapper"
              style={{ fontSize: `${fontSize}px` }}
            >
              {editor && <EditorContent editor={editor} />}
            </div>
          </div>

          {/* Files */}
          {(data?.Files?.length ?? 0) > 0 && (
            <div className="mt-6 bg-white dark:bg-gray-800 shadow-lg rounded-2xl p-6 transition-colors duration-300">
              <h3 className="text-lg sm:text-xl font-semibold mb-4 text-gray-900 dark:text-white flex items-center gap-2">
                <Download className="w-5 h-5" />
                {t("attachments_title")}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {data?.Files?.map((file) => (
                  <a
                    key={file.ID}
                    href={file.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`group flex items-center gap-3 p-4 rounded-xl border-2 transition-all duration-200 hover:shadow-md transform hover:-translate-y-1 ${getFileTypeColor(
                      file.file_url ?? ""
                    )} dark:bg-gray-700 dark:border-gray-600 dark:hover:bg-gray-600`}
                  >
                    {getFileIcon(file.file_url ?? "")}
                    <span className="flex-1 min-w-0">
                      <span className="block font-medium text-gray-800 dark:text-gray-200 truncate">
                        {getFileName(file.file_url?.toString())}
                      </span>
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Apply enhanced editor styles */}
      <style>{`
        ${editorStyles}
      `}</style>
    </>
  );
};

export default PreviewArticle;
