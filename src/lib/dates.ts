const TZ = "Asia/Jerusalem";

export const ilDate = (d: Date | string) => new Date(d).toLocaleDateString("en-CA", { timeZone: TZ });

export function weekDays(today: string): string[] {
  const base = new Date(`${today}T00:00:00Z`);
  const start = base.getTime() - base.getUTCDay() * 86400000; // שבוע מתחיל בראשון
  return Array.from({ length: 7 }, (_, i) => new Date(start + i * 86400000).toISOString().slice(0, 10));
}

export function timeAgo(iso: string): string {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `לפני ${Math.max(mins, 1)} דקות`;
  const h = Math.round(mins / 60);
  if (h < 24) return `לפני ${h} שעות`;
  const d = Math.round(h / 24);
  return d === 1 ? "אתמול" : `לפני ${d} ימים`;
}

export const dayNames = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

// חלונות זמן יחסיים לעכשיו (מחוץ לרכיב כדי לשמור על רכיבים טהורים)
export function windows() {
  const now = Date.now();
  const iso = (ms: number) => new Date(ms).toISOString();
  return { since14: iso(now - 14 * 86400000), since7: iso(now - 7 * 86400000), stale: iso(now - 12 * 3600000), dayAgo: (ms: number) => iso(ms - 86400000) };
}
