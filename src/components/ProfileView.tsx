import React, { useState } from "react";
import { useFirebase } from "./FirebaseProvider";
import { AppSettings, Achievement } from "../types";
import { CALC_METHODS } from "../utils/prayerCalculator";
import { Award, Flame, Settings, LogIn, LogOut, CheckCircle2, Volume2, ShieldAlert, BadgeCheck, Bell, Shield } from "lucide-react";

interface ProfileViewProps {
  settings: AppSettings;
  updateSettings: (s: Partial<AppSettings>) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ settings, updateSettings }) => {
  const { user, signInWithGoogle, logout, isFirebaseAvailable } = useFirebase();
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Define achievements
  const achievements: Achievement[] = [
    {
      id: "a_1",
      title: "مقيم الصلاة",
      description: "حافظ على الصلوات الخمس في أول يوم بنجاح.",
      icon: "🕌",
      unlockedAt: user && user.streaks > 0 ? new Date().toISOString() : null,
      progress: user && user.streaks > 0 ? 1 : 0,
      maxProgress: 1
    },
    {
      id: "a_2",
      title: "الذاكرين الله كثيراً",
      description: "أكمل ورد أذكار الصباح والمساء بالكامل.",
      icon: "📿",
      unlockedAt: user && user.streaks > 1 ? new Date().toISOString() : null,
      progress: user && user.streaks > 1 ? 2 : 1,
      maxProgress: 2
    },
    {
      id: "a_3",
      title: "المثابر الصالح",
      description: "حقق تتابع طاعات متصل لمده ٣ أيام متتالية.",
      icon: "🌟",
      unlockedAt: user && user.streaks >= 3 ? new Date().toISOString() : null,
      progress: Math.min(3, user?.streaks || 0),
      maxProgress: 3
    }
  ];

  const handleSaveNotification = () => {
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  return (
    <div className="w-full px-3 text-right max-w-md mx-auto" dir="rtl">
      {/* Header */}
      <div className="my-3 px-1">
        <h1 className="font-sans font-bold text-sm text-gray-100">المرشد والإعدادات</h1>
        <p className="text-[9px] text-gray-400 font-sans">تتبع الإنجازات وضبط خصائص الأذان والتنبيهات</p>
      </div>

      {/* 1. Account Sync / Google Login Card */}
      <div className="rounded-xl bg-[#091018] border border-emerald-500/10 p-3 mb-3 text-center">
        {user && user.uid !== "local_user" ? (
          <div className="flex flex-col items-center">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full border border-amber-500/30 mb-2"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center font-sans font-bold text-xs mb-2">
                {user.displayName.slice(0, 2)}
              </div>
            )}
            <span className="text-xs font-bold text-gray-200 block">{user.displayName}</span>
            <span className="text-[8px] text-gray-500 font-sans">{user.email}</span>

            {/* Sync Badge */}
            <span className="mt-1 text-[7px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 inline-flex items-center gap-0.5 font-sans">
              <BadgeCheck className="w-2.5 h-2.5 text-amber-500" /> طاعاتك متزامنة مع السحاب
            </span>

            <button
              id="btn-logout"
              onClick={logout}
              className="mt-3 flex items-center gap-1.5 text-[9px] text-red-400 hover:text-red-300 font-sans cursor-pointer bg-red-500/5 px-2 py-1 rounded border border-red-500/10"
            >
              <LogOut className="w-3 h-3" /> تسجيل الخروج
            </button>
          </div>
        ) : (
          <div className="py-2 px-1">
            <span className="text-[10px] text-gray-400 block mb-2 font-sans">
              سجل دخولك لحفظ إحصاءات تسبيحك ووردك القرآني ومزامنتها تلقائياً مع السحاب
            </span>

            <button
              id="btn-login"
              onClick={signInWithGoogle}
              className="w-full py-1.5 rounded bg-emerald-500 hover:bg-emerald-600 text-[#070D14] font-sans font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 stroke-[2.5px]" />
              <span>مزامنة الطاعات بحساب جوجل</span>
            </button>

            {!isFirebaseAvailable && (
              <span className="text-[7px] text-amber-500 block mt-1.5 font-sans">
                * يعمل الآن في الوضع المحلي الذكي (أوفلاين) بشكل مثالي.
              </span>
            )}
          </div>
        )}
      </div>

      {/* 2. Achievements and badges */}
      <div className="rounded-xl bg-[#091018] border border-emerald-500/10 p-3 mb-3">
        <span className="text-xs font-bold text-gray-200 mb-2 flex items-center gap-1">
          <Award className="w-4 h-4 text-amber-400" /> أوسمة الطاعة المتكاملة
        </span>

        <div className="space-y-2 mt-2">
          {achievements.map((ach) => {
            const isUnlocked = ach.unlockedAt !== null;
            return (
              <div
                key={ach.id}
                className={`p-2 rounded-lg border transition-all flex items-center justify-between gap-3 ${
                  isUnlocked
                    ? "bg-emerald-500/5 border-emerald-500/20"
                    : "bg-[#0F1D1A]/10 border-transparent opacity-60"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-lg">{ach.icon}</span>
                  <div className="text-right">
                    <span className={`text-[10px] font-bold ${isUnlocked ? "text-amber-400" : "text-gray-400"}`}>
                      {ach.title}
                    </span>
                    <p className="text-[8px] text-gray-500 max-w-[180px] leading-relaxed">{ach.description}</p>
                  </div>
                </div>

                <div className="text-left font-mono">
                  {isUnlocked ? (
                    <span className="text-[8px] bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 px-1.5 py-0.5 rounded-full font-sans font-bold">
                      مكتمل
                    </span>
                  ) : (
                    <span className="text-[8px] text-gray-500">
                      {ach.progress}/{ach.maxProgress}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Settings Screen details */}
      <div className="rounded-xl bg-[#091018] border border-emerald-500/10 p-3">
        <span className="text-xs font-bold text-gray-200 mb-2 flex items-center gap-1 border-b border-emerald-500/10 pb-1.5">
          <Settings className="w-4 h-4 text-amber-500" /> إعدادات التطبيق والأذان
        </span>

        <div className="space-y-3 mt-3">
          {/* Adhan enabled */}
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-gray-300 font-sans">تفعيل أذان الصلوات</span>
            <input
              id="checkbox-adhan"
              type="checkbox"
              checked={settings.adhanEnabled}
              onChange={(e) => {
                updateSettings({ adhanEnabled: e.target.checked });
                handleSaveNotification();
              }}
              className="w-3.5 h-3.5 accent-amber-500 bg-emerald-950 rounded border-emerald-500/25"
            />
          </div>

          {/* Adhan Voice select */}
          {settings.adhanEnabled && (
            <div className="flex justify-between items-center bg-black/20 p-2 rounded">
              <span className="text-[9px] text-gray-400 font-sans">صوت الأذان الافتراضي</span>
              <select
                id="select-adhan-voice"
                value={settings.adhanVoice}
                onChange={(e) => {
                  updateSettings({ adhanVoice: e.target.value });
                  handleSaveNotification();
                }}
                className="bg-[#091018] border border-emerald-500/10 text-[9px] text-gray-300 rounded p-1 font-sans focus:outline-none"
              >
                <option value="abdulbasit">الشيخ عبد الباسط</option>
                <option value="mishary">الشيخ مشاري العفاسي</option>
                <option value="madinah">أذان الحرم المدني</option>
              </select>
            </div>
          )}

          {/* Silent Mode toggle */}
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-gray-300 font-sans">وضع صامت تلقائي أثناء الصلاة</span>
            <input
              id="checkbox-silent-mode"
              type="checkbox"
              checked={settings.silentModeDuringPrayer}
              onChange={(e) => {
                updateSettings({ silentModeDuringPrayer: e.target.checked });
                handleSaveNotification();
              }}
              className="w-3.5 h-3.5 accent-amber-500 bg-emerald-950 rounded border-emerald-500/25"
            />
          </div>

          {/* Periodic Salawat reminder interval */}
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-gray-300 font-sans">تذكير "صلِّ على محمد ﷺ"</span>
            <select
              id="select-salawat-interval"
              value={settings.salawatInterval}
              onChange={(e) => {
                updateSettings({ salawatInterval: parseInt(e.target.value, 10) });
                handleSaveNotification();
              }}
              className="bg-[#091018] border border-emerald-500/10 text-[9px] text-gray-300 rounded p-1 font-sans focus:outline-none"
            >
              <option value="0">إيقاف</option>
              <option value="30">كل ٣٠ دقيقة</option>
              <option value="60">كل ساعة</option>
              <option value="120">كل ساعتين</option>
            </select>
          </div>

          {/* Periodic Salawat reminder voice/sound select */}
          {settings.salawatInterval > 0 && (
            <>
              <div className="flex justify-between items-center bg-black/25 p-2 rounded border border-emerald-500/5 gap-2">
                <span className="text-[10px] text-amber-400 font-sans font-bold">صوت تذكير الصلاة على النبي</span>
                <select
                  id="select-salawat-voice"
                  value={settings.salawatVoice || "vocal1"}
                  onChange={(e) => {
                    const val = e.target.value as any;
                    updateSettings({ salawatVoice: val });
                    handleSaveNotification();
                  }}
                  className="bg-[#091018] border border-emerald-500/10 text-[9px] text-gray-300 rounded p-1 font-sans focus:outline-none max-w-[170px]"
                >
                  <option value="vocal1">صوت بشري ١ (صلّوا على محمد)</option>
                  <option value="vocal2">صوت بشري ٢ (صلى الله عليه وسلم)</option>
                  <option value="vocal3">صوت بشري ٣ (اللهم صلّ على محمد)</option>
                  <option value="vocal4">صوت بشري ٤ (مكرر مؤثر)</option>
                  <option value="speech">النطق الآلي بالصوت العربي</option>
                  <option value="beep">نغمة جرس لطيفة</option>
                  <option value="custom">رابط صوت مخصص (MP3/WAV)</option>
                </select>
              </div>

              {/* Custom Voice URL Field */}
              {settings.salawatVoice === "custom" && (
                <div className="flex flex-col gap-1 bg-black/30 p-2 rounded border border-amber-500/10">
                  <span className="text-[8px] text-gray-400 font-sans text-right">أدخل رابط ملف صوتي مباشر (MP3/WAV):</span>
                  <input
                    id="input-salawat-custom-url"
                    type="text"
                    value={settings.salawatCustomUrl || ""}
                    onChange={(e) => {
                      updateSettings({ salawatCustomUrl: e.target.value });
                    }}
                    placeholder="https://example.com/sound.mp3"
                    className="bg-[#091018] border border-emerald-500/10 text-[8px] text-gray-300 rounded p-1 font-sans focus:outline-none w-full text-left"
                    dir="ltr"
                  />
                </div>
              )}

              {/* Testing Row */}
              <div className="flex gap-2 justify-end mt-1">
                <button
                  id="btn-test-salawat-sound"
                  onClick={() => {
                    if ((window as any).playSalawatSound) {
                      (window as any).playSalawatSound(settings.salawatVoice, settings.salawatCustomUrl);
                    }
                  }}
                  className="px-2 py-1 rounded bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-amber-400 text-[8px] font-sans font-bold flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Volume2 className="w-2.5 h-2.5" /> تجربة تشغيل الصوت
                </button>

                <button
                  id="btn-test-salawat-notif"
                  onClick={() => {
                    if ("Notification" in window) {
                      if (Notification.permission === "default") {
                        Notification.requestPermission().then((permission) => {
                          if (permission === "granted" && (window as any).triggerTestNotification) {
                            (window as any).triggerTestNotification(
                              "صلّوا على رسول الله ﷺ",
                              "اللهم صلّ وسلم وبارك على نبينا محمد ﷺ"
                            );
                          }
                        });
                      } else if (Notification.permission === "granted" && (window as any).triggerTestNotification) {
                        (window as any).triggerTestNotification(
                          "صلّوا على رسول الله ﷺ",
                          "اللهم صلّ وسلم وبارك على نبينا محمد ﷺ"
                        );
                      } else {
                        alert("يرجى تفعيل إذن الإشعارات للموقع أولاً من إعدادات المتصفح");
                      }
                    }
                  }}
                  className="px-2 py-1 rounded bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 text-[8px] font-sans font-bold flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Bell className="w-2.5 h-2.5" /> إرسال إشعار تجريبي
                </button>
              </div>
            </>
          )}

          {/* Calculation Method */}
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-gray-300 font-sans">طريقة الحساب الفلكي</span>
            <select
              id="select-calc-method"
              value={settings.calculationMethod}
              onChange={(e) => {
                updateSettings({ calculationMethod: e.target.value });
                handleSaveNotification();
              }}
              className="bg-[#091018] border border-emerald-500/10 text-[9px] text-gray-300 rounded p-1 font-sans focus:outline-none max-w-[120px] truncate"
            >
              {Object.entries(CALC_METHODS).map(([key, method]) => (
                <option key={key} value={key}>
                  {method.name}
                </option>
              ))}
            </select>
          </div>

          {/* Font Size setting */}
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-gray-300 font-sans">حجم الخط الافتراضي</span>
            <select
              id="select-font-size"
              value={settings.fontSize || 'lg'}
              onChange={(e) => {
                updateSettings({ fontSize: e.target.value as any });
                handleSaveNotification();
              }}
              className="bg-[#091018] border border-emerald-500/10 text-[9px] text-gray-300 rounded p-1 font-sans focus:outline-none"
            >
              <option value="sm">صغير</option>
              <option value="md">متوسط</option>
              <option value="lg">كبير (افتراضي)</option>
              <option value="xl">ضخم</option>
            </select>
          </div>
        </div>

        {/* Dynamic Save Notification Banner */}
        {saveSuccess && (
          <div className="mt-3 p-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-center text-[8px] text-emerald-400 font-sans">
            تم حفظ تفضيلاتك بنجاح!
          </div>
        )}
      </div>
    </div>
  );
};
export default ProfileView;
