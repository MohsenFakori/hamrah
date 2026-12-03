// utils/words-fa.js — تبدیل عدد به حروف فارسی (STD-6.3) تا ۱۵ رقم
// پشتیبانی: اعداد صحیح نامنفی تا ۹۹۹ تریلیون؛ «صفر»، «یک»، «یازده»، «صد»، «هزار»، «میلیون»، «میلیارد»، «تریلیون».

const ONES = [
  '', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه',
  'ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده',
];
const TENS = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
const HUNDREDS = ['', 'صد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'شصد', 'هفتصد', 'هشتصد', 'نهصد'];
// «شصد» در فارسی رایج «ششصد» است:
HUNDREDS[6] = 'ششصد';

const SCALES = ['', ' هزار', ' میلیون', ' میلیارد', ' تریلیون'];

/** سه‌رقمی به حروف؛ 123 → «یکصد و بیست و سه» (صد یکتایی حذف می‌شود: 100 → «صد») */
function threeDigitToWords(n) {
  const parts = [];
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (h > 0) parts.push(h === 1 ? 'صد' : HUNDREDS[h]);
  if (rest > 0) {
    if (rest < 20) parts.push(ONES[rest]);
    else {
      const t = Math.floor(rest / 10);
      const o = rest % 10;
      parts.push(TENS[t] + (o > 0 ? ' و ' + ONES[o] : ''));
    }
  }
  return parts.join(' و ');
}

/** عدد صحیح نامنفی به حروف فارسی */
export function intToFaWords(value) {
  const n = Math.trunc(Number(value));
  if (Number.isNaN(n)) return '';
  if (n < 0) return 'منفی ' + intToFaWords(-n);
  if (n === 0) return 'صفر';
  const digits = String(n);
  if (digits.length > 15) return ''; // بیش از ۱۵ رقم پشتیبانی نمی‌شود (سقف تست AC1.5)
  const groups = [];
  for (let end = digits.length; end > 0; end -= 3) {
    const start = Math.max(0, end - 3);
    groups.push(digits.slice(start, end));
  }
  const words = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = parseInt(groups[i], 10);
    if (g === 0) continue;
    words.push(threeDigitToWords(g) + SCALES[i]);
  }
  return words.join(' و ');
}

/**
 * مبلغ به حروف با واحد؛ مقدار و واحد پایه را می‌گیرد.
 * مثال: amountToWords(12500000, 'تومان') → «دوازده میلیون و پانصد هزار تومان»
 * مقدار اعشاری (مثل ۱۲٫۵ میلیون تومان) به کوچک‌ترین واحد صحیح تبدیل می‌شود پیش از فراخوانی.
 */
export function amountToWords(amount, unitWord = 'تومان') {
  const words = intToFaWords(amount);
  if (!words) return '';
  return words + (unitWord ? ' ' + unitWord : '');
}
