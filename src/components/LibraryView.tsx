import React, { useState } from "react";
import { HADITHS, STORIES_AND_ARTICLES } from "../data/library";
import { BookOpen, ChevronLeft, Search, BookmarkCheck, Heart, Share2, HelpCircle } from "lucide-react";
import { AppSettings, ProphetStory, Hadith } from "../types";

interface LibraryViewProps {
  settings: AppSettings;
  updateSettings: (s: Partial<AppSettings>) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({ settings, updateSettings }) => {
  const [activeTab, setActiveTab] = useState<'prophets' | 'stories' | 'articles' | 'hadiths'>("hadiths");
  const [searchQuery, setSearchQuery] = useState("");
  const [readingStory, setReadingStory] = useState<ProphetStory | null>(null);

  const fontSizeMode = settings.fontSize || "lg";

  // Hadith / story Arabic text size classes
  const libraryTextClass = {
    sm: "text-xs",
    md: "text-sm",
    lg: "text-base",
    xl: "text-lg",
  }[fontSizeMode];

  // Story detail reading text size classes (very large for long-form reading comfort)
  const detailTextClass = {
    sm: "text-sm leading-relaxed",
    md: "text-base leading-relaxed",
    lg: "text-lg leading-loose",
    xl: "text-xl leading-loose",
  }[fontSizeMode];

  // Filter lists
  const filteredStories = STORIES_AND_ARTICLES.filter(
    (s) =>
      s.category === activeTab &&
      (s.title.includes(searchQuery) || s.content.includes(searchQuery))
  );

  const filteredHadiths = HADITHS.filter(
    (h) =>
      h.title.includes(searchQuery) ||
      h.arabic.includes(searchQuery) ||
      h.narrator.includes(searchQuery)
  );

  const handleShareSim = (title: string) => {
    if (navigator.share) {
      navigator.share({
        title: title,
        text: `اقرأ هذا الموضوع الجميل في تطبيق نور المسلم`,
        url: window.location.href
      }).catch(console.error);
    } else {
      alert("تم نسخ عنوان الموضوع لمشاركته مع الأهل والأصدقاء!");
    }
  };

  return (
    <div className="w-full px-3 text-right max-w-md mx-auto" dir="rtl">
      {/* Header */}
      <div className="my-3 px-1">
        <h1 className="font-sans font-bold text-sm text-gray-100">المكتبة الإسلامية</h1>
        <p className="text-[9px] text-gray-400 font-sans">زاد معرفي وإيماني متكامل بدون إنترنت</p>
      </div>

      {/* Quick Font Size control */}
      <div className="flex justify-between items-center bg-[#0F1D1A]/40 px-3 py-1.5 rounded-lg border border-emerald-500/5 mb-3">
        <span className="text-[10px] text-gray-400 font-sans">حجم خط القراءة:</span>
        <div className="flex gap-1.5">
          {[
            { id: "sm", label: "صغير" },
            { id: "md", label: "متوسط" },
            { id: "lg", label: "كبير" },
            { id: "xl", label: "ضخم" }
          ].map((sz) => (
            <button
              key={sz.id}
              id={`library-font-${sz.id}`}
              onClick={() => updateSettings({ fontSize: sz.id as any })}
              className={`px-2 py-0.5 rounded text-[9px] font-sans border transition-all cursor-pointer ${
                (settings.fontSize || 'lg') === sz.id
                  ? "bg-amber-500/20 text-amber-400 border-amber-500/30 font-bold"
                  : "bg-[#091018] text-gray-400 border-transparent hover:border-emerald-500/10"
              }`}
            >
              {sz.label}
            </button>
          ))}
        </div>
      </div>

      {/* Categories Selector */}
      <div className="flex bg-[#091018] rounded-lg p-1 mb-3 border border-emerald-500/10 justify-around">
        <button
          id="lib-tab-hadiths"
          onClick={() => { setActiveTab("hadiths"); setSearchQuery(""); }}
          className={`px-1.5 py-1 rounded text-[9px] font-sans transition-all duration-300 w-full text-center ${
            activeTab === "hadiths" ? "bg-emerald-500/20 text-amber-400 border border-emerald-500/15" : "text-gray-400"
          }`}
        >
          أحاديث نبوية
        </button>
        <button
          id="lib-tab-prophets"
          onClick={() => { setActiveTab("prophets"); setSearchQuery(""); }}
          className={`px-1.5 py-1 rounded text-[9px] font-sans transition-all duration-300 w-full text-center ${
            activeTab === "prophets" ? "bg-emerald-500/20 text-amber-400 border border-emerald-500/15" : "text-gray-400"
          }`}
        >
          قصص الأنبياء
        </button>
        <button
          id="lib-tab-stories"
          onClick={() => { setActiveTab("stories"); setSearchQuery(""); }}
          className={`px-1.5 py-1 rounded text-[9px] font-sans transition-all duration-300 w-full text-center ${
            activeTab === "stories" ? "bg-emerald-500/20 text-amber-400 border border-emerald-500/15" : "text-gray-400"
          }`}
        >
          عبر وقصص
        </button>
        <button
          id="lib-tab-articles"
          onClick={() => { setActiveTab("articles"); setSearchQuery(""); }}
          className={`px-1.5 py-1 rounded text-[9px] font-sans transition-all duration-300 w-full text-center ${
            activeTab === "articles" ? "bg-emerald-500/20 text-amber-400 border border-emerald-500/15" : "text-gray-400"
          }`}
        >
          مقالات إيمانية
        </button>
      </div>

      {/* Search in library */}
      <div className="relative mb-3">
        <input
          id="library-search-input"
          type="text"
          placeholder="ابحث في محتويات المكتبة..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-[#091018] border border-emerald-500/10 rounded-lg py-2 px-3 pl-8 text-[10px] text-gray-200 placeholder-gray-500 focus:outline-none focus:border-amber-500/30 transition-all font-sans text-right"
        />
        <Search className="w-3 h-3 text-gray-500 absolute left-3 top-2.5" />
      </div>

      {/* Render Lists */}
      {activeTab === "hadiths" ? (
        // --- HADITH RENDER ---
        <div className="space-y-3">
          {filteredHadiths.map((hadith) => (
            <div
              key={hadith.id}
              className="p-3 rounded-lg bg-[#0F1D1A]/30 border border-emerald-500/5 hover:border-emerald-500/15 transition-all"
            >
              <div className="flex justify-between items-center border-b border-emerald-500/5 pb-1.5 mb-2">
                <span className="text-[10px] font-bold text-amber-400">{hadith.title}</span>
                <span className="text-[7px] text-gray-500 font-sans">{hadith.source}</span>
              </div>
              
              <p className="text-[8px] text-emerald-400 font-sans mb-1.5 leading-normal">
                عن {hadith.narrator}:
              </p>

              <p className={`font-serif text-gray-100 leading-relaxed text-justify mb-2 select-all ${libraryTextClass}`}>
                &ldquo;{hadith.arabic}&rdquo;
              </p>

              <div className="flex justify-end gap-2 border-t border-emerald-500/5 pt-1.5">
                <button
                  id={`share-hadith-${hadith.id}`}
                  onClick={() => handleShareSim(hadith.title)}
                  className="text-gray-500 hover:text-amber-400 p-0.5 transition-colors"
                >
                  <Share2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        // --- STORIES / ARTICLES CARD RENDER ---
        <div className="space-y-2">
          {filteredStories.map((story) => (
            <div
              key={story.id}
              onClick={() => setReadingStory(story)}
              className="p-2.5 rounded-lg bg-[#0F1D1A]/40 border border-emerald-500/5 hover:border-amber-500/20 transition-all cursor-pointer flex justify-between items-center"
            >
              <div>
                <span className="text-[10px] font-bold text-gray-200 block mb-0.5">{story.title}</span>
                <span className="text-[8px] text-gray-500 line-clamp-1 max-w-[260px]">
                  {story.content}
                </span>
              </div>

              <ChevronLeft className="w-3.5 h-3.5 text-gray-500" />
            </div>
          ))}

          {filteredStories.length === 0 && (
            <div className="text-center py-10 text-xs text-gray-500 font-sans">
              لا توجد نتائج بحث مطابقة في هذا التصنيف.
            </div>
          )}
        </div>
      )}

      {/* Dynamic Immersive Reader Modal */}
      {readingStory && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0B131F] border border-amber-500/20 rounded-xl p-4 max-w-sm w-full text-right shadow-2xl flex flex-col max-h-[85vh]">
            <div className="flex justify-between items-center border-b border-emerald-500/10 pb-2 mb-3 flex-shrink-0">
              <h3 className="text-xs font-bold text-amber-400">{readingStory.arabicTitle || readingStory.title}</h3>
              <button
                id="btn-close-reader"
                onClick={() => setReadingStory(null)}
                className="text-xs text-gray-400 hover:text-gray-200 font-sans"
              >
                إغلاق
              </button>
            </div>

            {/* Content scroller */}
            <div className="overflow-y-auto pr-1 flex-1 mb-3">
              <p className={`font-sans text-gray-200 text-justify whitespace-pre-line select-all ${detailTextClass}`}>
                {readingStory.content}
              </p>
            </div>

            {/* Bottom Actions inside modal */}
            <div className="border-t border-emerald-500/10 pt-2.5 flex justify-between items-center flex-shrink-0">
              <span className="text-[8px] text-gray-500 font-sans">نور المسلم • طالع وزد إيماناً</span>
              <button
                id="btn-share-modal-story"
                onClick={() => handleShareSim(readingStory.title)}
                className="flex items-center gap-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded px-2.5 py-1 text-[8px] font-sans hover:bg-emerald-500/20 transition-all"
              >
                <Share2 className="w-3 h-3" /> مشاركة الفائدة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default LibraryView;
