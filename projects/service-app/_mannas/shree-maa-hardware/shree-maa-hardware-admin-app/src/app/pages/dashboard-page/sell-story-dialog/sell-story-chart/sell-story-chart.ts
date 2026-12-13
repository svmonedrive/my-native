import { DAY_MS, SaleRow } from '../sell-story';

export interface Scale {
  /** Ends of the axis, widened to tick steps. */
  min: number;
  max: number;
  ticks: number[];
}

export interface SaleDot {
  row: SaleRow;
  x: number;
  y: number;
  r: number;
  loss: boolean;
}

export interface DateTick {
  x: number;
  label: string;
}

/** Pixel layout of the chart; widths come from the host, heights are fixed. */
export const MARGIN = { left: 56, right: 104 };
export const PRICE_TOP = 28;
export const PRICE_HEIGHT = 240;
export const PROFIT_TOP = PRICE_TOP + PRICE_HEIGHT + 44;
export const PROFIT_HEIGHT = 140;
export const CHART_HEIGHT = PROFIT_TOP + PROFIT_HEIGHT + 32;

/** A sale's dot grows with the amount sold: radius 4px (smallest) to 12px (biggest sale). */
export const DOT_RADIUS = { min: 4, max: 12 };

/** Two right-margin label baselines for lines at y `a` and `b`, pushed apart when closer than `min` px. */
export function apart(a: number, b: number, min = 14): [number, number] {
  const gap = min - Math.abs(a - b);
  if (gap <= 0) return [a + 4, b + 4];
  const dir = a <= b ? -1 : 1;
  return [a + 4 + (dir * gap) / 2, b + 4 - (dir * gap) / 2];
}

/** Days from `start` for date labels at least ~110px apart over `plotWidth` px. */
export function tickDates(start: Date, end: Date, plotWidth: number): Date[] {
  const days = Math.max(1, Math.round((end.getTime() - start.getTime()) / DAY_MS));
  const step = Math.ceil(days / Math.max(1, Math.floor(plotWidth / 110)));
  const dates: Date[] = [];
  for (let i = 0; i < days; i += step) dates.push(new Date(start.getTime() + i * DAY_MS));
  return dates;
}

function niceStep(rough: number): number {
  const exp = 10 ** Math.floor(Math.log10(rough));
  const f = rough / exp;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * exp;
}

/** About `count` round ticks covering lo..hi. */
export function niceScale(lo: number, hi: number, count: number): Scale {
  if (hi === lo) {
    hi += 1;
    lo -= 1;
  }
  const step = niceStep((hi - lo) / count);
  const min = Math.floor(lo / step) * step;
  const max = Math.ceil(hi / step) * step;
  const ticks: number[] = [];
  for (let t = min; t <= max + step / 2; t += step) ticks.push(Math.round(t * 1e6) / 1e6);
  return { min, max, ticks };
}
