const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export interface MonthRange {
  start: Date;
  /** null = ongoing ("Present") */
  end: Date | null;
}

/** "Oct 2022 – Oct 2024" / "Oct 2025 – Present" -> months as dates (first of the month). */
export function parseRange(duration: string): MonthRange | null {
  const found = Array.from(duration.matchAll(/([A-Z][a-z]{2})\s+(\d{4})/g));
  if (found.length === 0) return null;
  const toDate = (m: RegExpMatchArray) => new Date(Number(m[2]), Math.max(0, MONTHS.indexOf(m[1])), 1);
  const start = toDate(found[0]);
  const end = /present/i.test(duration) ? null : found[1] ? toDate(found[1]) : start;
  return { start, end };
}

/** Whole months between two dates, inclusive of the end month */
export function monthsBetween(a: Date, b: Date) {
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) + 1;
}

export function formatSpan(months: number) {
  const y = Math.floor(months / 12);
  const m = months % 12;
  const parts = [y > 0 ? `${y} yr${y === 1 ? "" : "s"}` : "", m > 0 ? `${m} mo` : ""].filter(Boolean);
  return parts.join(" ") || "1 mo";
}

/** "Project 'NYX'" -> "NYX" (the codename between quotes, else the name) */
export const codename = (name: string) => name.match(/['‘’"]([^'‘’"]+)['‘’"]/)?.[1] ?? name;
