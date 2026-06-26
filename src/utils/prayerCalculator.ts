import { PrayerTimes } from "../types";

// Helper mathematical functions
function dtr(d: number): number { return (d * Math.PI) / 180.0; }
function rtd(r: number): number { return (r * 180.0) / Math.PI; }
function sin(d: number): number { return Math.sin(dtr(d)); }
function cos(d: number): number { return Math.cos(dtr(d)); }
function tan(d: number): number { return Math.tan(dtr(d)); }
function asin(x: number): number { return rtd(Math.asin(x)); }
function acos(x: number): number { return rtd(Math.acos(x)); }
function atan(x: number): number { return rtd(Math.atan(x)); }
function atan2(y: number, x: number): number { return rtd(Math.atan2(y, x)); }

// Fix angle in 0..360 range
function fixAngle(a: number): number {
  a = a - 360.0 * Math.floor(a / 360.0);
  return a < 0 ? a + 360.0 : a;
}

// Fix hour in 0..24 range
function fixHour(h: number): number {
  h = h - 24.0 * Math.floor(h / 24.0);
  return h < 0 ? h + 24.0 : h;
}

export interface CalculationParams {
  fajrAngle: number;
  ishaAngle: number;
  ishaInterval: number; // 0 if angle is used, otherwise minutes after Maghrib
}

export const CALC_METHODS: { [key: string]: { name: string; params: CalculationParams } } = {
  UmmAlQura: {
    name: "أم القرى (مكة المكرمة)",
    params: { fajrAngle: 18.5, ishaAngle: 0, ishaInterval: 90 },
  },
  Egypt: {
    name: "الهيئة المصرية العامة للمساحة",
    params: { fajrAngle: 19.5, ishaAngle: 17.5, ishaInterval: 0 },
  },
  MWL: {
    name: "رابطة العالم الإسلامي",
    params: { fajrAngle: 18.0, ishaAngle: 17.0, ishaInterval: 0 },
  },
  ISNA: {
    name: "الجمعية الإسلامية لأمريكا الشمالية",
    params: { fajrAngle: 15.0, ishaAngle: 15.0, ishaInterval: 0 },
  },
  Karachi: {
    name: "جامعة العلوم الإسلامية بكراتشي",
    params: { fajrAngle: 18.0, ishaAngle: 18.0, ishaInterval: 0 },
  },
};

// Calculate offline prayer times
export function calculatePrayerTimes(
  date: Date,
  lat: number,
  lng: number,
  timezoneOffset: number, // in hours, e.g. +3 for KSA
  methodKey: string = "UmmAlQura"
): PrayerTimes {
  const method = CALC_METHODS[methodKey] || CALC_METHODS.UmmAlQura;
  const params = method.params;

  // Day of year
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();

  // Simple astronomical Julian Date approximation
  const J1970 = 2440587.5;
  const msInDay = 86400000;
  const jd = (date.getTime() - date.getTimezoneOffset() * 60000) / msInDay + J1970;

  // Julian century
  const T = (jd - 2451545.0) / 36525.0;

  // Sun mean longitude
  const L0 = fixAngle(280.46607 + 36000.7698 * T);
  // Sun mean anomaly
  const G = fixAngle(357.5291 + 35999.0503 * T);
  // Sun ecliptic longitude
  const lambda = fixAngle(L0 + 1.914602 * sin(G) + 0.019993 * sin(2 * G));
  // Obliquity of ecliptic
  const epsilon = 23.439291 - 0.0130041 * T;

  // Sun declination
  const declination = asin(sin(epsilon) * sin(lambda));
  // Sun right ascension
  let ra = atan2(cos(epsilon) * sin(lambda), cos(lambda));
  ra = fixAngle(ra) / 15.0;

  // Equation of time (in hours)
  const eqt = L0 / 15.0 - ra;

  // Solar noon (Dhuhr) in UT
  const baseNoon = 12.0 - eqt;
  const localNoon = fixHour(baseNoon - lng / 15.0 + timezoneOffset);

  // Hour Angle for a given altitude
  const getHourAngle = (alpha: number): number => {
    try {
      const numerator = sin(alpha) - sin(lat) * sin(declination);
      const denominator = cos(lat) * cos(declination);
      const val = numerator / denominator;
      if (val > 1 || val < -1) return 0; // Extreme latitude fallback
      return acos(val) / 15.0;
    } catch {
      return 0;
    }
  };

  // Fajr Hour Angle
  const fajrHA = getHourAngle(-params.fajrAngle);
  const localFajr = fixHour(localNoon - fajrHA);

  // Sunrise Hour Angle
  const sunriseHA = getHourAngle(-0.833);
  const localSunrise = fixHour(localNoon - sunriseHA);

  // Asr angle based on Shadow ratio (Shafi/Hanafi: Shafi ratio is 1)
  const shadowRatio = 1;
  const asrAngle = -asin(
    sin(asin(1 / (shadowRatio + tan(Math.abs(lat - declination)))))
  );
  const asrHA = getHourAngle(asrAngle);
  const localAsr = fixHour(localNoon + asrHA);

  // Maghrib (Sunset) Hour Angle
  const maghribHA = getHourAngle(-0.833);
  const localMaghrib = fixHour(localNoon + maghribHA);

  // Isha
  let localIsha = 0;
  if (params.ishaInterval > 0) {
    localIsha = fixHour(localMaghrib + params.ishaInterval / 60.0);
  } else {
    const ishaHA = getHourAngle(-params.ishaAngle);
    localIsha = fixHour(localNoon + ishaHA);
  }

  const formatTime = (hours: number): string => {
    const m = Math.floor((hours - Math.floor(hours)) * 60);
    const h = Math.floor(hours) % 24;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  };

  return {
    fajr: formatTime(localFajr),
    sunrise: formatTime(localSunrise),
    dhuhr: formatTime(localNoon),
    asr: formatTime(localAsr),
    maghrib: formatTime(localMaghrib),
    isha: formatTime(localIsha),
  };
}

