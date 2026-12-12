/**
 * The one date style of the project, for saving and showing dates: "dd-MMM-yyyy", e.g. "01-Dec-2026"
 * (user, 2026-12-12). Dates are stored as this text, so they never need converting.
 */
export const APP_DATE_FORMAT = 'dd-MMM-yyyy';

export const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const APP_DATE = /^(\d{2})-([A-Z][a-z]{2})-(\d{4})$/;

/** A date as "01-Dec-2026". */
export function formatAppDate(date: Date): string {
  return `${String(date.getDate()).padStart(2, '0')}-${MONTH_NAMES[date.getMonth()]}-${date.getFullYear()}`;
}

/** "01-Dec-2026" as a local date, or null when the text is not a real date written exactly that way. */
export function parseAppDate(text: string): Date | null {
  const m = APP_DATE.exec(text?.trim() ?? '');
  if (!m) return null;
  const month = MONTH_NAMES.indexOf(m[2]);
  const [day, year] = [Number(m[1]), Number(m[3])];
  if (month < 0) return null;
  const date = new Date(year, month, day);
  return date.getDate() === day && date.getMonth() === month ? date : null;
}
