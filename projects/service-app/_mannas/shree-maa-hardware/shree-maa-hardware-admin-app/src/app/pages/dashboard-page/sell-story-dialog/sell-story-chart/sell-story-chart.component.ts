import { CdkConnectedOverlay, ConnectedPosition } from '@angular/cdk/overlay';
import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, ElementRef, computed, inject, input, signal } from '@angular/core';

import { formatAppDate } from '../../../../date-format';
import { BANK_FD_PERCENT, DAY_MS, SaleRow, bankFdInterest } from '../sell-story';
import {
  CHART_HEIGHT, DOT_RADIUS, DateTick, MARGIN, PRICE_HEIGHT, PRICE_TOP, PROFIT_HEIGHT, PROFIT_TOP, SaleDot,
  apart, niceScale,
} from './sell-story-chart';

/**
 * One lot's sales over time, in two panels sharing the date axis (buy date to today): price per unit, each sale a
 * dot sized by amount on a stick from the neutral (break-even) line, the lot's sell price dashed as the target; and
 * under it the profit so far as a step line, against what a bank FD would have paid on the lot's cost since its
 * buy date. Drawn in pixels at the host's width, so dots and text keep their size.
 */
@Component({
  selector: 'app-sell-story-chart',
  imports: [CdkConnectedOverlay, DecimalPipe],
  templateUrl: './sell-story-chart.component.html',
  styleUrl: './sell-story-chart.component.scss',
})
export class SellStoryChartComponent {
  readonly rows = input.required<SaleRow[]>();
  readonly neutralPrice = input.required<number>();
  readonly targetPrice = input.required<number>();
  readonly start = input.required<Date>();
  readonly end = input.required<Date>();
  readonly unit = input.required<string>();
  /** The lot's cost (amount x neutral price): the money a bank FD is compared on. */
  readonly invested = input.required<number>();
  readonly itemColor = input<string>('');

  protected readonly Math = Math;
  protected readonly fdPercent = BANK_FD_PERCENT;
  protected readonly height = CHART_HEIGHT;
  protected readonly priceTop = PRICE_TOP;
  protected readonly priceBottom = PRICE_TOP + PRICE_HEIGHT;
  protected readonly profitTop = PROFIT_TOP;
  protected readonly profitBottom = PROFIT_TOP + PROFIT_HEIGHT;
  protected readonly left = MARGIN.left;
  protected readonly width = signal(0);
  protected readonly right = computed(() => this.width() - MARGIN.right);
  protected readonly hovered = signal<{ origin: Element; dot: SaleDot } | null>(null);
  protected readonly popupPositions: ConnectedPosition[] = [
    { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -8 },
    { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: 8 },
  ];

  protected readonly priceScale = computed(() => {
    const prices = [this.neutralPrice(), this.targetPrice(), ...this.rows().map((r) => r.sale.sellPrice)];
    return niceScale(Math.min(...prices), Math.max(...prices), 5);
  });

  protected readonly profitScale = computed(() => {
    const sums = [0, this.fdEnd(), ...this.rows().map((r) => r.profitSoFar)];
    return niceScale(Math.min(...sums), Math.max(...sums), 3);
  });

  protected readonly neutralY = computed(() => this.priceY(this.neutralPrice()));
  protected readonly targetY = computed(() => this.priceY(this.targetPrice()));
  protected readonly zeroY = computed(() => this.profitY(0));

  /** Line labels in the right margin, pushed apart when two lines are close: [neutral, sell] and [profit, FD]. */
  protected readonly priceLabelY = computed(() => apart(this.neutralY(), this.targetY()));
  protected readonly profitLabelY = computed(() => apart(this.profitY(this.finalProfit()), this.profitY(this.fdEnd())));

  protected readonly dots = computed<SaleDot[]>(() => {
    const most = Math.max(...this.rows().map((r) => r.sale.amount), 1);
    return this.rows().map((row) => ({
      row,
      x: this.x(row.date),
      y: this.priceY(row.sale.sellPrice),
      r: DOT_RADIUS.min + (DOT_RADIUS.max - DOT_RADIUS.min) * Math.sqrt(Math.max(row.sale.amount, 0) / most),
      loss: row.profitPerUnit < 0,
    }));
  });

  /** The profit so far: flat between sales, a step at each one, on to today. */
  protected readonly profitPath = computed(() => {
    let d = `M ${this.x(this.start())} ${this.zeroY()}`;
    for (const r of this.rows()) d += ` H ${this.x(r.date)} V ${this.profitY(r.profitSoFar)}`;
    return d + ` H ${this.right()}`;
  });

  protected readonly profitArea = computed(() => `${this.profitPath()} V ${this.zeroY()} H ${this.x(this.start())} Z`);

  protected readonly finalProfit = computed(() => this.rows().at(-1)?.profitSoFar ?? 0);
  protected readonly fdEnd = computed(() => this.fdAt(this.end()));
  /** Simple interest grows evenly: a straight line from 0 at the buy date. */
  protected readonly fdPath = computed(
    () => `M ${this.x(this.start())} ${this.zeroY()} L ${this.right()} ${this.profitY(this.fdEnd())}`,
  );

  /** Date labels at least ~110px apart, starting at the buy date. */
  protected readonly dateTicks = computed<DateTick[]>(() => {
    const days = Math.max(1, Math.round((this.end().getTime() - this.start().getTime()) / DAY_MS));
    const room = Math.max(1, Math.floor((this.right() - this.left) / 110));
    const step = Math.ceil(days / room);
    const ticks: DateTick[] = [];
    for (let i = 0; i < days; i += step) {
      const date = new Date(this.start().getTime() + i * DAY_MS);
      ticks.push({ x: this.x(date), label: formatAppDate(date) });
    }
    return ticks;
  });

  constructor() {
    const host = inject(ElementRef<HTMLElement>).nativeElement;
    const observer = new ResizeObserver(([e]) => this.width.set(Math.floor(e.contentRect.width)));
    observer.observe(host);
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  protected priceY(price: number): number {
    const { min, max } = this.priceScale();
    return this.priceBottom - ((price - min) / (max - min)) * PRICE_HEIGHT;
  }

  protected profitY(profit: number): number {
    const { min, max } = this.profitScale();
    return this.profitBottom - ((profit - min) / (max - min)) * PROFIT_HEIGHT;
  }

  protected fdAt(date: Date): number {
    return bankFdInterest(this.invested(), this.start(), date);
  }

  protected showSale(event: MouseEvent, dot: SaleDot) {
    this.hovered.set({ origin: event.target as Element, dot });
  }

  private x(date: Date): number {
    const span = this.end().getTime() - this.start().getTime() || DAY_MS;
    return this.left + ((date.getTime() - this.start().getTime()) / span) * (this.right() - this.left);
  }
}
