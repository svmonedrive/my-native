/**
 * Every date/time shown in the manager app uses these (DatePipe / formatDate patterns).
 * Times are always 12-hour with AM/PM (user's choice); never write `HH` in a template.
 */
export const DATE_FORMATS = {
  /** 3:05 PM */
  time: 'h:mm a',
  /** 03 Dec, 3:05 PM */
  dayTime: 'dd MMM, h:mm a',
  /** 03 Dec 2026, 3:05 PM */
  fullDateTime: 'dd MMM yyyy, h:mm a',
  /** Thu, 3 Dec 2026 (day headers, no time) */
  day: 'EEE, d MMM yyyy',
} as const;
