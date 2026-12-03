// domain/backup.js — قالب پشتیبان JSON «hm-backup/1» (P1-US9)

/** ساخت فایل پشتیبان کامل */
export function buildBackup({ schema, settings, profile, stores, appVersion }) {
  return {
    format: 'hm-backup/1',
    schema,
    exported_at: new Date().toISOString(),
    app_version: appVersion,
    settings,
    profile,
    stores,
  };
}

/** اعتبارسنجی فایل ورودی (AC1.8): خطاها با کلید برچسب فارسی */
export function validateBackup(data) {
  const errors = [];
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { ok: false, errors: [{ key: 'backup.err.notObject' }] };
  }
  if (data.format !== 'hm-backup/1') errors.push({ key: 'backup.err.format' });
  if (!data.schema || typeof data.schema !== 'number') errors.push({ key: 'backup.err.schema' });
  if (!data.exported_at || Number.isNaN(Date.parse(data.exported_at))) errors.push({ key: 'backup.err.date' });
  if (!data.settings || typeof data.settings !== 'object') errors.push({ key: 'backup.err.settings' });
  if (!data.stores || typeof data.stores !== 'object') errors.push({ key: 'backup.err.stores' });
  return { ok: errors.length === 0, errors };
}

/** خلاصه‌ی فایل برای نمایش پیش از جایگزینی (D6) */
export function backupSummary(data) {
  const storeCounts = {};
  for (const [name, rows] of Object.entries(data.stores || {})) {
    storeCounts[name] = Array.isArray(rows) ? rows.length : 0;
  }
  return {
    exported_at: data.exported_at,
    app_version: data.app_version,
    username: data.profile && data.profile.username,
    schema: data.schema,
    storeCounts,
  };
}
