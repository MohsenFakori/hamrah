// utils/calendar.js — تقویم جلالی/میلادی (STD-6.5)، هفته از شنبه، تبدیل‌های دقیق با کبیسه
// الگوریتم استاندارد jalaali (چرخه‌ی ۳۳ ساله با نقاط شکست)؛ توابع خالص.

import { faDigits } from './digits.js';

const BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];

const div = (a, b) => ~~(a / b);
const mod = (a, b) => a - ~~(a / b) * b;

function jalCal(jy) {
  const bl = BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jm, jump = 0;
  if (jy < jp || jy >= BREAKS[bl - 1]) throw new Error('Invalid Jalaali year ' + jy);
  for (let i = 1; i < bl; i += 1) {
    jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}

function g2d(gy, gm, gd) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy, jm, jd) {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn) {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) {
      return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (jalCal(jy).leap === 1) k += 1;
  }
  return { jy, jm: 7 + div(k, 30), jd: mod(k, 30) + 1 };
}

export const JALALI_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
export const GREGORIAN_MONTHS_FA = ['ژانویه', 'فوریه', 'مارس', 'آپریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'];
// هفته از شنبه (STD-6.5)
export const WEEKDAYS_FA = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
export const WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

export function toJalaali(gy, gm, gd) { return d2j(g2d(gy, gm, gd)); }
export function toGregorian(jy, jm, jd) { return d2g(j2d(jy, jm, jd)); }
export function isLeapJalaaliYear(jy) { return jalCal(jy).leap === 0; }
export function jalaaliMonthLength(jy, jm) {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isLeapJalaaliYear(jy) ? 30 : 29;
}

/** تاریخ میلادی Date → {jy,jm,jd} */
export function dateToJalaali(date) {
  return toJalaali(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/** رشته‌ی استاندارد داخلی تاریخ: 'YYYY-MM-DD' میلادی (STD-2.4) */
export function toISODate(date) {
  const y = String(date.getFullYear()).padStart(4, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso, days) {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function daysBetween(isoA, isoB) {
  const a = parseISODate(isoA).getTime();
  const b = parseISODate(isoB).getTime();
  return Math.round((b - a) / 86400000);
}

/** شماره‌ی روز هفته با شنبه=۰ */
export function weekdayIndex(date) {
  return (date.getDay() + 1) % 7;
}

/** نمایش تاریخ کامل فارسی طبق تقویم فعال */
export function formatDateFa(iso, calendar = 'jalali', opts = {}) {
  if (!iso) return '';
  const d = parseISODate(iso);
  if (calendar === 'gregorian') {
    const s = `${faDigits(d.getDate())} ${GREGORIAN_MONTHS_FA[d.getMonth()]} ${faDigits(d.getFullYear())}`;
    return opts.weekday ? `${WEEKDAYS_FA[weekdayIndex(d)]}، ${s}` : s;
  }
  const j = dateToJalaali(d);
  const s = `${faDigits(j.jd)} ${JALALI_MONTHS[j.jm - 1]} ${faDigits(j.jy)}`;
  return opts.weekday ? `${WEEKDAYS_FA[weekdayIndex(d)]}، ${s}` : s;
}

/** نمایش کوتاه تاریخ (مثلاً ۱۱ آذر) */
export function formatDateShortFa(iso, calendar = 'jalali') {
  if (!iso) return '';
  const d = parseISODate(iso);
  if (calendar === 'gregorian') return `${faDigits(d.getDate())} ${GREGORIAN_MONTHS_FA[d.getMonth()]}`;
  const j = dateToJalaali(d);
  return `${faDigits(j.jd)} ${JALALI_MONTHS[j.jm - 1]}`;
}

/** تبدیل 'YYYY-MM-DD' میلادی به 'YYYY-MM-DD' جلالی (برای دیباگ و تست) */
export function isoToJalaliParts(iso) {
  const d = parseISODate(iso);
  return dateToJalaali(d);
}

/** نام ماهِ شمسی تاریخ فعلی */
export function jalaliMonthLabel(iso) {
  const j = isoToJalaliParts(iso);
  return `${JALALI_MONTHS[j.jm - 1]} ${faDigits(j.jy)}`;
}

/** امروز به وقت محلی */
export function todayISO() { return toISODate(new Date()); }

/** تاریخ UTC فعلی برای timestamp ها (STD-2.4: ثبت‌ها UTC) */
export function nowUTCISO() { return new Date().toISOString(); }

/** نمایش نسبی زمان فارسی: «همانا»، «۵ دقیقه پیش»… */
export function timeAgoFa(timestamp, now = Date.now()) {
  const sec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (sec < 60) return 'همین حالا';
  const min = Math.floor(sec / 60);
  if (min < 60) return faDigits(min) + ' دقیقه پیش';
  const hr = Math.floor(min / 60);
  if (hr < 24) return faDigits(hr) + ' ساعت پیش';
  const day = Math.floor(hr / 24);
  if (day < 30) return faDigits(day) + ' روز پیش';
  return formatDateShortFa(new Date(timestamp).toISOString().slice(0, 10));
}

/** ساعت HH:MM فارسی */
export function formatTimeFa(date) {
  const d = date instanceof Date ? date : new Date(date);
  return faDigits(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'));
}
