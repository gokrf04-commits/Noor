import React, { useState, useEffect } from "react";
import { calculatePrayerTimes, getPrayerCountdown, CountdownState, PRAYERS_ARABIC } from "../utils/prayerCalculator";
import { useFirebase } from "./FirebaseProvider";
import { AppSettings, PrayerTimes } from "../types";
import { MapPin, Volume2, VolumeX, CheckCircle2, RotateCcw, Compass as CompassIcon, ShieldAlert } from "lucide-react";
import { motion } from "motion/react";

const PRESET_CITIES = [
  { name: "مكة المكرمة", lat: 21.4225, lng: 39.8262 },
  { name: "المدينة المنورة", lat: 24.4672, lng: 39.6111 },
  { name: "الرياض", lat: 24.7136, lng: 46.6753 },
  { name: "جدة", lat: 21.4858, lng: 39.1925 },
  { name: "القاهرة", lat: 30.0444, lng: 31.2357 },
  { name: "القدس الشريف", lat: 31.7683, lng: 35.2137 },
  { name: "عمان", lat: 31.9522, lng: 35.9106 },
  { name: "دبي", lat: 25.2048, lng: 55.2708 },
  { name: "الكويت", lat: 29.3759, lng: 47.9774 },
  { name: "المنامة", lat: 26.2285, lng: 50.5860 },
  { name: "الدوحة", lat: 25.2854, lng: 51.5310 },
  { name: "مسقط", lat: 23.5859, lng: 58.4059 },
  { name: "صنعاء", lat: 15.3694, lng: 44.1910 },
  { name: "بغداد", lat: 33.3152, lng: 44.3661 },
  { name: "دمشق", lat: 33.5138, lng: 36.2765 },
  { name: "بيروت", lat: 33.8938, lng: 35.5018 },
  { name: "طرابلس", lat: 32.8872, lng: 13.1913 },
  { name: "تونس", lat: 36.8065, lng: 10.1815 },
  { name: "الجزائر", lat: 36.7538, lng: 3.0588 },
  { name: "الرباط", lat: 34.0209, lng: -6.8416 },
  { name: "الخرطوم", lat: 15.5007, lng: 32.5599 },
];

