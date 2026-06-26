import React, { useState, useEffect } from "react";
import { useFirebase } from "./FirebaseProvider";
import { DhikrType, TasbeehStats } from "../types";
import { RotateCcw, Volume2, VolumeX, BarChart3, Star, Check, Award, Flame } from "lucide-react";

export const TasbeehView: React.FC = () => {
  const { saveTasbeehCount, getTasbeehStats } = useFirebase();

  const dhikrs: DhikrType[] = [
    { id: "d_1", text: "سُبْحَانَ اللهِ", translation: "Glory be to Allah", target: 33 },
    { id: "d_2", text: "الْحَمْدُ للهِ", translation: "Praise be to Allah", target: 33 },
    { id: "d_3", text: "اللهُ أَكْبَرُ", translation: "Allah is the Greatest", target: 33 },
    { id: "d_4", text: "لَا إِلَهَ إِلَّا اللهُ", translation: "There is no deity but Allah", target: 100 },
    { id: "d_5", text: "أَسْتَغْفِرُ اللهَ", translation: "I seek forgiveness from Allah", target: 100 },
    { id: "d_6", text: "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ", translation: "O Allah, send blessings on our Prophet Muhammad", target: 100 }
  ];

  const [selectedDhikr, setSelectedDhikr] = useState<DhikrType>(dhikrs[0]);
  const [sessionCount, setSessionCount] = useState<number>(0);
  const [cumulativeDaily, setCumulativeDaily] = useState<number>(0);
  const [history, setHistory] = useState<TasbeehStats[]>([]);

  // Sound and Haptics toggles
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [completedLoops, setCompletedLoops] = useState<number>(0);

  const todayStr = new Date().toISOString().split("T")[0];

  // Load daily stats
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const stats = await getTasbeehStats();
        setHistory(stats);

        // Extract today's count
        const todayStat = stats.find(s => s.date === todayStr);
        if (todayStat) {
          setCumulativeDaily(todayStat.count);
        } else {
          setCumulativeDaily(0);
        }

        // Load active session state
        const storedSession = localStorage.getItem(`tasbeeh_session_${selectedDhikr.id}`);
        if (storedSession) {
          setSessionCount(parseInt(storedSession, 10));
        } else {
          setSessionCount(0);
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchStats();
  }, [selectedDhikr, todayStr]);

  // Handle Incremental Praise
  const incrementCount = async () => {
    const nextCount = sessionCount + 1;
    setSessionCount(nextCount);
    localStorage.setItem(`tasbeeh_session_${selectedDhikr.id}`, nextCount.toString());

    const nextDaily = cumulativeDaily + 1;
    setCumulativeDaily(nextDaily);

    // Save to Firestore / LocalStorage
    await saveTasbeehCount(todayStr, nextDaily);

    // Click audio effect
    if (soundEnabled) {
      playBeep(nextCount === selectedDhikr.target);
    }

    // Standard haptic vibration
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }

    // Reset session count if target hit (loop completed!)
    if (nextCount === selectedDhikr.target) {
      setCompletedLoops(prev => prev + 1);
      setTimeout(() => {
        setSessionCount(0);
        localStorage.setItem(`tasbeeh_session_${selectedDhikr.id}`, "0");
      }, 800);
    }
  };

  const playBeep = (isTarget: boolean) => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      if (isTarget) {
        // High frequency chime
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        osc.start();
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
        osc.stop(ctx.currentTime + 0.4);
      } else {
        // Gentle click
        osc.frequency.setValueAtTime(330, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        osc.start();
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
        osc.stop(ctx.currentTime + 0.08);
      }
    } catch (e) {
      console.warn("AudioContext block", e);
    }
  };

  const resetCount = async () => {
    setSessionCount(0);
    localStorage.setItem(`tasbeeh_session_${selectedDhikr.id}`, "0");
  };

  return (
    <div className="w-full px-3 text-right max-w-md mx-auto" dir="rtl">
      {/* Header */}
      <div className="my-3 px-1 flex justify-between items-center">
        <div>
          <h1 className="font-sans font-bold text-sm text-gray-100">المسبحة الإلكترونية</h1>
          <p className="text-[9px] text-gray-400 font-sans">تسبيح مستمر بإحصاءات محفوظة</p>
        </div>

        {/* Audio click toggle */}
        <button
          id="btn-toggle-sound"
          onClick={() => setSoundEnabled(!soundEnabled)}
          className={`p-1.5 rounded-full border transition-all ${
            soundEnabled
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
              : "bg-gray-500/10 border-gray-500/20 text-gray-500"
          }`}
        >
          {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Selector dropdown for active phrase */}
      <div className="bg-[#091018] rounded-xl border border-emerald-500/10 p-2.5 mb-4 text-right">
        <label className="text-[8px] text-emerald-400 font-bold block mb-1">اختر صيغة الذكر</label>
        <select
          id="dhikr-selector"
          value={selectedDhikr.id}
          onChange={(e) => {
            const dh = dhikrs.find(d => d.id === e.target.value);
            if (dh) setSelectedDhikr(dh);
          }}
          className="w-full bg-[#0F1D1A]/50 border border-emerald-500/10 rounded p-1.5 text-xs text-gray-100 font-serif focus:outline-none focus:border-amber-500/30 text-right"
        >
          {dhikrs.map(d => (
            <option key={d.id} value={d.id}>
              {d.text}
            </option>
          ))}
        </select>
        <span className="text-[8px] text-gray-500 font-sans block mt-1">{selectedDhikr.translation}</span>
      </div>

      {/* Main interactive subha/tasbeeh ring */}
      <div className="flex flex-col items-center justify-center my-4 py-2">
        <div
          id="tasbeeh-tap-zone"
          onClick={incrementCount}
          className="relative w-44 h-44 rounded-full bg-gradient-to-br from-[#122421] to-[#070D14] border-2 border-amber-500/20 shadow-2xl flex flex-col items-center justify-center cursor-pointer select-none active:scale-[0.97] transition-transform overflow-hidden group"
        >
          {/* Active ripple wave effect */}
          <div className="absolute inset-0 bg-emerald-500/5 scale-0 rounded-full group-active:scale-100 transition-transform duration-300"></div>

          {/* Target loop progress circle ring */}
          <svg className="absolute w-full h-full -rotate-90">
            <circle
              cx="88"
              cy="88"
              r="82"
              className="stroke-amber-500/5"
              strokeWidth="2.5"
              fill="transparent"
            />
            <circle
              cx="88"
              cy="88"
              r="82"
              className="stroke-amber-500"
              strokeWidth="2.5"
              fill="transparent"
              strokeDasharray={2 * Math.PI * 82}
              strokeDashoffset={2 * Math.PI * 82 * (1 - sessionCount / selectedDhikr.target)}
              strokeLinecap="round"
              style={{ transition: "stroke-dashoffset 0.15s ease-out" }}
            />
          </svg>

          {/* Count values */}
          <span className="font-mono text-3xl font-bold text-gray-100 tracking-tight drop-shadow-[0_2px_10px_rgba(255,255,255,0.05)]">
            {sessionCount}
          </span>
          <span className="text-[8px] text-gray-400 font-mono mt-1">المستهدف: {selectedDhikr.target}</span>

          <div className="absolute bottom-6 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 text-[8px] text-emerald-400 font-serif max-w-[120px] truncate">
            {selectedDhikr.text.split(" ")[0]}
          </div>
        </div>

        {/* Counter controls */}
        <div className="flex gap-4 items-center justify-center mt-3.5">
          <button
            id="btn-reset-session-tasbeeh"
            onClick={resetCount}
            className="p-1.5 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all"
            title="إعادة ضبط الدورة"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Grid of indicators */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="p-2 rounded-lg bg-[#0F1D1A]/30 border border-emerald-500/10 text-center">
          <span className="text-[8px] text-gray-400 font-sans block mb-0.5">حصاد التسبيح الكلي اليوم</span>
          <span className="font-mono font-bold text-sm text-amber-400">{cumulativeDaily}</span>
        </div>

        <div className="p-2 rounded-lg bg-[#0F1D1A]/30 border border-emerald-500/10 text-center">
          <span className="text-[8px] text-gray-400 font-sans block mb-0.5">الدورات المكتملة</span>
          <span className="font-mono font-bold text-sm text-emerald-400">{completedLoops}</span>
        </div>
      </div>

      {/* Stats and historical logs */}
      <div className="rounded-xl bg-[#091018] border border-emerald-500/10 p-3">
        <div className="flex items-center justify-between border-b border-emerald-500/10 pb-1.5 mb-2.5">
          <span className="text-xs font-bold text-gray-200 flex items-center gap-1">
            <BarChart3 className="w-3.5 h-3.5 text-amber-500" /> إحصاءات التسبيح الأسبوعية
          </span>
          <span className="text-[8px] text-gray-500 font-sans">آخر ٧ أيام</span>
        </div>

        {history.length > 0 ? (
          <div className="flex items-end justify-between h-20 pt-2 px-1">
            {history.slice(-7).map((h, i) => {
              const maxVal = Math.max(...history.map(s => s.count), 1);
              const heightPercent = `${Math.max(10, Math.min(100, (h.count / maxVal) * 100))}%`;
              const dayLabel = new Date(h.date).toLocaleDateString("ar-SA", { weekday: "short" }).split(" ")[0];

              return (
                <div key={i} className="flex flex-col items-center flex-1 gap-1 group">
                  <div className="relative w-4 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-t h-14 flex items-end">
                    <div
                      style={{ height: heightPercent }}
                      className="w-full bg-gradient-to-t from-emerald-600 to-amber-500 rounded-t relative"
                    >
                      <div className="absolute -top-5 left-1/2 -translate-x-1/2 bg-black text-white text-[7px] font-mono rounded px-1 hidden group-hover:block border border-amber-500/20 z-10">
                        {h.count}
                      </div>
                    </div>
                  </div>
                  <span className="text-[7px] text-gray-400 font-sans">{dayLabel}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-5 text-xs text-gray-500 font-sans">
            أدر المسبحة لبدء بناء سجل العبادات والإحصاءات اليومية
          </div>
        )}
      </div>
    </div>
  );
};
export default TasbeehView;
