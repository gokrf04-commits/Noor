import React, { useState, useEffect } from "react";
import { AZKAR_DATA } from "../data/azkar";
import { useFirebase } from "./FirebaseProvider";
import { AppSettings, AzkarItem } from "../types";
import { Check, RotateCcw, Volume2, ShieldCheck, Award } from "lucide-react";

interface AzkarViewProps {
  settings: AppSettings;
  updateSettings: (s: Partial<AppSettings>) => void;
}

export const AzkarView: React.FC<AzkarViewProps> = ({ settings, updateSettings }) => {
  const { saveDailyWorship, getDailyWorship } = useFirebase();

  const fontSizeMode = settings.fontSize || "lg";

  // Azkar Arabic text size classes
  const azkarTextClass = {
    sm: "text-xs",
    md: "text-sm",
    lg: "text-base",
    xl: "text-xl",
  }[fontSizeMode];

  // Azkar explanation/benefit text size classes
  const benefitTextClass = {
    sm: "text-[7.5px]",
    md: "text-[8px]",
    lg: "text-[9px]",
    xl: "text-[10px]",
  }[fontSizeMode];

  const [activeTab, setActiveTab] = useState<'morning' | 'evening' | 'sleep' | 'prayer' | 'travel'>("morning");
  const [azkarList, setAzkarList] = useState<AzkarItem[]>([]);

  // Track progress local state
  const [progress, setProgress] = useState<{ [key: string]: number }>({});

  const todayStr = new Date().toISOString().split("T")[0];

  // Initialize and load
  useEffect(() => {
    // Deep clone data
    const list = AZKAR_DATA.map(item => ({ ...item }));
    setAzkarList(list);

    // Fetch daily worship state to see if they completed Morning/Evening
    const fetchProgress = async () => {
      try {
        const stored = localStorage.getItem(`azkar_progress_${todayStr}`);
        if (stored) {
          setProgress(JSON.parse(stored));
        } else {
          // Initialize empty
          const initialProgress: { [key: string]: number } = {};
          list.forEach(z => {
            initialProgress[z.id] = 0;
          });
          setProgress(initialProgress);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchProgress();
  }, [todayStr]);

  // Handle tap counter
  const handleTap = (item: AzkarItem) => {
    const currentVal = progress[item.id] || 0;
    if (currentVal >= item.count) return; // already completed

    const newVal = currentVal + 1;
    const updatedProgress = {
      ...progress,
      [item.id]: newVal
    };

    setProgress(updatedProgress);
    localStorage.setItem(`azkar_progress_${todayStr}`, JSON.stringify(updatedProgress));

    // Vibrate haptic feedback (standard API)
    if (navigator.vibrate) {
      navigator.vibrate(40);
    }

    // Check if this action completes the entire tab category of Azkar!
    const activeCategoryItems = azkarList.filter(z => z.category === activeTab);
    const allCompleted = activeCategoryItems.every(z => {
      const p = z.id === item.id ? newVal : (updatedProgress[z.id] || 0);
      return p >= z.count;
    });

    if (allCompleted) {
      // Log completion to daily worship
      if (activeTab === "morning") {
        saveDailyWorship(todayStr, { azkarCompleted: { morning: true, evening: false, sleep: false } });
      } else if (activeTab === "evening") {
        saveDailyWorship(todayStr, { azkarCompleted: { morning: false, evening: true, sleep: false } });
      } else if (activeTab === "sleep") {
        saveDailyWorship(todayStr, { azkarCompleted: { morning: false, evening: false, sleep: true } });
      }
    }
  };

  // Reset tab counts
  const resetCategory = () => {
    const updatedProgress = { ...progress };
    azkarList.filter(z => z.category === activeTab).forEach(z => {
      updatedProgress[z.id] = 0;
    });
    setProgress(updatedProgress);
    localStorage.setItem(`azkar_progress_${todayStr}`, JSON.stringify(updatedProgress));
  };

  // Speaks out the remembrance using SpeechSynthesis
  const speakText = (text: string) => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    if (synth.speaking) {
      synth.cancel();
      return;
    }
    const cleanText = text.replace(/[\u064B-\u065F]/g, ""); // strip diacritics for smoother tts voice
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = "ar-SA";
    synth.speak(utterance);
  };

  const filteredItems = azkarList.filter(item => item.category === activeTab);

  const tabs = [
    { id: "morning", label: "الصباح" },
    { id: "evening", label: "المساء" },
    { id: "sleep", label: "النوم" },
    { id: "prayer", label: "بعد الصلاة" },
    { id: "travel", label: "السفر" }
  ] as const;

  return (
    <div className="w-full px-3 text-right max-w-md mx-auto" dir="rtl">
      {/* Header */}
      <div className="my-3 px-1 flex justify-between items-center">
        <div>
          <h1 className="font-sans font-bold text-sm text-gray-100">الأذكار والأوراد</h1>
          <p className="text-[9px] text-gray-400 font-sans">حصن المسلم اليومي</p>
        </div>

        {/* Reset Category Button */}
        <button
          id="btn-reset-azkar"
          onClick={resetCategory}
          className="flex items-center gap-1 px-2 py-1 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 hover:bg-amber-500/20 transition-all text-[9px] font-sans"
        >
          <RotateCcw className="w-3 h-3" />
          <span>تصفير الفئة</span>
        </button>
      </div>

      {/* Quick Font Size control */}
      <div className="flex justify-between items-center bg-[#0F1D1A]/40 px-3 py-1.5 rounded-lg border border-emerald-500/5 mb-3">
        <span className="text-[10px] text-gray-400 font-sans">حجم خط الأذكار:</span>
        <div className="flex gap-1.5">
          {[
            { id: "sm", label: "صغير" },
            { id: "md", label: "متوسط" },
            { id: "lg", label: "كبير" },
            { id: "xl", label: "ضخم" }
          ].map((sz) => (
            <button
              key={sz.id}
              id={`azkar-font-${sz.id}`}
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

      {/* Tabs Selector */}
      <div className="flex bg-[#091018] rounded-lg p-1 mb-4 border border-emerald-500/10 justify-around">
        {tabs.map(tab => (
          <button
            key={tab.id}
            id={`azkar-tab-${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
            className={`px-1.5 py-1 rounded text-[10px] font-sans transition-all duration-300 w-full text-center ${
              activeTab === tab.id
                ? "bg-emerald-500/20 text-amber-400 border border-emerald-500/15"
                : "text-gray-400 hover:text-gray-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Azkar Scroller Container */}
      <div className="space-y-3">
        {filteredItems.map(item => {
          const countDone = progress[item.id] || 0;
          const isDone = countDone >= item.count;

          return (
            <div
              key={item.id}
              onClick={() => handleTap(item)}
              className={`p-3 rounded-lg border transition-all cursor-pointer relative select-none ${
                isDone
                  ? "bg-emerald-950/15 border-emerald-500/20 opacity-60"
                  : "bg-[#0F1D1A]/40 border-emerald-500/5 hover:border-emerald-500/15 active:bg-[#0D1C1B]/50"
              }`}
            >
              {/* Sound Reader Icon */}
              <button
                id={`speak-btn-${item.id}`}
                onClick={(e) => {
                  e.stopPropagation(); // prevent tapping count
                  speakText(item.text);
                }}
                className="absolute left-2.5 top-2.5 p-1 rounded bg-black/30 hover:bg-black/50 text-emerald-400 transition-colors"
                title="استمع إلى الذكر"
              >
                <Volume2 className="w-3 h-3 text-gray-400" />
              </button>

              {/* Zikr Arabic Text */}
              <p className={`font-serif ${azkarTextClass} text-gray-200 leading-relaxed mb-2.5 ml-6 pl-1 select-all`}>
                {item.text}
              </p>

              {/* Explanatory Benefit */}
              <div className="border-t border-emerald-500/5 pt-1.5 flex justify-between items-end gap-3">
                <p className={`text-gray-400 leading-normal italic font-sans flex-1 ${benefitTextClass}`}>
                  {item.benefit}
                </p>

                {/* Counter Pill */}
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <div className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border transition-all ${
                    isDone
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/25"
                      : "bg-[#091018] text-amber-400 border-amber-500/20"
                  }`}>
                    {countDone} / {item.count}
                  </div>

                  {isDone ? (
                    <span className="w-4 h-4 rounded-full bg-emerald-500 text-black flex items-center justify-center animate-bounce">
                      <Check className="w-2.5 h-2.5 stroke-[3px]" />
                    </span>
                  ) : (
                    <span className="text-[8px] text-emerald-400 font-sans block">انقر للتسبيح</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
export default AzkarView;
