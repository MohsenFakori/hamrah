// utils/money.js — واحد پول (STD-6.4، STD-2.2): پایه‌ی ذخیره ریالِ صحیح (BIGINT منطقی)،
// تومان فقط نمایش (IRR÷۱۰). یک تنظیم یکتا برای نمایش «و» ورود.
// توابع خالص.

import { faDigits, groupThousands, parseDigits, formatDecimal } from './digits.js';
import { intToFaWords } from './words-fa.js';

export const DISPLAY_UNITS = [
  { key: 'toman', labelKey: 'unit.toman', factor: 0.1, wordUnit: 'تومان' },        // ۱ ریال → ۰٫۱ تومان
  { key: 'rial', labelKey: 'unit.rial', factor: 1, wordUnit: 'ریال' },
  { key: 'hezar_toman', labelKey: 'unit.hezarToman', factor: 0.0001, wordUnit: 'هزار تومان' },
  { key: 'hezar_rial', labelKey: 'unit.hezarRial', factor: 0.001, wordUnit: 'هزار ریال' },
  { key: 'milion_toman', labelKey: 'unit.milionToman', factor: 0.0000001, wordUnit: 'میلیون تومان' },
  { key: 'milion_rial', labelKey: 'unit.milionRial', factor: 0.000001, wordUnit: 'میلیون ریال' },
];

export function unitByKey(key) {
  return DISPLAY_UNITS.find((u) => u.key === key) || DISPLAY_UNITS[0];
}

/** مقدار ریالی صحیح → عدد اعشاری در واحد نمایش */
export function irrToUnit(IRR, unitKey) {
  const u = unitByKey(unitKey);
  return IRR * u.factor;
}

/** مقدار در واحد ورود (رشته‌ی کاربر) → ریال صحیح؛ null اگر نامعتبر */
export function unitInputToIRR(input, unitKey) {
  const parsed = parseInputNumber(input);
  if (parsed === null) return null;
  const u = unitByKey(unitKey);
  return Math.round(parsed / u.factor);
}

/** ورودی اعشاری: رقم‌های فارسی/انگلیسی + ممیز (٫ یا .) */
export function parseInputNumber(input) {
  const normalized = String(input ?? '')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/٫/g, '.')
    .replace(/[٬,\s']/g, '');
  if (normalized === '' || normalized === '.') return null;
  if (!/^\d*\.?\d*$/.test(normalized)) return null;
  const n = parseFloat(normalized);
  return Number.isFinite(n) ? n : null;
}

/**
 * نمایش مبلغ ریالی در واحد فعال با هزارگان فارسی.
 * rounded=true (پیش‌فرض): واحد صحیح (تومان/ریال)؛ برای میلیون‌ها یک رقم اعشار.
 */
export function formatIRR(IRR, unitKey, opts = {}) {
  const u = unitByKey(unitKey);
  const v = IRR * u.factor;
  if (u.key === 'milion_toman' || u.key === 'milion_rial') {
    const s = formatDecimal(Math.round(v * 10) / 10, 1);
    return `${s} ${u.wordUnit}`;
  }
  const rounded = opts.exact ? v : Math.round(v);
  return `${faDigits(groupThousands(Math.round(rounded)))} ${u.wordUnit}`;
}

/** فقط عدد بدون واحد (برای کارت‌های فشرده) */
export function formatIRRShort(IRR, unitKey) {
  const u = unitByKey(unitKey);
  const v = IRR * u.factor;
  if (Math.abs(v) >= 1_000_000_000) return `${formatDecimal(v / 1_000_000_000, 1)} میلیارد`;
  if (Math.abs(v) >= 1_000_000) return `${formatDecimal(v / 1_000_000, 1)}م`;
  if (Math.abs(v) >= 1_000) return `${formatDecimal(v / 1_000, 0)}ه`;
  return faDigits(groupThousands(Math.round(v)));
}

/** مبلغ به حروف فارسی در واحد فعال (STD-6.3) */
export function irrToWords(IRR, unitKey) {
  const u = unitByKey(unitKey);
  // برای واحد میلیونی: مقدار صحیحِ واحد پایه (تومان/ریال) را حروفی می‌کنیم تا متن طبیعی باشد
  if (u.key === 'milion_toman' || u.key === 'milion_rial') {
    const base = Math.round((u.key === 'milion_toman' ? IRR * 0.1 : IRR));
    const w = intToFaWords(base);
    return w ? `${w} ${u.wordUnit === 'میلیون تومان' ? 'تومان' : 'ریال'}` : '';
  }
  const v = Math.round(IRR * u.factor);
  const w = intToFaWords(v);
  return w ? `${w} ${u.wordUnit}` : '';
}

/** ریال → دلار با نرخ (نرخ: ریال به ازای هر دلار) */
export function irrToUsd(IRR, usdRate) {
  return IRR / usdRate;
}

/** دلار → ریال */
export function usdToIrr(usd, usdRate) {
  return Math.round(usd * usdRate);
}

/** نمایش مبلغ دلاری: ۱۵۰٬۰۰۰ دلار */
export function formatUsd(usd, opts = {}) {
  const v = opts.compact && Math.abs(usd) >= 1000 ? `${formatDecimal(usd / 1000, 1)} هزار` : faDigits(groupThousands(Math.round(usd)));
  return `${v} دلار`;
}
