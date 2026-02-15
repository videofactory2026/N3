import { ISODate } from "./types";

export function toISODate(d: Date): ISODate {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}` as ISODate;
}

export function parseISODate(s: ISODate): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date: ISODate, days: number): ISODate {
  const d = parseISODate(date);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function getWeekStart(date: ISODate, weekStartsOn: 0 | 1 = 1): ISODate {
  const d = parseISODate(date);
  const day = d.getDay(); // 0 Sun..6 Sat
  const mondayIndex = (day + 6) % 7; // Mon=0..Sun=6
  const offset = weekStartsOn === 1 ? mondayIndex : day;
  d.setDate(d.getDate() - offset);
  return toISODate(d);
}
