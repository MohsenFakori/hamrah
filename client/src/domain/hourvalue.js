// domain/hourvalue.js — ارزش خالص یک ساعت زندگی و قیمت به ساعت (۵٫۶، M3) — توابع خالص

/**
 * ارزش خالص یک ساعت: (درآمد میانگین ماهانه − هزینه‌های ضروریِ شغل) ÷ ساعت کاری ماهانه
 * همه‌ی مقادیر ریال.
 */
export function netHourValue({ income_m, job_essential_expense_m, work_hours_m }) {
  if (!work_hours_m || work_hours_m <= 0) return null;
  if (income_m === null || income_m === undefined) return null;
  const jobCost = job_essential_expense_m || 0;
  return (income_m - jobCost) / work_hours_m;
}

/** قیمت کالا به ساعت: قیمت ÷ ارزش خالص ساعت */
export function priceToHours(price, hourValue) {
  if (hourValue === null || hourValue === undefined || hourValue <= 0) return null;
  return price / hourValue;
}

/** نمایش «این ۸ ساعت از عمر توست» — گرد به نیم‌ساعت */
export function formatHours(hours) {
  if (hours === null || hours === undefined) return null;
  return Math.max(1, Math.round(hours * 2) / 2);
}