export interface CountdownState {
  currentPrayer: string;
  nextPrayer: string;
  nextPrayerArabic: string;
  remainingTime: string;
  progressPercent: number;
}

export const PRAYERS_ARABIC: { [key: string]: string } = {
  fajr: "الفجر",
  sunrise: "الشروق",
  dhuhr: "الظهر",
  asr: "العصر",
  maghrib: "المغرب",
  isha: "العشاء",
};

export const PRAYER_ORDER = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];

export function getPrayerCountdown(times: PrayerTimes, currentDate: Date = new Date()): CountdownState {
  const currentMinutes = currentDate.getHours() * 60 + currentDate.getMinutes();
  const currentSeconds = currentDate.getSeconds();
  const totalCurrentSeconds = currentMinutes * 60 + currentSeconds;

  const getSeconds = (timeStr: string): number => {
    const [h, m] = timeStr.split(":").map(Number);
    return (h * 60 + m) * 60;
  };

  const timesInSeconds = {
    fajr: getSeconds(times.fajr),
    sunrise: getSeconds(times.sunrise),
    dhuhr: getSeconds(times.dhuhr),
    asr: getSeconds(times.asr),
    maghrib: getSeconds(times.maghrib),
    isha: getSeconds(times.isha),
  };

  let currentPrayer = "isha";
  let nextPrayer = "fajr";
  let nextPrayerTimeSeconds = timesInSeconds.fajr;
  let prevPrayerTimeSeconds = timesInSeconds.isha;
  let isNextDay = false;

  // Determine current and next prayer
  if (totalCurrentSeconds >= timesInSeconds.fajr && totalCurrentSeconds < timesInSeconds.sunrise) {
    currentPrayer = "fajr";
    nextPrayer = "sunrise";
    nextPrayerTimeSeconds = timesInSeconds.sunrise;
    prevPrayerTimeSeconds = timesInSeconds.fajr;
  } else if (totalCurrentSeconds >= timesInSeconds.sunrise && totalCurrentSeconds < timesInSeconds.dhuhr) {
    currentPrayer = "sunrise";
    nextPrayer = "dhuhr";
    nextPrayerTimeSeconds = timesInSeconds.dhuhr;
    prevPrayerTimeSeconds = timesInSeconds.sunrise;
  } else if (totalCurrentSeconds >= timesInSeconds.dhuhr && totalCurrentSeconds < timesInSeconds.asr) {
    currentPrayer = "dhuhr";
    nextPrayer = "asr";
    nextPrayerTimeSeconds = timesInSeconds.asr;
    prevPrayerTimeSeconds = timesInSeconds.dhuhr;
  } else if (totalCurrentSeconds >= timesInSeconds.asr && totalCurrentSeconds < timesInSeconds.maghrib) {
    currentPrayer = "asr";
    nextPrayer = "maghrib";
    nextPrayerTimeSeconds = timesInSeconds.maghrib;
    prevPrayerTimeSeconds = timesInSeconds.asr;
  } else if (totalCurrentSeconds >= timesInSeconds.maghrib && totalCurrentSeconds < timesInSeconds.isha) {
    currentPrayer = "maghrib";
    nextPrayer = "isha";
    nextPrayerTimeSeconds = timesInSeconds.isha;
    prevPrayerTimeSeconds = timesInSeconds.maghrib;
  } else {
    // It's after Isha, or before Fajr
    currentPrayer = "isha";
    nextPrayer = "fajr";
    nextPrayerTimeSeconds = timesInSeconds.fajr;
    prevPrayerTimeSeconds = timesInSeconds.isha;
    if (totalCurrentSeconds >= timesInSeconds.isha) {
      isNextDay = true;
    }
  }

  let diffSeconds = 0;
  let totalInterval = 0;

  if (isNextDay) {
    // Next Fajr is tomorrow
    const secondsInDay = 24 * 60 * 60;
    diffSeconds = (secondsInDay - totalCurrentSeconds) + timesInSeconds.fajr;
    totalInterval = (secondsInDay - timesInSeconds.isha) + timesInSeconds.fajr;
  } else if (nextPrayer === "fajr" && totalCurrentSeconds < timesInSeconds.fajr) {
    // Before Fajr on same day
    diffSeconds = timesInSeconds.fajr - totalCurrentSeconds;
    totalInterval = timesInSeconds.fajr + (24 * 60 * 60 - timesInSeconds.isha);
  } else {
    diffSeconds = nextPrayerTimeSeconds - totalCurrentSeconds;
    totalInterval = nextPrayerTimeSeconds - prevPrayerTimeSeconds;
  }

  // Formatting hours, minutes, seconds remaining
  const hours = Math.floor(diffSeconds / 3600);
  const minutes = Math.floor((diffSeconds % 3600) / 60);
  const seconds = diffSeconds % 60;

  const remainingTime = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  const elapsed = totalInterval - diffSeconds;
  const progressPercent = Math.min(100, Math.max(0, (elapsed / (totalInterval || 1)) * 100));

  return {
    currentPrayer,
    nextPrayer,
    nextPrayerArabic: PRAYERS_ARABIC[nextPrayer],
    remainingTime,
    progressPercent,
  };
}
