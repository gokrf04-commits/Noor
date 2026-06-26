import React, { useState, useEffect, useRef } from "react";
import { QURAN_INDEX, OFFLINE_SURAHS, RECITERS, getVerseAudioUrl } from "../data/quranIndex";
import { useFirebase } from "./FirebaseProvider";
import { AppSettings, Bookmark, Surah, Verse } from "../types";
import { Search, Play, Pause, Bookmark as BookmarkIcon, BookOpen, ChevronLeft, Volume2, Globe, Heart, Loader2 } from "lucide-react";

interface QuranViewProps {
  settings: AppSettings;
  updateSettings: (s: Partial<AppSettings>) => void;
}

export const QuranView: React.FC<QuranViewProps> = ({ settings, updateSettings }) => {
  const { getBookmarks, addBookmark, removeBookmark } = useFirebase();

  // Navigation and Selection
  const [selectedSurahNum, setSelectedSurahNum] = useState<number | null>(null);
  const [currentSurah, setCurrentSurah] = useState<Surah | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [surahLoading, setSurahLoading] = useState(false);

  // Audio Player states
  const [selectedReciter, setSelectedReciter] = useState(RECITERS[0]); // Alafasy default
  const [playingVerse, setPlayingVerse] = useState<number | null>(null); // Verse number in Surah
  const [audioLoading, setAudioLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Bookmarks state
  const [savedBookmarks, setSavedBookmarks] = useState<Bookmark[]>([]);
  const [activeTafsir, setActiveTafsir] = useState<Verse | null>(null);

  const fontSizeMode = settings.fontSize || "lg";

  // Quran verse Arabic text sizes
  const arabicTextClass = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-lg",
    xl: "text-2xl",
  }[fontSizeMode];

  // Quran translation text sizes
  const translationTextClass = {
    sm: "text-[9px]",
    md: "text-[10px]",
    lg: "text-[11px]",
    xl: "text-xs",
  }[fontSizeMode];

  // Tafsir text sizes
  const tafsirTextClass = {
    sm: "text-[9px]",
    md: "text-[10px]",
    lg: "text-xs",
    xl: "text-sm",
  }[fontSizeMode];

  // Fetch bookmarks
  const refreshBookmarks = async () => {
    try {
      const b = await getBookmarks();
      setSavedBookmarks(b);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    refreshBookmarks();
  }, []);

  // Filter Surahs based on search
  const filteredSurahs = QURAN_INDEX.filter(
    (s) =>
      s.name.includes(searchQuery) ||
      s.englishName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.number.toString() === searchQuery
  );

  // Load selected Surah (checking Offline Cache first)
  const loadSurah = async (num: number) => {
    setSelectedSurahNum(num);
    setSurahLoading(true);
    setPlayingVerse(null);

    if (audioRef.current) {
      audioRef.current.pause();
    }

    // 1. Check offline static
    if (OFFLINE_SURAHS[num]) {
      setCurrentSurah(OFFLINE_SURAHS[num]);
      setSurahLoading(false);
      return;
    }

    // 2. Check localstorage cache
    const cached = localStorage.getItem(`quran_surah_${num}`);
    if (cached) {
      setCurrentSurah(JSON.parse(cached));
      setSurahLoading(false);
      return;
    }

    // 3. Dynamic load from AlQuran Cloud API and cache
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/surah/${num}/ar.alafasy`);
      const dataAr = await res.json();
      
      const resEn = await fetch(`https://api.alquran.cloud/v1/surah/${num}/en.sahih`);
      const dataEn = await resEn.json();

      if (dataAr?.data && dataEn?.data) {
        const fullSurah: Surah = {
          number: num,
          name: dataAr.data.name,
          englishName: dataAr.data.englishName,
          englishNameTranslation: dataAr.data.englishNameTranslation,
          revelationType: dataAr.data.revelationType,
          numberOfAyahs: dataAr.data.numberOfAyahs,
          ayahs: dataAr.data.ayahs.map((ayah: any, index: number) => ({
            number: ayah.number,
            text: ayah.text,
            translation: dataEn.data.ayahs[index]?.text || "",
            numberInSurah: ayah.numberInSurah,
            juz: ayah.juz,
            tafsir: "لم يتم تنزيل التفسير التفصيلي لهذا الجزء بعد، يمكنك تصفح التراجم المصاحبة باللغتين.",
          })),
        };

        // Cache permanently in localStorage
        localStorage.setItem(`quran_surah_${num}`, JSON.stringify(fullSurah));
        setCurrentSurah(fullSurah);
      }
    } catch (err) {
      console.error("Error fetching Surah data from cloud:", err);
      // Fallback
      alert("يتطلب تنزيل السورة الاتصال بالإنترنت للمرة الأولى.");
    } finally {
      setSurahLoading(false);
    }
  };

  // Toggle play audio for a verse
  const playVerseAudio = (verse: Verse) => {
    if (!currentSurah) return;

    if (playingVerse === verse.numberInSurah) {
      if (audioRef.current) {
        if (audioRef.current.paused) {
          audioRef.current.play();
        } else {
          audioRef.current.pause();
          setPlayingVerse(null);
        }
      }
      return;
    }

    setAudioLoading(true);
    if (audioRef.current) {
      audioRef.current.pause();
    }

    const audioUrl = getVerseAudioUrl(currentSurah.number, verse.numberInSurah, selectedReciter.srcSub);
    const audio = new Audio(audioUrl);
    audioRef.current = audio;

    audio.oncanplaythrough = () => {
      setAudioLoading(false);
      setPlayingVerse(verse.numberInSurah);
      audio.play();
    };

    audio.onended = () => {
      // Auto advance to next verse in the Surah
      const nextIndex = currentSurah.ayahs.findIndex((v) => v.numberInSurah === verse.numberInSurah) + 1;
      if (nextIndex < currentSurah.ayahs.length) {
        playVerseAudio(currentSurah.ayahs[nextIndex]);
      } else {
        setPlayingVerse(null);
      }
    };

    audio.onerror = () => {
      setAudioLoading(false);
      setPlayingVerse(null);
      alert("تعذر تشغيل الصوت، تأكد من اتصال الإنترنت.");
    };
  };

  // Toggle bookmark
  const toggleBookmark = async (verse: Verse) => {
    if (!currentSurah) return;
    const bookmarkId = `b_${currentSurah.number}_${verse.numberInSurah}`;
    const isBookmarked = savedBookmarks.some((b) => b.id === bookmarkId);

    if (isBookmarked) {
      await removeBookmark(bookmarkId);
    } else {
      await addBookmark({
        id: bookmarkId,
        surahNumber: currentSurah.number,
        surahName: currentSurah.name,
        ayahNumber: verse.numberInSurah,
      });
    }
    refreshBookmarks();
  };

  // Jump straight to bookmarked verse
  const handleJumpBookmark = async (b: Bookmark) => {
    await loadSurah(b.surahNumber);
    setTimeout(() => {
      const element = document.getElementById(`ayah-${b.ayahNumber}`);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
        // Highlight effect
        element.classList.add("bg-amber-500/10");
        setTimeout(() => element.classList.remove("bg-amber-500/10"), 3000);
      }
    }, 1000);
  };

  return (
    <div className="w-full px-3 text-right max-w-md mx-auto" dir="rtl">
      {/* Title */}
      <div className="my-3 px-1">
        <h1 className="font-sans font-bold text-sm text-gray-100">القرآن الكريم</h1>
        <p className="text-[9px] text-gray-400 font-sans">تلاوة، تفسير، وحفظ المصحف الشريف</p>
      </div>

      {selectedSurahNum === null ? (
        // --- VIEW 1: Surah Index / Bookmark list ---
        <div>
          {/* Saved Bookmarks Section */}
          {savedBookmarks.length > 0 && (
            <div className="rounded-xl bg-[#0F1D1A]/30 border border-amber-500/10 p-2.5 mb-3">
              <span className="text-[9px] text-amber-500 font-bold block mb-1.5 flex items-center gap-1">
                <BookmarkIcon className="w-3 h-3" /> العلامات المرجعية المحفوظة
              </span>
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                {savedBookmarks.map((b) => (
                  <button
                    key={b.id}
                    id={`bookmark-pill-${b.id}`}
                    onClick={() => handleJumpBookmark(b)}
                    className="flex-shrink-0 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 rounded px-2 py-1 text-[9px] border border-emerald-500/20 font-sans flex items-center gap-1"
                  >
                    <span>سورة {b.surahName} ({b.ayahNumber})</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Search bar */}
          <div className="relative mb-3">
            <input
              id="quran-search-input"
              type="text"
              placeholder="ابحث باسم السورة أو رقمها..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#091018] border border-emerald-500/10 rounded-lg py-2 px-3 pl-8 text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-amber-500/30 transition-all font-sans text-right"
            />
            <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-2.5" />
          </div>

          {/* Reciter Selector for Quick Audio prep */}
          <div className="rounded-lg bg-black/20 border border-emerald-500/5 p-2 mb-3 flex justify-between items-center">
            <span className="text-[9px] text-gray-400 font-sans">القارئ الافتراضي</span>
            <select
              id="reciter-select"
              value={selectedReciter.id}
              onChange={(e) => {
                const rec = RECITERS.find((r) => r.id === e.target.value);
                if (rec) setSelectedReciter(rec);
              }}
              className="bg-[#091018] border border-emerald-500/10 text-[10px] text-gray-200 rounded p-1 focus:outline-none font-sans"
            >
              {RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {/* Surah List Index */}
          <div className="space-y-1.5">
            {filteredSurahs.map((surah) => {
              const isOfflineReady = !!OFFLINE_SURAHS[surah.number] || !!localStorage.getItem(`quran_surah_${surah.number}`);
              return (
                <button
                  key={surah.number}
                  id={`surah-btn-${surah.number}`}
                  onClick={() => loadSurah(surah.number)}
                  className="w-full flex justify-between items-center p-2 rounded-lg bg-[#0F1D1A]/40 border border-emerald-500/5 hover:border-amber-500/20 hover:bg-[#0D1C1B]/60 transition-all"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 flex items-center justify-center rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-mono text-amber-500">
                      {surah.number}
                    </span>
                    <div className="text-right">
                      <span className="text-xs font-bold text-gray-200 block">{surah.name}</span>
                      <span className="text-[8px] text-gray-500 font-sans">
                        {surah.revelationType === "Meccan" ? "مكية" : "مدنية"} • {surah.numberOfAyahs} آية
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isOfflineReady && (
                      <span className="text-[8px] bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 px-1.5 py-0.5 rounded-full font-sans">
                        جاهز بدون نت
                      </span>
                    )}
                    <ChevronLeft className="w-3.5 h-3.5 text-gray-500" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        // --- VIEW 2: Active Reading Mode ---
        <div>
          {/* Back Action Bar */}
          <div className="flex justify-between items-center bg-[#091018] p-2 rounded-lg border border-emerald-500/10 mb-3">
            <button
              id="btn-back-to-index"
              onClick={() => setSelectedSurahNum(null)}
              className="flex items-center gap-1 px-2.5 py-1 text-xs text-amber-400 hover:text-amber-300 font-sans"
            >
              <ChevronLeft className="w-4 h-4 rotate-180" />
              <span>فهرس السور</span>
            </button>

            {currentSurah && (
              <div className="text-center font-sans">
                <span className="text-xs font-bold text-gray-200 block">سورة {currentSurah.name}</span>
                <span className="text-[8px] text-gray-500">
                  {currentSurah.revelationType === "Meccan" ? "مكية" : "مدنية"} • {currentSurah.numberOfAyahs} آيات
                </span>
              </div>
            )}

            {/* Reciter switch while reading */}
            <select
              id="reading-reciter-select"
              value={selectedReciter.id}
              onChange={(e) => {
                const rec = RECITERS.find((r) => r.id === e.target.value);
                if (rec) setSelectedReciter(rec);
              }}
              className="bg-black/40 border border-emerald-500/10 text-[9px] text-gray-300 rounded p-1 font-sans"
            >
              {RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name.split(" ")[0]}
                </option>
              ))}
            </select>
          </div>

          {/* Quick Font Size control while reading */}
          <div className="flex justify-between items-center bg-[#0F1D1A]/40 px-3 py-1.5 rounded-lg border border-emerald-500/5 mb-3">
            <span className="text-[10px] text-gray-400 font-sans">حجم خط الآيات والتفسير:</span>
            <div className="flex gap-1.5">
              {[
                { id: "sm", label: "صغير" },
                { id: "md", label: "متوسط" },
                { id: "lg", label: "كبير" },
                { id: "xl", label: "ضخم" }
              ].map((sz) => (
                <button
                  key={sz.id}
                  id={`font-size-${sz.id}`}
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

          {surahLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
              <span className="text-xs text-gray-400 font-sans">جاري تحميل الآيات الشريفة...</span>
            </div>
          ) : (
            currentSurah && (
              <div className="space-y-3 pb-8">
                {/* Bismillah Header (Except Surah At-Tawbah and Al-Fatihah already includes it as verse 1) */}
                {currentSurah.number !== 1 && currentSurah.number !== 9 && (
                  <div className="text-center font-serif text-amber-500 text-sm tracking-wide py-2 select-none border-b border-emerald-500/5 mb-3">
                    بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                  </div>
                )}

                {/* Verses Scroller */}
                <div className="space-y-2.5">
                  {currentSurah.ayahs.map((ayah) => {
                    const isBookmarked = savedBookmarks.some(
                      (b) => b.surahNumber === currentSurah.number && b.ayahNumber === ayah.numberInSurah
                    );
                    const isPlaying = playingVerse === ayah.numberInSurah;

                    return (
                      <div
                        key={ayah.number}
                        id={`ayah-${ayah.numberInSurah}`}
                        className={`p-2.5 rounded-lg border transition-all duration-300 ${
                          isPlaying
                            ? "bg-amber-500/5 border-amber-500/30"
                            : "bg-[#0F1D1A]/30 border-emerald-500/5 hover:border-emerald-500/10"
                        }`}
                      >
                        {/* Arabic text with beautiful Amiri-like typography */}
                        <p className={`font-serif ${arabicTextClass} text-gray-100 leading-loose text-justify mb-2 tracking-wide font-medium`}>
                          {ayah.text}
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full border border-amber-500/40 text-[9px] font-mono text-amber-400 mx-2 select-none">
                            {ayah.numberInSurah}
                          </span>
                        </p>

                        {/* English translation */}
                        <p className={`text-gray-400 font-sans text-left leading-relaxed mb-2 ${translationTextClass}`} dir="ltr">
                          {ayah.translation}
                        </p>

                        {/* Interactive Bar */}
                        <div className="flex justify-between items-center border-t border-emerald-500/5 pt-1.5">
                          <div className="flex gap-2">
                            {/* Audio Play Trigger */}
                            <button
                              id={`play-ayah-${ayah.numberInSurah}`}
                              onClick={() => playVerseAudio(ayah)}
                              className={`p-1 rounded transition-colors flex items-center justify-center ${
                                isPlaying
                                  ? "bg-amber-400 text-black"
                                  : "bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                              }`}
                            >
                              {isPlaying ? (
                                <Pause className="w-3 h-3" />
                              ) : (
                                <Play className="w-3 h-3 text-gray-400" />
                              )}
                            </button>

                            {/* Bookmark Toggle */}
                            <button
                              id={`bookmark-ayah-${ayah.numberInSurah}`}
                              onClick={() => toggleBookmark(ayah)}
                              className={`p-1 rounded transition-colors ${
                                isBookmarked ? "text-amber-400" : "text-gray-500 hover:text-gray-300"
                              }`}
                            >
                              <BookmarkIcon className="w-3 h-3" fill={isBookmarked ? "currentColor" : "none"} />
                            </button>
                          </div>

                          {/* Tafsir popup trigger */}
                          <button
                            id={`tafsir-ayah-${ayah.numberInSurah}`}
                            onClick={() => setActiveTafsir(ayah)}
                            className="text-[9px] text-emerald-400 hover:text-emerald-300 font-sans flex items-center gap-1 bg-emerald-500/10 px-1.5 py-0.5 rounded"
                          >
                            <BookOpen className="w-2.5 h-2.5" />
                            <span>تفسير الآية</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )
          )}
        </div>
      )}

      {/* Tafsir overlay modal/sheet */}
      {activeTafsir && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0B131F] border border-amber-500/20 rounded-xl p-4 max-w-sm w-full text-right shadow-2xl">
            <div className="flex justify-between items-center border-b border-emerald-500/10 pb-2 mb-3">
              <h3 className="text-xs font-bold text-amber-400">تفسير الآية ({activeTafsir.numberInSurah})</h3>
              <button
                id="btn-close-tafsir"
                onClick={() => setActiveTafsir(null)}
                className="text-xs text-gray-400 hover:text-gray-200 font-sans"
              >
                إغلاق
              </button>
            </div>
            
            <p className={`font-serif ${arabicTextClass} text-gray-200 leading-relaxed mb-3 select-all`}>
              {activeTafsir.text}
            </p>

            <div className="bg-emerald-950/20 border border-emerald-500/10 p-2.5 rounded-lg">
              <span className="text-[9px] text-emerald-400 font-bold block mb-1">تفسير الميسر</span>
              <p className={`text-gray-300 leading-relaxed font-sans text-justify ${tafsirTextClass}`}>
                {activeTafsir.tafsir}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default QuranView;
