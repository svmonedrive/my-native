/** One entry of an item file's `timeline`: this item's part of one bought lot. See NOTES.md. */
export interface TimelineEntry {
  /** "dd/MM/yyyy"; also identifies the lot. */
  buyDate: string;
  /** Quantity bought, in the item's unit. */
  amount: number;
  /** Buy price per unit (Rs per kg or per piece). */
  price: number;
  /** Sell price per unit, all costs and the profit included. */
  sellPrice: number;
  /** Free text for now, e.g. "35Kgs", "x+35Kgs", "17Pcs". */
  oldStockAmount: string;
  /** Actual sales from this lot; structure to come. */
  sellStory: unknown[];
}

/** One lot drawn on the bar: from `x1` to `x2` (0 to 12, one unit per month). */
export interface TimelineSpan {
  entry: TimelineEntry;
  x1: number;
  x2: number;
  /** Bought this year: its start line is drawn (a span carried over from last year starts at 1 Jan without one). */
  startsThisYear: boolean;
}

const BUY_DATE = /^(\d{2})\/(\d{2})\/(\d{4})$/;

/** "dd/MM/yyyy" as a local date, or null when it is not a real date in that form. */
export function parseBuyDate(text: string): Date | null {
  const m = BUY_DATE.exec(text?.trim() ?? '');
  if (!m) return null;
  const [day, month, year] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

/**
 * A date's place on the timeline (0 to 12): its month's index plus how far through the month it is, so a mark
 * lines up under its month's column whatever the month's length.
 */
export function timelineX(date: Date): number {
  const month = date.getMonth();
  const days = new Date(date.getFullYear(), month + 1, 0).getDate();
  return month + (date.getDate() - 1) / days;
}

/**
 * The lots to draw for `year`: each lot runs from its buy date to the next lot's buy date, the newest to the end
 * of `today`. Only the part inside `year` is kept, so a lot bought last year shows from 1 Jan. Entries without a
 * valid buyDate are skipped.
 */
export function timelineSpans(entries: TimelineEntry[], year: number, today: Date): TimelineSpan[] {
  const dated = entries
    .map((entry) => ({ entry, date: parseBuyDate(entry.buyDate) }))
    .filter((d): d is { entry: TimelineEntry; date: Date } => d.date !== null)
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const yearStart = new Date(year, 0, 1);
  const yearEnd = new Date(year + 1, 0, 1);
  // The day after today: the newest lot's span includes today.
  const afterToday = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

  const spans: TimelineSpan[] = [];
  dated.forEach(({ entry, date }, i) => {
    const end = dated[i + 1]?.date ?? afterToday;
    if (end <= yearStart || date >= yearEnd || end <= date) return;
    const startsThisYear = date >= yearStart;
    spans.push({
      entry,
      x1: startsThisYear ? timelineX(date) : 0,
      x2: end >= yearEnd ? 12 : timelineX(end),
      startsThisYear,
    });
  });
  return spans;
}
