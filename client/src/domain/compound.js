// domain/compound.js — ماشین‌حساب سود مرکب (۵٫۶، M1) — A = P(1+r)^n و با واریز ماهانه

/**
 * سود مرکب بدون واریز دوره‌ای: A = P(1+r)^n
 * p: اصل، ratePct: نرخ درصدی هر دوره، n: تعداد دوره
 */
export function compoundLumpSum(p, ratePct, n) {
  const r = ratePct / 100;
  return p * Math.pow(1 + r, n);
}

/**
 * سود مرکب با واریز ماهانه (پایان هر ماه واریز، بهره‌ی مرکب ماهانه).
 * annualRatePct: نرخ اسمی سالانه؛ ماهانه = ÷۱۲. years: تعداد سال.
 * futureValue = P(1+i)^m + PMT × [((1+i)^m − 1) ÷ i]
 */
export function compoundWithMonthly(p, monthlyDeposit, annualRatePct, years) {
  const i = annualRatePct / 100 / 12;
  const m = Math.round(years * 12);
  const growth = Math.pow(1 + i, m);
  const principalPart = p * growth;
  const depositPart = i === 0 ? monthlyDeposit * m : monthlyDeposit * ((growth - 1) / i);
  return principalPart + depositPart;
}

/** جدول رشد سالانه برای نمودار */
export function compoundSchedule(p, monthlyDeposit, annualRatePct, years) {
  const rows = [];
  let balance = p;
  const i = annualRatePct / 100 / 12;
  for (let y = 0; y <= years; y += 1) {
    rows.push({ year: y, balance });
    for (let mm = 0; mm < 12; mm += 1) {
      balance = balance * (1 + i) + monthlyDeposit;
    }
  }
  return rows;
}
