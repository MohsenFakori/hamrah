// domain/budget.js — بودجه ۵۰/۳۰/۲۰، مقایسه‌ی برنامه/واقعی و پایش تورم سبک زندگی (۵٫۶، M3)

/** ساخت خطوط بودجه از درآمد با درصدهای قابل شخصی‌سازی (مجموع باید ۱۰۰ باشد) */
export function buildBudgetLines(income_m, rule = { need: 50, want: 30, save: 20 }) {
  const total = (rule.need || 0) + (rule.want || 0) + (rule.save || 0);
  if (total !== 100) return { error: 'sum_not_100', lines: null, total };
  return {
    error: null, total,
    lines: [
      { nature: 'essential', pct: rule.need, planned: Math.round((income_m * rule.need) / 100) },
      { nature: 'want', pct: rule.want, planned: Math.round((income_m * rule.want) / 100) },
      { nature: 'saving', pct: rule.save, planned: Math.round((income_m * rule.save) / 100) },
    ],
  };
}

/**
 * مقایسه‌ی برنامه با واقعی از ماهیت هزینه‌های واقعی (تراکنش‌ها/آیتم‌ها).
 * actual: { essential_m, want_m, saving_m, income_m }
 */
export function planVsActual(lines, actual) {
  return lines.map((l) => {
    const key = l.nature === 'essential' ? 'essential_m' : l.nature === 'want' ? 'want_m' : 'saving_m';
    const real = actual[key] || 0;
    return {
      ...l,
      actual: real,
      diff: real - l.planned,
      pct_used: l.planned > 0 ? real / l.planned : null,
    };
  });
}

/**
 * پایش تورم سبک زندگی (P10-US6): اگر رشد هزینه از رشد درآمد (۳ دوره‌ی اخیر) بیشتر شد.
 * history: [{period, income_m, expense_m}] قدیم → جدید (حداقل ۲ دوره).
 */
export function lifestyleInflation(history) {
  if (!history || history.length < 2) return { alert: false };
  const old = history[history.length - 2];
  const recent = history[history.length - 1];
  if (!old.income_m || !old.expense_m) return { alert: false };
  const expenseGrowth = (recent.expense_m - old.expense_m) / old.expense_m;
  const incomeGrowth = old.income_m > 0 ? (recent.income_m - old.income_m) / old.income_m : null;
  const alert = incomeGrowth !== null && expenseGrowth > incomeGrowth && expenseGrowth > 0.05;
  return { alert, expenseGrowth, incomeGrowth, old, recent };
}
