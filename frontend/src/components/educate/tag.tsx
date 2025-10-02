import { useState } from "react";

const availableTags = ["สุขภาพ", "นอนหลับ", "อาหาร", "ออกกำลังกาย"];

const TagInputBox = () => {
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState("");

  const addTag = (tag: string) => {
    const trimmed = tag.trim();
    if (trimmed && !selectedTags.includes(trimmed)) {
      setSelectedTags([...selectedTags, trimmed]);
    }
    setInputValue("");
  };

  const removeTag = (tagToRemove: string) => {
    setSelectedTags(selectedTags.filter((tag) => tag !== tagToRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(inputValue);
    }
  };

  const handleSearch = () => {
    console.log("ค้นหาแท็ก:", selectedTags);
  };

  return (
    <div className="max-w-xl mx-auto space-y-4 p-4">
      <label className="block text-gray-700 font-semibold">ค้นหาแท็ก</label>

      {/* กล่องแท็ก */}
      <div className="border border-gray-300 rounded-lg px-3 py-2 flex flex-wrap gap-2 focus-within:border-blue-500 transition">
        {selectedTags.map((tag) => (
          <div
            key={tag}
            className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm flex items-center gap-1"
          >
            {tag}
            <button
              onClick={() => removeTag(tag)}
              className="text-blue-500 hover:text-red-500 transition text-xs"
            >
              ✕
            </button>
          </div>
        ))}
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="พิมพ์แท็กแล้วกด Enter"
          className="flex-1 min-w-[120px] border-none outline-none text-sm bg-transparent"
        />
      </div>

      {/* แนะนำแท็ก */}
      <div className="flex flex-wrap gap-2">
        {availableTags.map((tag) => (
          <button
            key={tag}
            onClick={() => addTag(tag)}
            className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-full text-sm transition"
          >
            {tag}
          </button>
        ))}
      </div>

      {/* ปุ่มค้นหา */}
      <button
        onClick={handleSearch}
        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md transition"
      >
        🔍 ค้นหา
      </button>
    </div>
  );
};

export default TagInputBox;
