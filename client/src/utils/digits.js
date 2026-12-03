// utils/digits.js — تبدیل ارقام فارسی/عربی/انگلیسی و جداکننده‌ی هزارگان (STD-6.2، STD-6.3)
// توابع خالص؛ بدون وابستگی به DOM.

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** تبدیل رقم‌های لاتین به فارسی */
export function faDigits(value) {
  return String(value ?? '').replace(/[0-9]/g, (d) => FA_DIGITS[+d]);
}

/** تبدیل رقم‌های فارسی و عربی‌هندی به لاتین */
export function enDigits(value) {
  return String(value ?? '')
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
}

/** نرمال‌سازی ورودی عددی: رقم‌های فارسی/عربی → لاتین، حذف جداکننده‌ها و فاصله‌ها */
export function parseDigits(value) {
  const normalized = enDigits(value).replace(/[٬,٫\s']/g, '');
  if (normalized === '') return null;
  if (!/^\d+$/.test(normalized)) return null;
  return normalized.replace(/^0+(?=\d)/, '');
}

/** جداکننده‌ی هزارگان سه‌رقمی روی رقم‌های لاتین */
export function groupThousands(numStr) {
  const s = String(numStr);
  const negative = s.startsWith('-');
  const body = negative ? s.slice(1) : s;
  const grouped = body.replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  return (negative ? '-' : '') + grouped;
}

/** عدد با جداکننده‌ی هزارگان و ارقام فارسی (نمایش استاندارد اپ) */
export function formatNumber(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '۰';
  return faDigits(groupThousands(Math.trunc(Number(value))));
}

/** نمایش اعشار (مثلاً مقدار طلا) با حداکثر n رقم اعشار و ارقام فارسی */
export function formatDecimal(value, maxFrac = 3) {
  const n = Number(value);
  if (Number.isNaN(n)) return '۰';
  const fixed = n.toFixed(maxFrac).replace(/\.?0+$/, '');
  const [int, frac] = fixed.split('.');
  const intFa = faDigits(Number(int).toLocaleString('en-US'));
  return frac ? `${intFa}٫${faDigits(frac)}` : intFa;
}

/** تبدیل درصد به نمایش فارسی، مثلاً ۷۲٫۵٪ */
export function formatPercent(value, maxFrac = 1) {
  const n = Number(value);
  const fixed = (Math.round(n * 10 ** maxFrac) / 10 ** maxFrac).toFixed(maxFrac).replace(/\.?0+$/, '');
  return faDigits(fixed) + '٪';
}
