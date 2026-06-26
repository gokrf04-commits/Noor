import React, { useState, useEffect } from "react";
import { calculateQiblaDirection, requestOrientationPermission } from "../utils/qibla";
import { Compass, HelpCircle, MapPin, RefreshCw, Smartphone, Check } from "lucide-react";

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

export const QiblaView: React.FC = () => {
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({ lat: 21.4225, lng: 39.8262 }); // Default Mecca
  const [qiblaAngle, setQiblaAngle] = useState<number>(0);
  const [heading, setHeading] = useState<number>(0); // dynamic phone orientation
  const [gpsLoading, setGpsLoading] = useState<boolean>(false);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);

  // Manual compass fallback rotation for web/desktop
  const [manualHeading, setManualHeading] = useState<number>(0);
  const [isSupported, setIsSupported] = useState<boolean>(false);

  // Calculate Qibla bearing when location updates
  useEffect(() => {
    const angle = calculateQiblaDirection(coords.lat, coords.lng);
    setQiblaAngle(angle);
  }, [coords]);

  // Request location for Qibla calculation
  const getGps = () => {
    setGpsLoading(true);
    if (!navigator.geolocation) {
      setGpsLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setGpsLoading(false);
      },
      (err) => {
        console.error(err);
        setGpsLoading(false);
      }
    );
  };

  // Setup orientation listener on mount
  useEffect(() => {
    getGps();

    const handleOrientation = (e: DeviceOrientationEvent) => {
      // webkitCompassHeading is supported on iOS safari natively
      let compassHeading = (e as any).webkitCompassHeading;
      
      if (compassHeading === undefined) {
        // Fallback for Android using alpha rotation
        if (e.alpha !== null) {
          compassHeading = 360 - e.alpha;
          setIsSupported(true);
        }
      } else {
        setIsSupported(true);
      }

      if (compassHeading !== undefined) {
        setHeading(Math.floor(compassHeading));
      }
    };

    const initOrientation = async () => {
      const granted = await requestOrientationPermission();
      setPermissionGranted(granted);
      if (granted) {
        window.addEventListener("deviceorientation", handleOrientation);
      }
    };

    initOrientation();

    return () => {
      window.removeEventListener("deviceorientation", handleOrientation);
    };
  }, []);

  // Compute absolute pointing error
  const currentHeading = isSupported ? heading : manualHeading;
  const qiblaDelta = (qiblaAngle - currentHeading + 360) % 360;
  const isAligned = Math.abs(qiblaDelta) <= 4 || Math.abs(qiblaDelta - 360) <= 4;

  return (
    <div className="w-full px-3 text-right max-w-md mx-auto" dir="rtl">
      {/* Header */}
      <div className="my-3 px-1 flex justify-between items-center">
        <div>
          <h1 className="font-sans font-bold text-sm text-gray-100">بوصلة القبلة</h1>
          <p className="text-[9px] text-gray-400 font-sans">تحديد دقيق لقبلة الصلاة الفريضة</p>
        </div>

        {/* GPS or Manual City selector pill */}
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#0F1D1A]/60 border border-emerald-500/10 text-emerald-400 text-[8px] font-sans hover:bg-[#0D1C1B]/80 transition-all">
          {gpsLoading ? <RefreshCw className="w-3 h-3 text-emerald-400 animate-spin" /> : <MapPin className="w-3 h-3 text-amber-500" />}
          <select
            id="select-city-qibla"
            onChange={(e) => {
              const val = e.target.value;
              if (val === "gps") {
                getGps();
              } else {
                const city = PRESET_CITIES.find((c) => c.name === val);
                if (city) {
                  setCoords({ lat: city.lat, lng: city.lng });
                }
              }
            }}
            value={PRESET_CITIES.find(c => Math.abs(c.lat - coords.lat) < 0.01 && Math.abs(c.lng - coords.lng) < 0.01)?.name || "gps"}
            className="bg-transparent border-none text-emerald-400 text-[8px] font-sans focus:outline-none cursor-pointer max-w-[100px] truncate"
            dir="rtl"
          >
            <option value="gps" className="bg-[#070D14] text-emerald-400">🌐 تلقائي (GPS)</option>
            {PRESET_CITIES.map((city) => (
              <option key={city.name} value={city.name} className="bg-[#070D14] text-gray-300">
                {city.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Compass Stage */}
      <div className="relative overflow-hidden rounded-xl bg-[#091018] border border-emerald-500/10 p-4 shadow-xl mb-4 text-center flex flex-col items-center justify-center">
        {/* Alignment Glow Card */}
        <div className={`p-1.5 rounded-full text-[9px] font-sans font-bold border transition-all mb-4 ${
          isAligned
            ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300 animate-pulse scale-105"
            : "bg-amber-500/5 border-amber-500/10 text-amber-400"
        }`}>
          {isAligned ? (
            <span className="flex items-center gap-1 px-2 py-0.5">
              <Check className="w-3 h-3 stroke-[3px]" /> اتجاه القبلة صحيح!
            </span>
          ) : (
            <span>قم بتدوير الهاتف باتجاه السهم الذهبي</span>
          )}
        </div>

        {/* Dynamic Compass Face Container */}
        <div className="relative w-40 h-40 my-2 flex items-center justify-center">
          {/* Compass Rose dial background rotating with Heading */}
          <div
            id="compass-dial"
            style={{ transform: `rotate(${-currentHeading}deg)`, transition: isSupported ? "transform 0.15s ease-out" : "transform 0.3s ease-out" }}
            className="absolute w-full h-full rounded-full border border-emerald-500/10 bg-gradient-to-br from-[#0F1D1A] to-black flex items-center justify-center"
          >
            {/* Cardinal points */}
            <span className="absolute top-2 text-[8px] font-mono font-bold text-red-500">N</span>
            <span className="absolute bottom-2 text-[8px] font-mono font-bold text-gray-400">S</span>
            <span className="absolute right-2 text-[8px] font-mono font-bold text-gray-400">E</span>
            <span className="absolute left-2 text-[8px] font-mono font-bold text-gray-400">W</span>

            {/* Inner concentric ring */}
            <div className="w-32 h-32 rounded-full border border-emerald-500/5 flex items-center justify-center">
              <div className="w-24 h-24 rounded-full border border-emerald-500/10"></div>
            </div>
          </div>

          {/* Golden Qibla Needle pointing directly to Kaaba (rotates according to qiblaAngle - currentHeading) */}
          <div
            id="qibla-needle"
            style={{ transform: `rotate(${qiblaAngle - currentHeading}deg)`, transition: isSupported ? "transform 0.15s ease-out" : "transform 0.3s ease-out" }}
            className="absolute w-full h-full pointer-events-none flex items-center justify-center"
          >
            {/* Elegant Golden Pointer Arrow */}
            <div className="relative w-2 h-20 -top-10 flex flex-col items-center">
              <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[12px] border-b-amber-400 drop-shadow-[0_0_6px_rgba(245,158,11,0.6)]"></div>
              <div className="w-1 bg-amber-400 h-10"></div>
              {/* Kaaba mini-icon at pointer */}
              <div className="absolute -top-4 w-4 h-4 bg-black border border-amber-500 text-[6px] text-amber-400 rounded flex items-center justify-center font-sans font-bold">
                كعبة
              </div>
            </div>
          </div>

          {/* Compass Center Cap Pin */}
          <div className="w-4 h-4 rounded-full bg-amber-400 border-2 border-[#091018] z-10 shadow-md"></div>
        </div>

        {/* Angular statistics detail */}
        <div className="grid grid-cols-2 gap-4 w-full border-t border-emerald-500/5 pt-3 mt-4">
          <div className="text-right">
            <span className="text-[8px] text-gray-500 block">زاوية الانحراف</span>
            <span className="font-mono text-xs font-bold text-gray-200">{Math.floor(qiblaAngle)}°</span>
          </div>

          <div className="text-left" dir="ltr">
            <span className="text-[8px] text-gray-500 block">الاتجاه الحالي</span>
            <span className="font-mono text-xs font-bold text-amber-500">{Math.floor(currentHeading)}°</span>
          </div>
        </div>
      </div>

      {/* Web/Desktop manual fallback slider (Only visible if deviceorientation is not supported!) */}
      {!isSupported && (
        <div className="rounded-xl bg-[#0F1D1A]/30 border border-emerald-500/10 p-3 mb-3">
          <span className="text-[9px] text-amber-500 font-bold block mb-1 flex items-center gap-1">
            <Smartphone className="w-3 h-3 text-gray-400" /> محاكاة البوصلة التفاعلية
          </span>
          <p className="text-[9px] text-gray-400 leading-normal mb-2">
            جهازك الحالي لا يدعم حساسات الدوران المباشرة. يمكنك سحب المؤشر لمحاكاة تدوير الهاتف ورؤية اتجاه الكعبة الشريفة:
          </p>
          <input
            id="manual-heading-slider"
            type="range"
            min="0"
            max="359"
            value={manualHeading}
            onChange={(e) => setManualHeading(parseInt(e.target.value))}
            className="w-full accent-amber-500 h-1.5 bg-emerald-950 rounded-lg cursor-pointer"
          />
        </div>
      )}

      {/* Compass Calibration Guide Card */}
      <div className="rounded-xl bg-[#091018] border border-emerald-500/10 p-3">
        <span className="text-xs font-bold text-gray-200 mb-1.5 flex items-center gap-1">
          <HelpCircle className="w-3.5 h-3.5 text-amber-500" /> دليل معايرة البوصلة
        </span>
        <ul className="space-y-1 text-[9px] text-gray-400 font-sans list-disc pr-3 leading-relaxed">
          <li>تأكد من تفعيل إذن الـ GPS للحصول على إحداثيات وموقع القبلة الدقيق.</li>
          <li>ضع الهاتف بشكل أفقي مسطح تماماً على راحة يدك أو على الطاولة.</li>
          <li>ابتعد عن الأجهزة الكهربائية والمصادر المغناطيسية لتفادي التشويش.</li>
          <li>قم برسم شكل (8) بالهاتف في الهواء لتنشيط ومعايرة مستشعر البوصلة.</li>
        </ul>
      </div>
    </div>
  );
};
export default QiblaView;
