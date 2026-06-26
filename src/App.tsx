import React, { useState, useEffect } from "react";
import { FirebaseProvider, useFirebase } from "./components/FirebaseProvider";
import { BottomNav } from "./components/BottomNav";
import { Dashboard } from "./components/Dashboard";
import { QuranView } from "./components/QuranView";
import { AzkarView } from "./components/AzkarView";
import { TasbeehView } from "./components/TasbeehView";
import { QiblaView } from "./components/QiblaView";
import { LibraryView } from "./components/LibraryView";
import { ProfileView } from "./components/ProfileView";
import { AppSettings } from "./types";
import { motion, AnimatePresence } from "motion/react";
import { Sparkles, Moon, Bell, Navigation, ArrowLeft, CheckCircle2, ShieldCheck, Heart } from "lucide-react";

const DEFAULT_SETTINGS: AppSettings = {
  language: "ar",
  adhanEnabled: true,
  adhanVoice: "abdulbasit",
  remindersEnabled: true,
  salawatInterval: 60, // 1 hour
  salawatVoice: "vocal1",
  salawatCustomUrl: "",
  silentModeDuringPrayer: true,
  calculationMethod: "UmmAlQura",
  fontSize: "lg",
};

export function MainAppContent() {
  const [currentTab, setTab] = useState<string>("dashboard");
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(true);
  const [onboardingStep, setOnboardingStep] = useState<number>(1);
  const [showSalawatToast, setShowSalawatToast] = useState<boolean>(false);

  // Load app settings and onboarding status
  useEffect(() => {
    const savedSettings = localStorage.getItem("noor_settings");
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings));
    }

    const completedOnboarding = localStorage.getItem("noor_onboarding_done");
    if (completedOnboarding === "true") {
      setShowOnboarding(false);
    }
  }, []);

  const playSalawatSound = (voiceSetting?: string, customUrl?: string) => {
    const voice = voiceSetting || settings.salawatVoice || "vocal1";
    const custom = customUrl || settings.salawatCustomUrl || "";

    if (voice === "beep") {
      try {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
        osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.15); // E5
        osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.3); // G5
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.8);
      } catch (e) {
        console.warn("Beep playback failed:", e);
      }
    } else if (voice === "speech") {
      if ("speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance("اللهم صل وسلم على نبينا محمد");
          utterance.lang = "ar-SA";
          const voices = window.speechSynthesis.getVoices();
          const arVoice = voices.find((v) => v.lang.startsWith("ar"));
          if (arVoice) {
            utterance.voice = arVoice;
          }
          utterance.rate = 0.85;
          utterance.volume = 0.8;
          window.speechSynthesis.speak(utterance);
        } catch (e) {
          console.warn("Speech synthesis failed:", e);
        }
      }
    } else {
      // Human vocal options
      try {
        let audioUrl = "";
        if (voice === "vocal1") {
          audioUrl = "https://archive.org/download/Azkar-sound/salli.mp3";
        } else if (voice === "vocal2") {
          audioUrl = "https://archive.org/download/Azkar-sound/salli2.mp3";
        } else if (voice === "vocal3") {
          audioUrl = "https://archive.org/download/Azkar-sound/salli3.mp3";
        } else if (voice === "vocal4") {
          audioUrl = "https://archive.org/download/Azkar-sound/salli4.mp3";
        } else if (voice === "custom" && custom) {
          audioUrl = custom;
        }

        if (audioUrl) {
          const audio = new Audio(audioUrl);
          audio.volume = 1.0;
          audio.play().catch((e) => {
            console.warn("Vocal play blocked or failed, falling back to beep:", e);
            // Fallback to beep if block occurs
            const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(523.25, ctx.currentTime);
            gain.connect(ctx.destination);
            osc.connect(gain);
            osc.start();
            osc.stop(ctx.currentTime + 0.2);
          });
        }
      } catch (e) {
        console.warn("Vocal playback error:", e);
      }
    }
  };

  // Expose sound playback & notifications to window for testing from the settings panel
  useEffect(() => {
    (window as any).playSalawatSound = playSalawatSound;
    (window as any).triggerTestNotification = (title: string, body: string) => {
      if ("Notification" in window && Notification.permission === "granted") {
        try {
          new Notification(title, {
            body: body,
            icon: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/Muhammad_calligraphy_gold.svg/512px-Muhammad_calligraphy_gold.svg.png",
            badge: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/Muhammad_calligraphy_gold.svg/512px-Muhammad_calligraphy_gold.svg.png",
          });
        } catch (e) {
          console.warn("Notification error:", e);
        }
      }
    };

    return () => {
      delete (window as any).playSalawatSound;
      delete (window as any).triggerTestNotification;
    };
  }, [settings.salawatVoice, settings.salawatCustomUrl]);

  // Periodic Salawat Reminder Loop
  useEffect(() => {
    const intervalMinutes = settings.salawatInterval;
    if (!intervalMinutes || intervalMinutes <= 0) {
      return; // Disabled
    }

    // Initialize or get last trigger time
    let lastTrigger = localStorage.getItem("last_salawat_trigger_time");
    if (!lastTrigger) {
      const nowStr = Date.now().toString();
      localStorage.setItem("last_salawat_trigger_time", nowStr);
      lastTrigger = nowStr;
    }

    const checkInterval = setInterval(() => {
      const lastTime = parseInt(localStorage.getItem("last_salawat_trigger_time") || "0", 10);
      const now = Date.now();
      const diffMs = now - lastTime;
      const intervalMs = intervalMinutes * 60 * 1000;

      if (diffMs >= intervalMs) {
        // Trigger Salawat reminder!
        localStorage.setItem("last_salawat_trigger_time", now.toString());

        // 1. Desktop notification if approved
        if ("Notification" in window && Notification.permission === "granted") {
          try {
            new Notification("صلّوا على رسول الله ﷺ", {
              body: "اللهم صلّ وسلم وبارك على نبينا محمد ﷺ",
              icon: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/Muhammad_calligraphy_gold.svg/512px-Muhammad_calligraphy_gold.svg.png",
              badge: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/Muhammad_calligraphy_gold.svg/512px-Muhammad_calligraphy_gold.svg.png",
            });
          } catch (e) {
            console.warn("Desktop notification failed, showing in-app only:", e);
          }
        }

        // 2. Play sound according to user selection
        playSalawatSound();

        // 3. In-App Toast visual
        setShowSalawatToast(true);
      }
    }, 15000); // Check every 15 seconds

    return () => clearInterval(checkInterval);
  }, [settings.salawatInterval, settings.salawatVoice, settings.salawatCustomUrl]);

  const updateSettings = (newSettings: Partial<AppSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    localStorage.setItem("noor_settings", JSON.stringify(updated));
  };

  const completeOnboarding = () => {
    localStorage.setItem("noor_onboarding_done", "true");
    setShowOnboarding(false);

    // Request browser notification permissions on close
    if ("Notification" in window) {
      Notification.requestPermission().then((perm) => {
        if (perm === "granted") {
          console.log("Notification permission approved!");
          // Trigger instant test salawat greeting
          try {
            new Notification("مرحباً بك في نور المسلم", {
              body: "أتممت الإعداد بنجاح. سنذكرك بطاعتك على مدار اليوم.",
              icon: "/assets/icon.png",
            });
          } catch (e) {
            console.warn(e);
          }
        }
      });
    }
  };

  const renderActiveTab = () => {
    switch (currentTab) {
      case "dashboard":
        return <Dashboard settings={settings} setTab={setTab} />;
      case "quran":
        return <QuranView settings={settings} updateSettings={updateSettings} />;
      case "azkar":
        return <AzkarView settings={settings} updateSettings={updateSettings} />;
      case "tasbeeh":
        return <TasbeehView />;
      case "qibla":
        return <QiblaView />;
      case "library":
        return <LibraryView settings={settings} updateSettings={updateSettings} />;
      case "profile":
        return <ProfileView settings={settings} updateSettings={updateSettings} />;
      default:
        return <Dashboard settings={settings} setTab={setTab} />;
    }
  };

  return (
    <div className="h-[100dvh] sm:min-h-screen bg-[#04080F] flex items-center justify-center py-0 sm:py-6 px-0 sm:px-4 text-right selection:bg-amber-500/30 overflow-hidden">
      {/* Onboarding Overlay Slider */}
      {showOnboarding && (
        <div className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-sm bg-[#070D14] border border-amber-500/20 rounded-2xl p-4 text-center shadow-2xl text-right relative overflow-hidden"
            dir="rtl"
          >
            {/* Ambient golden top arch */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 via-amber-500 to-emerald-500"></div>

            <AnimatePresence mode="wait">
              {onboardingStep === 1 && (
                <motion.div
                  key="step1"
                  initial={{ x: 50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: -50, opacity: 0 }}
                  className="space-y-4 pt-3 flex flex-col items-center text-center"
                >
                  <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-1">
                    <Sparkles className="w-6 h-6 text-amber-400" />
                  </div>
                  <h2 className="font-sans font-extrabold text-sm text-gray-100">أهلاً بك في نور المسلم</h2>
                  <p className="text-[10px] text-gray-400 font-sans leading-relaxed max-w-[240px]">
                    بوابتك الإلكترونية المصغرة لكل ما يعينك على ذكر الله، بأدق مواقيت الصلاة والمصحف الشريف والأذكار.
                  </p>
                  <button
                    id="onboarding-next-1"
                    onClick={() => setOnboardingStep(2)}
                    className="w-full py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-black font-sans font-bold text-xs cursor-pointer transition-colors mt-2"
                  >
                    متابعة الضبط
                  </button>
                </motion.div>
              )}

              {onboardingStep === 2 && (
                <motion.div
                  key="step2"
                  initial={{ x: 50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: -50, opacity: 0 }}
                  className="space-y-4 pt-3 flex flex-col items-center text-center"
                >
                  <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-1">
                    <Navigation className="w-6 h-6 text-emerald-400" />
                  </div>
                  <h2 className="font-sans font-extrabold text-sm text-gray-100">مواقيت دقيقة وتلقائية</h2>
                  <p className="text-[10px] text-gray-400 font-sans leading-relaxed max-w-[240px]">
                    نستخدم إحداثيات موقعك الجغرافي لحساب مواقيت الصلاة الشرعية بدقة عالية أينما كنت حول العالم.
                  </p>
                  <button
                    id="onboarding-next-2"
                    onClick={() => {
                      if (navigator.geolocation) {
                        try {
                          navigator.geolocation.getCurrentPosition(
                            () => {},
                            (err) => console.warn("Onboarding geolocation denied:", err),
                            { timeout: 3000 }
                          );
                        } catch (e) {
                          console.warn("Onboarding geolocation error:", e);
                        }
                      }
                      setOnboardingStep(3);
                    }}
                    className="w-full py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-black font-sans font-bold text-xs cursor-pointer transition-colors mt-2"
                  >
                    السماح بالموقع والمتابعة
                  </button>
                </motion.div>
              )}

              {onboardingStep === 3 && (
                <motion.div
                  key="step3"
                  initial={{ x: 50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: -50, opacity: 0 }}
                  className="space-y-4 pt-3 flex flex-col items-center text-center"
                >
                  <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-1">
                    <Bell className="w-6 h-6 text-amber-400 animate-bounce" />
                  </div>
                  <h2 className="font-sans font-extrabold text-sm text-gray-100">التنبيهات الإيمانية</h2>
                  <p className="text-[10px] text-gray-400 font-sans leading-relaxed max-w-[240px]">
                    أذكار الصلوات، تذكير الصلاة على النبي ﷺ والورد اليومي تنبهك برفق لتبقى موصولاً بالطاعة دائماً.
                  </p>
                  <button
                    id="onboarding-complete"
                    onClick={completeOnboarding}
                    className="w-full py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-black font-sans font-bold text-xs cursor-pointer transition-colors mt-2"
                  >
                    ابدأ رحلتك الإيمانية الآن
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Slider dots indicator */}
            <div className="flex justify-center gap-1.5 mt-4">
              {[1, 2, 3].map((s) => (
                <span
                  key={s}
                  className={`w-1.5 h-1.5 rounded-full transition-all ${
                    onboardingStep === s ? "bg-amber-400 w-3" : "bg-gray-600"
                  }`}
                ></span>
              ))}
            </div>
          </motion.div>
        </div>
      )}

      {/* Main viewport Container: Premium Golden Phone Chassis Mockup for Desktop */}
      <div className="w-full max-w-md bg-[#070D14] sm:border sm:border-emerald-500/10 sm:rounded-[24px] shadow-2xl relative h-[100dvh] sm:h-[720px] overflow-hidden flex flex-col">
        {/* Subtle top phone speaker cap */}
        <div className="hidden sm:block absolute top-2 left-1/2 -translate-x-1/2 w-16 h-4 bg-[#04080F] rounded-full border border-emerald-500/5 z-50"></div>

        {/* Outer ambient container glow */}
        <div className="absolute top-[-100px] right-[-100px] w-[300px] h-[300px] bg-emerald-500/5 rounded-full blur-[80px] pointer-events-none"></div>
        <div className="absolute bottom-[-100px] left-[-100px] w-[300px] h-[300px] bg-amber-500/5 rounded-full blur-[80px] pointer-events-none"></div>

        {/* Active view area */}
        <div className="flex-1 overflow-y-auto px-1 pt-4 pb-20 scrollbar-thin">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="w-full"
            >
              {renderActiveTab()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* In-app Salawat Reminder Toast Overlay */}
        <AnimatePresence>
          {showSalawatToast && (
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className="absolute bottom-20 left-4 right-4 bg-[#070D14]/95 border border-amber-500/30 rounded-2xl p-4 shadow-2xl z-50 text-center flex flex-col items-center gap-2"
              dir="rtl"
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-emerald-500 to-amber-500"></div>
              <span className="text-xl animate-pulse">🕌</span>
              <h3 className="font-sans font-extrabold text-[11px] text-amber-400 tracking-wider">تذكير بالصلاة على النبي ﷺ</h3>
              <p className="font-serif text-sm text-gray-100 leading-relaxed max-w-[260px]">
                اللهم صلِّ وسلِّم وبارك على نبينا محمد ﷺ
              </p>
              <button
                id="btn-dismiss-salawat"
                onClick={() => setShowSalawatToast(false)}
                className="mt-1 px-5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-300 font-sans font-bold text-[10px] rounded-full cursor-pointer transition-all active:scale-95"
              >
                صلّيتُ عليه ﷺ
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation bar fixed to the bottom of our viewport */}
        <BottomNav currentTab={currentTab} setTab={setTab} />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <FirebaseProvider>
      <MainAppContent />
    </FirebaseProvider>
  );
}
