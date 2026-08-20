import { Coordinates, CalculationMethod, PrayerTimes, Madhab, SunnahTimes } from 'adhan';
import { format, isBefore, addDays } from 'date-fns';
import type { PrayerName, AppSettings } from '../types';

export const NAGPUR_COORDINATES = {
  latitude: 21.1458,
  longitude: 79.0882,
  city: 'Nagpur',
  region: 'Maharashtra',
  country: 'India',
  timezone: 'Asia/Kolkata',
};

export interface PrayerTimeInfo {
  name: PrayerName;
  arabicName: string;
  time: Date;
  formattedTime: string;
  isCurrent: boolean;
  isNext: boolean;
}

export interface DayPrayerSchedule {
  date: string;
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
  middleOfTheNight?: Date;
  lastThirdOfTheNight?: Date;
  prayers: PrayerTimeInfo[];
  nextPrayer: {
    name: PrayerName;
    time: Date;
    formattedTime: string;
    remainingMs: number;
    remainingFormatted: string;
    progressPercentage: number;
  } | null;
  currentPrayer: PrayerName | null;
}

export function getCalculationParameters(method: AppSettings['calculationMethod'], madhab: AppSettings['madhab']) {
  let params = CalculationMethod.Karachi(); // Karachi is standard for India / Indian Subcontinent

  switch (method) {
    case 'MWL':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'ISNA':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'Makkah':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'Egypt':
      params = CalculationMethod.Egyptian();
      break;
    case 'Karachi':
    default:
      params = CalculationMethod.Karachi();
      break;
  }

  if (madhab === 'Hanafi') {
    params.madhab = Madhab.Hanafi;
  } else {
    params.madhab = Madhab.Shafi;
  }

  return params;
}

export function calculatePrayerTimes(
  date: Date = new Date(),
  settings: Partial<AppSettings> = {}
): DayPrayerSchedule {
  const lat = settings.latitude ?? NAGPUR_COORDINATES.latitude;
  const lng = settings.longitude ?? NAGPUR_COORDINATES.longitude;
  const method = settings.calculationMethod ?? 'Karachi';
  const madhab = settings.madhab ?? 'Hanafi';

  const coordinates = new Coordinates(lat, lng);
  const params = getCalculationParameters(method, madhab);

  const prayerTimes = new PrayerTimes(coordinates, date, params);
  const sunnahTimes = new SunnahTimes(prayerTimes);

  const now = new Date();
  const dateStr = format(date, 'yyyy-MM-dd');

  // Next prayer logic
  const prayerList: { name: PrayerName; arabic: string; time: Date }[] = [
    { name: 'Fajr', arabic: 'الفجر', time: prayerTimes.fajr },
    { name: 'Dhuhr', arabic: 'الظهر', time: prayerTimes.dhuhr },
    { name: 'Asr', arabic: 'العصر', time: prayerTimes.asr },
    { name: 'Maghrib', arabic: 'المغرب', time: prayerTimes.maghrib },
    { name: 'Isha', arabic: 'العشاء', time: prayerTimes.isha },
  ];

  let currentPrayer: PrayerName | null = null;
  let nextPrayerInfo: DayPrayerSchedule['nextPrayer'] = null;

  // Determine next prayer for today or tomorrow's Fajr
  let foundNext = false;
  for (let i = 0; i < prayerList.length; i++) {
    const p = prayerList[i];
    if (isBefore(now, p.time)) {
      const prevPrayer = i > 0 ? prayerList[i - 1] : null;
      const prevTime = prevPrayer ? prevPrayer.time.getTime() : prayerTimes.fajr.getTime() - 4 * 60 * 60 * 1000;
      const totalInterval = p.time.getTime() - prevTime;
      const elapsed = Math.max(0, now.getTime() - prevTime);
      const progress = Math.min(100, Math.max(0, (elapsed / totalInterval) * 100));

      const diffMs = p.time.getTime() - now.getTime();
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diffMs % (1000 * 60)) / 1000);

      const remString = hours > 0 
        ? `${hours}h ${mins}m ${secs}s`
        : `${mins}m ${secs}s`;

      nextPrayerInfo = {
        name: p.name,
        time: p.time,
        formattedTime: format(p.time, 'hh:mm a'),
        remainingMs: diffMs,
        remainingFormatted: remString,
        progressPercentage: Math.round(progress),
      };
      currentPrayer = i > 0 ? prayerList[i - 1].name : null;
      foundNext = true;
      break;
    }
  }

  // If all prayers today have passed, next prayer is tomorrow's Fajr
  if (!foundNext) {
    currentPrayer = 'Isha';
    const tomorrow = addDays(date, 1);
    const tomorrowPrayerTimes = new PrayerTimes(coordinates, tomorrow, params);
    const diffMs = tomorrowPrayerTimes.fajr.getTime() - now.getTime();
    const hours = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60)));
    const mins = Math.max(0, Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60)));
    const secs = Math.max(0, Math.floor((diffMs % (1000 * 60)) / 1000));

    const prevTime = prayerTimes.isha.getTime();
    const totalInterval = tomorrowPrayerTimes.fajr.getTime() - prevTime;
    const elapsed = Math.max(0, now.getTime() - prevTime);
    const progress = Math.min(100, Math.max(0, (elapsed / totalInterval) * 100));

    nextPrayerInfo = {
      name: 'Fajr',
      time: tomorrowPrayerTimes.fajr,
      formattedTime: format(tomorrowPrayerTimes.fajr, 'hh:mm a'),
      remainingMs: diffMs,
      remainingFormatted: `${hours}h ${mins}m ${secs}s`,
      progressPercentage: Math.round(progress),
    };
  }

  const prayers: PrayerTimeInfo[] = prayerList.map((p) => ({
    name: p.name,
    arabicName: p.arabic,
    time: p.time,
    formattedTime: format(p.time, 'hh:mm a'),
    isCurrent: currentPrayer === p.name,
    isNext: nextPrayerInfo?.name === p.name,
  }));

  return {
    date: dateStr,
    fajr: prayerTimes.fajr,
    sunrise: prayerTimes.sunrise,
    dhuhr: prayerTimes.dhuhr,
    asr: prayerTimes.asr,
    maghrib: prayerTimes.maghrib,
    isha: prayerTimes.isha,
    middleOfTheNight: sunnahTimes.middleOfTheNight,
    lastThirdOfTheNight: sunnahTimes.lastThirdOfTheNight,
    prayers,
    nextPrayer: nextPrayerInfo,
    currentPrayer,
  };
}

export function getHijriDate(date: Date = new Date()): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
    return formatted;
  } catch {
    return '1448 AH';
  }
}
