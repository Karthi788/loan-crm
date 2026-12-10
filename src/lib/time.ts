import { addDays } from "date-fns";
import { formatInTimeZone, fromZonedTime, toZonedTime } from "date-fns-tz";

export const IST = "Asia/Kolkata";

export function istNow() {
  return new Date();
}

export function istDateKey(date: Date = new Date()) {
  return formatInTimeZone(date, IST, "yyyy-MM-dd");
}

export function istDayRange(date: Date | string = new Date()) {
  const key = typeof date === "string" ? date : istDateKey(date);
  const start = fromZonedTime(`${key}T00:00:00`, IST);
  const end = fromZonedTime(`${key}T23:59:59.999`, IST);
  return { start, end, key };
}

export function istStartOfDay(date: Date = new Date()) {
  return istDayRange(date).start;
}

export function istEndOfDay(date: Date = new Date()) {
  return istDayRange(date).end;
}

export function istAddDays(date: Date, days: number) {
  const zoned = toZonedTime(date, IST);
  const next = addDays(zoned, days);
  return fromZonedTime(formatInTimeZone(next, IST, "yyyy-MM-dd'T'HH:mm:ss"), IST);
}

export function formatIst(date: Date | string | null | undefined, fmt = "dd MMM yyyy, hh:mm a") {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  return formatInTimeZone(d, IST, fmt);
}

export function isTodayIst(date: Date) {
  return istDateKey(date) === istDateKey(new Date());
}

export function isPastIstDay(date: Date) {
  return istDateKey(date) < istDateKey(new Date());
}

export function isFutureIstDay(date: Date) {
  return istDateKey(date) > istDateKey(new Date());
}

export function startOfMonthIst(date: Date = new Date()) {
  const key = formatInTimeZone(date, IST, "yyyy-MM-01");
  return fromZonedTime(`${key}T00:00:00`, IST);
}

export function daysAgoIst(days: number) {
  return istAddDays(new Date(), -days);
}

export function dateOnlyToUtc(dateStr: string) {
  // dateStr YYYY-MM-DD representing IST calendar day
  return fromZonedTime(`${dateStr}T00:00:00`, IST);
}