interface DashboardProps {
  settings: AppSettings;
  setTab: (tab: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ settings, setTab }) => {
  const { getDailyWorship, saveDailyWorship, updateStreak, user } = useFirebase();

  // Geolocation & Prayer calculations state
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({ lat: 21.4225, lng: 39.8262 }); // Default Mecca
  const [locationName, setLocationName] = useState<string>("مكة المكرمة (الافتراضي)");
  const [gpsLoading, setGpsLoading] = useState<boolean>(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const [prayerTimes, setPrayerTimes] = useState<PrayerTimes | null>(null);
  const [countdown, setCountdown] = useState<CountdownState | null>(null);
  const [currentTime, setCurrentTime] = useState<Date>(new Date());

  // Today's tracking
  const todayStr = new Date().toISOString().split("T")[0];
  const [prayerChecklist, setPrayerChecklist] = useState<{ [key: string]: boolean }>({
    fajr: false,
    dhuhr: false,
    asr: false,
    maghrib: false,
    isha: false,
  });

  // Daily Quote
  const [quote, setQuote] = useState<{ text: string; source: string }>({
    text: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ",
    source: "سورة الرعد - آية ٢٨",
  });

  const quotes = [
    { text: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ", source: "سورة الرعد - آية ٢٨" },
    { text: "وَأَقِمِ الصَّلَاةَ طَرَفَيِ النَّهَارِ وَزُلَفًا مِّنَ اللَّيْلِ ۚ إِنَّ الْحَسَنَاتِ يُذْهِبْنَ السَّيِّئَاتِ", source: "سورة هود - آية ١١٤" },
    { text: "إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا", source: "سورة النساء - آية ١٠٣" },
    { text: "ادْعُونِي أَسْتَجِبْ لَكُمْ", source: "سورة غافر - آية ٦٠" },
    { text: "الصَّلاةُ نُورٌ، والصَّدَقَةُ بُرْهانٌ، والصَّبْرُ ضِياءٌ", source: "الحديث الشريف - رواه مسلم" },
    { text: "مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ", source: "الحديث الشريف - رواه مسلم" },
  ];

  // Request GPS
  const requestLocation = () => {
    if (!navigator.geolocation) {
      setGpsError("المتصفح لا يدعم تحديد الموقع");
      return;
    }

    setGpsLoading(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setCoords({ lat: latitude, lng: longitude });
        setLocationName(`إحداثياتك الحالية (${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°)`);
        setGpsLoading(false);
        // Sync streak on load
        updateStreak();
      },
      (error) => {
        console.error("GPS error:", error);
        setGpsLoading(false);
        if (error.code === 1) {
          setGpsError("تم رفض إذن الوصول للموقع. يمكنك استخدام الموقع الافتراضي.");
        } else {
          setGpsError("عجزنا عن الحصول على الموقع الجغرافي دقيق.");
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Trigger geolocation on start
  useEffect(() => {
    requestLocation();
    // Set static random quote
    const randIndex = Math.floor(Math.random() * quotes.length);
    setQuote(quotes[randIndex]);
  }, []);

  // Compute Prayer Times
  useEffect(() => {
    const tzOffset = -currentTime.getTimezoneOffset() / 60; // Convert minutes to hours
    const times = calculatePrayerTimes(currentTime, coords.lat, coords.lng, tzOffset, settings.calculationMethod);
    setPrayerTimes(times);
  }, [coords, currentTime, settings.calculationMethod]);

  // Tick clock & countdown
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);
      if (prayerTimes) {
        const cd = getPrayerCountdown(prayerTimes, now);
        setCountdown(cd);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [prayerTimes]);

  // Load user checklist
  useEffect(() => {
    const fetchChecklist = async () => {
      try {
        const data = await getDailyWorship(todayStr);
        if (data && data.prayers) {
          setPrayerChecklist(data.prayers);
        }
      } catch (err) {
        console.error("Error loading checklist:", err);
      }
    };
    fetchChecklist();
  }, [todayStr, user]);

  // Handle Checklist Click
  const togglePrayer = async (prayerKey: string) => {
    const updated = {
      ...prayerChecklist,
      [prayerKey]: !prayerChecklist[prayerKey],
    };
    setPrayerChecklist(updated);
    try {
      await saveDailyWorship(todayStr, { prayers: updated as any });
      await updateStreak(); // Re-trigger check streak when completing active worship items
    } catch (err) {
      console.error("Error updating prayer tracking:", err);
    }
  };

  // Audio Playback Simulation for Adhan
  const [playingAdhan, setPlayingAdhan] = useState<string | null>(null);
  const playAdhanAudio = (prayerName: string) => {
    if (playingAdhan === prayerName) {
      setPlayingAdhan(null);
      return;
    }
    // Set a timeout simulation of nice adhan
    setPlayingAdhan(prayerName);
    const synth = window.speechSynthesis;
    if (synth) {
      const utterance = new SpeechSynthesisUtterance(`حان الآن موعد صلاة ${PRAYERS_ARABIC[prayerName]}`);
      utterance.lang = "ar-SA";
      synth.speak(utterance);
    }
    setTimeout(() => {
      setPlayingAdhan(null);
    }, 5000);
  };

  return (
    <div className="w-full px-3 text-right max-w-md mx-auto" dir="rtl">
      {/* Header Container */}
      <div className="flex justify-between items-center mt-3 mb-2 px-1">
        <div>
          <h1 className="font-sans font-bold text-sm text-gray-100 flex items-center gap-1">
            <span className="text-amber-400">نور</span> المسلم
          </h1>
          <p className="text-[10px] text-gray-400 font-sans mt-0.5">منار طاعاتك اليومية</p>
        </div>

        {/* GPS or Manual City selector pill */}
        <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 transition-all text-[9px] font-sans ${
          gpsLoading ? "animate-pulse" : ""
        }`}>
          <MapPin className="w-3 h-3 text-amber-400" />
          <select
            id="select-city-manual"
            onChange={(e) => {
              const val = e.target.value;
              if (val === "gps") {
                requestLocation();
              } else {
                const city = PRESET_CITIES.find((c) => c.name === val);
                if (city) {
                  setCoords({ lat: city.lat, lng: city.lng });
                  setLocationName(city.name);
                  setGpsError(null);
                }
              }
            }}
            value={PRESET_CITIES.some((c) => c.name === locationName) ? locationName : "gps"}
            className="bg-transparent border-none text-emerald-400 text-[9px] font-sans focus:outline-none cursor-pointer max-w-[125px] truncate"
            dir="rtl"
          >
            {locationName.startsWith("إحداثياتك") ? (
              <option value="gps" className="bg-[#070D14] text-emerald-400">📍 موقعي الحالي (GPS)</option>
            ) : (
              <option value="gps" className="bg-[#070D14] text-emerald-400">🌐 تحديد تلقائي (GPS)</option>
            )}
            {PRESET_CITIES.map((city) => (
              <option key={city.name} value={city.name} className="bg-[#070D14] text-gray-300">
                {city.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {gpsError && (
        <div className="mb-2 p-1.5 rounded bg-red-500/10 border border-red-500/20 text-[9px] text-red-400 flex items-center gap-1">
          <ShieldAlert className="w-3 h-3 flex-shrink-0" />
          <span>{gpsError}</span>
        </div>
      )}

      {/* Main Glassmorphic Countdown Card */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-[#0F1D1A]/90 to-[#0B131F]/90 border border-amber-500/10 p-3 shadow-xl mb-3 text-center">
        {/* Subtle radial golden background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <span className="text-[10px] text-emerald-400 font-medium tracking-wide">الصلاة التالية</span>
        
        {countdown ? (
          <div className="my-2 flex flex-col items-center">
            <h2 className="text-xl font-bold text-amber-400 mb-1 drop-shadow-[0_2px_8px_rgba(245,158,11,0.2)]">
              صلاة {countdown.nextPrayerArabic}
            </h2>
            
            {/* Visual timer clock */}
            <div className="relative w-28 h-28 my-1 flex items-center justify-center">
              {/* Outer SVG progress circle */}
              <svg className="w-full h-full -rotate-90">
                <circle
                  cx="56"
                  cy="56"
                  r="50"
                  className="stroke-emerald-500/10"
                  strokeWidth="3.5"
                  fill="transparent"
                />
                <circle
                  cx="56"
                  cy="56"
                  r="50"
                  className="stroke-amber-500"
                  strokeWidth="3.5"
                  fill="transparent"
                  strokeDasharray={2 * Math.PI * 50}
                  strokeDashoffset={2 * Math.PI * 50 * (1 - countdown.progressPercent / 100)}
                  strokeLinecap="round"
                  style={{ transition: "stroke-dashoffset 1s linear" }}
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center">
                <span className="font-mono text-base font-bold text-gray-100 tracking-wider">
                  {countdown.remainingTime}
                </span>
                <span className="text-[8px] text-gray-400 mt-0.5">متبقي للأذان</span>
              </div>
            </div>

            <div className="text-[10px] text-gray-300 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 mt-1">
              أقيمت صلاة {PRAYERS_ARABIC[countdown.currentPrayer]}
            </div>
          </div>
        ) : (
          <div className="py-8 text-xs text-gray-400 font-sans">جاري حساب التواقيت الدقيقة...</div>
        )}

        {/* Live Digital Clock */}
        <div className="text-[10px] font-mono text-gray-500 border-t border-emerald-500/5 pt-2 mt-2 flex justify-between items-center px-1">
          <span>{currentTime.toLocaleDateString("ar-SA", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</span>
          <span className="font-bold">{currentTime.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
        </div>
      </div>

      {/* Daily Spiritual Quote */}
      <div className="rounded-lg bg-[#0F1D1A]/30 border border-emerald-500/10 p-2 text-center mb-3">
        <p className="text-[11px] font-serif text-gray-300 italic leading-relaxed">
          &ldquo;{quote.text}&rdquo;
        </p>
        <span className="text-[8px] text-amber-500 font-medium block mt-1">{quote.source}</span>
      </div>

      {/* Grid of Prayer Schedule */}
      <div className="rounded-xl bg-[#091018] border border-emerald-500/10 p-3 mb-3">
        <div className="flex justify-between items-center border-b border-emerald-500/10 pb-1.5 mb-2.5">
          <h3 className="text-xs font-bold text-gray-200">مواقيت الصلاة اليوم</h3>
          <span className="text-[8px] text-gray-400 font-sans">تحديث تلقائي</span>
        </div>

        {prayerTimes ? (
          <div className="space-y-1.5">
            {Object.entries(prayerTimes).map(([key, time]) => {
              const isNext = countdown?.nextPrayer === key;
              return (
                <div
                  key={key}
                  className={`flex justify-between items-center p-2 rounded-lg transition-all border ${
                    isNext
                      ? "bg-amber-500/10 border-amber-500/30 shadow-[0_2px_10px_rgba(245,158,11,0.05)]"
                      : "bg-[#0F1D1A]/50 border-transparent hover:border-emerald-500/10"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    {/* Compact Play Button */}
                    <button
                      id={`btn-play-adhan-${key}`}
                      onClick={() => playAdhanAudio(key)}
                      className={`p-1 rounded transition-colors ${
                        playingAdhan === key ? "bg-amber-400 text-black" : "bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                      }`}
                    >
                      {playingAdhan === key ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3 text-gray-400" />}
                    </button>
                    <span className={`text-xs font-bold ${isNext ? "text-amber-400" : "text-gray-200"}`}>
                      {PRAYERS_ARABIC[key]}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-mono font-bold ${isNext ? "text-amber-400" : "text-gray-300"}`}>
                      {time}
                    </span>
                    {key !== "sunrise" && (
                      <button
                        id={`btn-check-prayer-${key}`}
                        onClick={() => togglePrayer(key)}
                        className={`transition-colors p-0.5 rounded ${
                          prayerChecklist[key] ? "text-emerald-400" : "text-gray-600 hover:text-gray-400"
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" fill={prayerChecklist[key] ? "rgba(16,185,129,0.1)" : "transparent"} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-6 text-xs text-gray-500">حساب الأوقات الفلكية الجارية...</div>
        )}
      </div>

      {/* Quick Access Grid / Actions */}
      <div className="grid grid-cols-2 gap-2 mb-2">
        <button
          id="btn-goto-quran"
          onClick={() => setTab("quran")}
          className="p-2.5 rounded-lg bg-gradient-to-b from-[#0F1D1A] to-[#0D1C1B] border border-amber-500/10 text-center hover:border-emerald-500/20 transition-all flex flex-col items-center justify-center gap-1"
        >
          <span className="text-amber-400 font-bold text-xs">قراءة الورد اليومي</span>
          <span className="text-[8px] text-gray-400">تلاوة وتفسير الآيات</span>
        </button>

        <button
          id="btn-goto-tasbeeh"
          onClick={() => setTab("tasbeeh")}
          className="p-2.5 rounded-lg bg-gradient-to-b from-[#0F1D1A] to-[#0B131F] border border-amber-500/10 text-center hover:border-emerald-500/20 transition-all flex flex-col items-center justify-center gap-1"
        >
          <span className="text-amber-400 font-bold text-xs">مسبحة الأذكار</span>
          <span className="text-[8px] text-gray-400">أدر المسبحة الرقمية</span>
        </button>
      </div>

      {/* Interactive Daily Progress Summary */}
      <div className="rounded-xl bg-gradient-to-r from-emerald-950/40 to-slate-950/40 border border-emerald-500/10 p-3 mb-4">
        <h4 className="text-xs font-bold text-gray-200 mb-2">حصيلة الطاعات اليوم</h4>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-1.5 rounded bg-black/30 border border-emerald-500/5">
            <span className="block font-mono text-xs font-bold text-amber-400">
              {Object.values(prayerChecklist).filter(Boolean).length}/5
            </span>
            <span className="text-[8px] text-gray-400 block mt-0.5">الصلوات المكتوبة</span>
          </div>

          <div className="p-1.5 rounded bg-black/30 border border-emerald-500/5">
            <span className="block font-mono text-xs font-bold text-emerald-400">
              {user ? user.streaks : 0} يوم
            </span>
            <span className="text-[8px] text-gray-400 block mt-0.5">التتابع المتصل</span>
          </div>

          <div className="p-1.5 rounded bg-black/30 border border-emerald-500/5">
            <span className="block font-mono text-xs font-bold text-amber-400">
              {user?.lastWorshipDate ? "مكتمل" : "نشط"}
            </span>
            <span className="text-[8px] text-gray-400 block mt-0.5">ورد القرآن الكريم</span>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Dashboard;
