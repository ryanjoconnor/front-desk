/**
 * Business days and the send window, in New York time.
 *
 * Excerpt from Front Desk's production code (the inbox half's lib.mjs).
 * Lightly edited for publication: comments shortened, nothing else. The logic
 * is unchanged.
 *
 * A follow-up goes after two business days of silence, and only between 08:30
 * and 17:30 in New York on a weekday that is not a US holiday. Two mistakes
 * this is built to avoid:
 *
 *   - A fixed UTC offset. New York is UTC-4 for part of the year and UTC-5 for
 *     the rest, so any "+ 4 hours" is wrong for months at a time. Every
 *     conversion here asks the time zone itself.
 *   - A calendar that counts Saturday, or forgets Thanksgiving. A message
 *     that lands on a weekend counts from 08:30 the next business morning.
 */

const DAY_MS = 86400000;

export const BUSINESS_TZ = "America/New_York";

/** The send window, minutes from midnight ET, Monday to Friday. */
export const SEND_WINDOW = { start: 8 * 60 + 30, end: 17 * 60 + 30 };

/**
 * Days the US business world is closed, observed dates, through the end of
 * 2027. In production a test fails when under six months remain, so the list
 * cannot run out in silence. New Year's Day, MLK, Presidents, Memorial,
 * Juneteenth, Independence, Labor, Thanksgiving and the Friday after,
 * Christmas.
 */
export const US_HOLIDAYS = [
  "2026-01-01", "2026-01-19", "2026-02-16", "2026-05-25", "2026-06-19", "2026-07-03",
  "2026-09-07", "2026-11-26", "2026-11-27", "2026-12-25",
  "2027-01-01", "2027-01-18", "2027-02-15", "2027-05-31", "2027-06-18", "2027-07-05",
  "2027-09-06", "2027-11-25", "2027-11-26", "2027-12-24",
];

const ET_FORMAT = new Intl.DateTimeFormat("en-US", {
  timeZone: BUSINESS_TZ, hourCycle: "h23", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
});

/** The wall clock in New York at this instant: { date: "YYYY-MM-DD", hour, minute, weekday: "Mon" }. */
export function etParts(ms) {
  const p = Object.fromEntries(ET_FORMAT.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) % 24, minute: Number(p.minute), weekday: p.weekday };
}

const dateUtc = (date) => {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const dateOfUtc = (ms) => new Date(ms).toISOString().slice(0, 10);

/** Monday to Friday and not a holiday, by calendar date alone. */
export function isBusinessDate(date, holidays = US_HOLIDAYS) {
  const dow = new Date(dateUtc(date)).getUTCDay();
  return dow !== 0 && dow !== 6 && !holidays.includes(date);
}

/** Is this instant on a business day in New York? */
export function isBusinessDay(ms, holidays = US_HOLIDAYS) {
  return isBusinessDate(etParts(ms).date, holidays);
}

function stepBusinessDate(date, dir, holidays) {
  let t = dateUtc(date);
  do t += dir * DAY_MS;
  while (!isBusinessDate(dateOfUtc(t), holidays));
  return dateOfUtc(t);
}

/** The instant at which New York reads `date` `hour`:`minute`. Computed from the zone, never a fixed offset. */
export function msAtEt(date, hour, minute) {
  const [y, m, d] = date.split("-").map(Number);
  // The wall clock we want, written as if it were UTC; each pass reads the
  // guess back in New York and shifts by the difference until they agree.
  const want = Date.UTC(y, m - 1, d, hour, minute);
  let guess = want;
  for (let i = 0; i < 3; i++) {
    const p = etParts(guess);
    const [py, pm, pd] = p.date.split("-").map(Number);
    const read = Date.UTC(py, pm - 1, pd, p.hour, p.minute);
    if (read === want) break;
    guess += want - read;
  }
  return guess;
}

/**
 * `n` business days after (or, negative, before) an instant, keeping the New
 * York clock time. An instant on a weekend or holiday counts from 08:30 the
 * next business morning first, so a reply sent on a Saturday, plus two
 * business days, is due Wednesday 08:30.
 */
export function addBusinessDays(ms, n, holidays = US_HOLIDAYS) {
  let { date, hour, minute } = etParts(ms);
  if (!isBusinessDate(date, holidays)) {
    date = stepBusinessDate(date, n < 0 ? -1 : 1, holidays);
    hour = 8;
    minute = 30;
  }
  for (let i = 0; i < Math.abs(n); i++) date = stepBusinessDate(date, n < 0 ? -1 : 1, holidays);
  return msAtEt(date, hour, minute);
}

/** Inside Monday to Friday 08:30 to 17:30 New York, not a holiday. */
export function inSendWindow(ms, holidays = US_HOLIDAYS) {
  const p = etParts(ms);
  if (!isBusinessDate(p.date, holidays)) return false;
  const mins = p.hour * 60 + p.minute;
  return mins >= SEND_WINDOW.start && mins <= SEND_WINDOW.end;
}

/** This instant if inside the window, else the next window's opening. */
export function nextSendTime(ms, holidays = US_HOLIDAYS) {
  if (inSendWindow(ms, holidays)) return ms;
  const p = etParts(ms);
  const mins = p.hour * 60 + p.minute;
  const date = isBusinessDate(p.date, holidays) && mins < SEND_WINDOW.start ? p.date : stepBusinessDate(p.date, 1, holidays);
  return msAtEt(date, Math.floor(SEND_WINDOW.start / 60), SEND_WINDOW.start % 60);
}

const ET_LABEL = new Intl.DateTimeFormat("en-US", { timeZone: BUSINESS_TZ, hourCycle: "h23", weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

/** "Thu Oct 16, 15:00 ET", for the daily digest. */
export function etLabel(ms) {
  const p = Object.fromEntries(ET_LABEL.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return `${p.weekday} ${p.month} ${p.day}, ${String(Number(p.hour) % 24).padStart(2, "0")}:${p.minute} ET`;
}
