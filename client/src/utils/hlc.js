// utils/hlc.js — ساعت منطقی ترکیبی (HLC) برای همگام‌سازی چنددستگاهی (STD-4.3، ADR-07)
// {wall: ms, counter, device} — ترتیب رویدادها مستقل از انحراف ساعت دستگاه‌ها.

/** ساخت ساعت جدید برای دستگاه */
export function newHlc(deviceId, now = Date.now()) {
  return { wall: now, counter: 0, device: deviceId };
}

/** رویداد محلی: tick ساعت */
export function hlcTick(hlc, now = Date.now()) {
  const wall = Math.max(hlc.wall, now);
  const counter = wall > hlc.wall ? 0 : hlc.counter + 1;
  return { wall, counter, device: hlc.device };
}

/** دریافت پیام راه دور: merge ساعت راه دور */
export function hlcReceive(hlc, remote, now = Date.now()) {
  const wall = Math.max(Math.max(hlc.wall, now), remote.wall);
  let counter;
  if (wall === hlc.wall && wall === remote.wall) counter = Math.max(hlc.counter, remote.counter) + 1;
  else if (wall === hlc.wall) counter = hlc.counter + 1;
  else if (wall === remote.wall) counter = remote.counter + 1;
  else counter = 0;
  return { wall, counter, device: hlc.device };
}

/** مقایسه: a < b → -1 */
export function hlcCompare(a, b) {
  if (a.wall !== b.wall) return a.wall < b.wall ? -1 : 1;
  if (a.counter !== b.counter) return a.counter < b.counter ? -1 : 1;
  return a.device < b.device ? -1 : a.device > b.device ? 1 : 0;
}

/** سریال‌سازی برای ارسال/ذخیره */
export function hlcPack(hlc) { return `${hlc.wall}.${hlc.counter}.${hlc.device}`; }
export function hlcUnpack(str) {
  const [wall, counter, device] = String(str).split('.');
  return { wall: Number(wall), counter: Number(counter), device: device || 'unknown' };
}
