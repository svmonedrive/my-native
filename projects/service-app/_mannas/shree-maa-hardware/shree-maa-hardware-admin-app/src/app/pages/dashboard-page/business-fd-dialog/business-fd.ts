import { parseAppDate } from '../../../date-format';
import { StoredItem } from '../../item-details-page/item-details-table/add-item-details-dialog';
import { DAY_MS } from '../sell-story-dialog/sell-story';
import { TimelineEntry } from '../timeline';

export interface ItemTimeline {
  item: StoredItem;
  timeline: TimelineEntry[];
}

export interface BusinessFdDialogData {
  items: ItemTimeline[];
  /** Names of the items whose file could not be read: their sales are missing from the totals. */
  notLoaded: string[];
}

export interface BusinessSale {
  date: Date;
  item: StoredItem;
  amount: number;
  /** (sale price - the lot's neutral price) x amount. */
  profit: number;
}

export interface ItemProfit {
  item: StoredItem;
  sales: number;
  sold: number;
  profit: number;
}

/** One point of the business line: the profit of all sales up to and including `date`. */
export interface ProfitStep {
  date: Date;
  profitSoFar: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, days: number) => new Date(d.getTime() + days * DAY_MS);

/** Every sale of every lot of every item dated from `from` up to (not including) `to`, oldest first. */
export function businessSales(items: ItemTimeline[], from: Date, to: Date): BusinessSale[] {
  const sales: BusinessSale[] = [];
  for (const { item, timeline } of items) {
    for (const lot of timeline) {
      for (const sale of lot.sellStory ?? []) {
        const date = parseAppDate(sale.sellDate);
        if (!date || date < from || date >= to) continue;
        sales.push({ date, item, amount: sale.amount, profit: round2((sale.sellPrice - lot.neutralPrice) * sale.amount) });
      }
    }
  }
  return sales.sort((a, b) => a.date.getTime() - b.date.getTime());
}

/** Sales of the same day merged into one step. */
export function profitSteps(sales: BusinessSale[]): ProfitStep[] {
  const steps: ProfitStep[] = [];
  let soFar = 0;
  for (const s of sales) {
    soFar = round2(soFar + s.profit);
    const last = steps.at(-1);
    if (last && last.date.getTime() === s.date.getTime()) last.profitSoFar = soFar;
    else steps.push({ date: s.date, profitSoFar: soFar });
  }
  return steps;
}

/** The business profit of all sales up to and including the day of `date`. */
export function profitOn(steps: ProfitStep[], date: Date): number {
  let soFar = 0;
  for (const s of steps) {
    if (s.date > date) break;
    soFar = s.profitSoFar;
  }
  return soFar;
}

/** Profit per item, biggest first; items without sales are left out. */
export function itemProfits(sales: BusinessSale[]): ItemProfit[] {
  const byItem = new Map<string, ItemProfit>();
  for (const s of sales) {
    const row = byItem.get(s.item.id) ?? { item: s.item, sales: 0, sold: 0, profit: 0 };
    row.sales += 1;
    row.sold += s.amount;
    row.profit = round2(row.profit + s.profit);
    byItem.set(s.item.id, row);
  }
  return [...byItem.values()].sort((a, b) => b.profit - a.profit);
}

/** Indian digit grouping (50,00,000), up to 2 decimals. */
export const rupees = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
