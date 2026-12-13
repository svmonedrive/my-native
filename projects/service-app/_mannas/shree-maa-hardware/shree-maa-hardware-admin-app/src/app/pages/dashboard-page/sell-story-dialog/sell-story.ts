import { parseAppDate } from '../../../date-format';
import { SellStoryEntry, TimelineEntry } from '../timeline';

/** One sale, with its profit measured against the lot's neutral price (break-even). */
export interface SaleRow {
  sale: SellStoryEntry;
  date: Date;
  profitPerUnit: number;
  profit: number;
  /** This sale's profit plus all earlier ones. */
  profitSoFar: number;
}

export interface SellStorySummary {
  sold: number;
  left: number;
  /** Null until something is sold. */
  averagePrice: number | null;
  profit: number;
  /** What the sales got above (or below, when negative) the lot's sell price. */
  beyondTarget: number;
}

export const DAY_MS = 86_400_000;

/** Yearly interest of a bank fixed deposit, to compare the lot's profit with. */
export const BANK_FD_PERCENT = 7;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Simple interest a bank FD at BANK_FD_PERCENT would pay on `invested` from `from` to `to`. */
export function bankFdInterest(invested: number, from: Date, to: Date): number {
  const days = Math.max(0, (to.getTime() - from.getTime()) / DAY_MS);
  return round2((invested * (BANK_FD_PERCENT / 100) * days) / 365);
}

/** The lot's sales, oldest first; a sale whose date is not dd-MMM-yyyy is left out. */
export function saleRows(entry: TimelineEntry): SaleRow[] {
  let profitSoFar = 0;
  return entry.sellStory
    .map((sale) => ({ sale, date: parseAppDate(sale.sellDate) }))
    .filter((s): s is { sale: SellStoryEntry; date: Date } => s.date !== null)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map(({ sale, date }) => {
      const profitPerUnit = round2(sale.sellPrice - entry.neutralPrice);
      const profit = round2(profitPerUnit * sale.amount);
      profitSoFar = round2(profitSoFar + profit);
      return { sale, date, profitPerUnit, profit, profitSoFar };
    });
}

export function sellStorySummary(entry: TimelineEntry, rows: SaleRow[]): SellStorySummary {
  const sold = rows.reduce((sum, r) => sum + r.sale.amount, 0);
  const revenue = rows.reduce((sum, r) => sum + r.sale.amount * r.sale.sellPrice, 0);
  return {
    sold,
    left: entry.amount - sold,
    averagePrice: sold ? round2(revenue / sold) : null,
    profit: rows.at(-1)?.profitSoFar ?? 0,
    beyondTarget: round2(revenue - sold * entry.sellPrice),
  };
}
