import { CdkConnectedOverlay, ConnectedPosition } from '@angular/cdk/overlay';
import { Component, DestroyRef, ElementRef, computed, inject, input, signal } from '@angular/core';

import { formatAppDate } from '../../../../date-format';
import { BANK_FD_PERCENT, DAY_MS, bankFdInterest } from '../../sell-story-dialog/sell-story';
import { apart, niceScale, tickDates } from '../../sell-story-dialog/sell-story-chart/sell-story-chart';
import { ProfitStep, addDays, profitOn, rupees, startOfDay } from '../business-fd';

const MARGIN = { left: 72, right: 132, top: 28 };
const PLOT_HEIGHT = 320;

/** The day under the mouse and where to put its card (a screen point). */
interface HoveredDay {
  date: Date;
  x: number;
  business: number;
  fd: number;
  origin: { x: number; y: number };
}

/**
 * The shop's profit so far (all items, all lots) against what a bank FD would have paid on the shop's capital,
 * from `start` to the end of the year. The business line runs to today; the FD line is dashed to today, then
 * dotted on to the year end (where it will be if nothing changes). Drawn in pixels at the host's width.
 */
@Component({
  selector: 'app-business-fd-chart',
  imports: [CdkConnectedOverlay],
  templateUrl: './business-fd-chart.component.html',
  styleUrl: './business-fd-chart.component.scss',
})
export class BusinessFdChartComponent {
  readonly steps = input.required<ProfitStep[]>();
  readonly capital = input.required<number>();
  readonly start = input.required<Date>();
  /** The end of today. */
  readonly today = input.required<Date>();
  /** 1 Jan of next year. */
  readonly yearEnd = input.required<Date>();

  protected readonly Math = Math;
  protected readonly rupees = rupees;
  protected readonly fdPercent = BANK_FD_PERCENT;
  protected readonly left = MARGIN.left;
  protected readonly top = MARGIN.top;
  protected readonly bottom = MARGIN.top + PLOT_HEIGHT;
  protected readonly height = MARGIN.top + PLOT_HEIGHT + 32;
  protected readonly width = signal(0);
  protected readonly right = computed(() => this.width() - MARGIN.right);
  protected readonly hovered = signal<HoveredDay | null>(null);
  protected readonly popupPositions: ConnectedPosition[] = [
    { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -12 },
    { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: 12 },
  ];

  protected readonly businessNow = computed(() => this.steps().at(-1)?.profitSoFar ?? 0);
  protected readonly fdNow = computed(() => this.fdAt(this.today()));
  protected readonly fdYearEnd = computed(() => this.fdAt(this.yearEnd()));

  protected readonly scale = computed(() => {
    const values = [0, this.fdYearEnd(), ...this.steps().map((s) => s.profitSoFar)];
    return niceScale(Math.min(...values), Math.max(...values), 5);
  });

  protected readonly zeroY = computed(() => this.y(0));
  protected readonly todayX = computed(() => this.x(this.today()));

  protected readonly businessPath = computed(() => {
    let d = `M ${this.x(this.start())} ${this.zeroY()}`;
    for (const s of this.steps()) d += ` H ${this.x(s.date)} V ${this.y(s.profitSoFar)}`;
    return d + ` H ${this.todayX()}`;
  });

  protected readonly businessArea = computed(
    () => `${this.businessPath()} V ${this.zeroY()} H ${this.x(this.start())} Z`,
  );

  protected readonly fdPathToday = computed(
    () => `M ${this.x(this.start())} ${this.zeroY()} L ${this.todayX()} ${this.y(this.fdNow())}`,
  );

  protected readonly fdPathAhead = computed(
    () => `M ${this.todayX()} ${this.y(this.fdNow())} L ${this.right()} ${this.y(this.fdYearEnd())}`,
  );

  /** Labels beside today's ends of the two lines, pushed apart when close: [business, FD]. */
  protected readonly todayLabelY = computed(() => apart(this.y(this.businessNow()), this.y(this.fdNow())));

  protected readonly dateTicks = computed(() =>
    tickDates(this.start(), this.yearEnd(), this.right() - this.left).map((d) => ({ x: this.x(d), label: formatAppDate(d) })),
  );

  constructor() {
    const host = inject(ElementRef<HTMLElement>).nativeElement;
    const observer = new ResizeObserver(([e]) => this.width.set(Math.floor(e.contentRect.width)));
    observer.observe(host);
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  protected y(value: number): number {
    const { min, max } = this.scale();
    return this.bottom - ((value - min) / (max - min)) * PLOT_HEIGHT;
  }

  /** Picks the day under the mouse, up to today; the FD value is what it has paid by the end of that day. */
  protected onMove(event: MouseEvent) {
    const box = (event.currentTarget as SVGElement).ownerSVGElement!.getBoundingClientRect();
    const share = (event.clientX - box.left - this.left) / (this.right() - this.left);
    const span = this.yearEnd().getTime() - this.start().getTime();
    const lastDay = addDays(this.today(), -1);
    const picked = startOfDay(new Date(this.start().getTime() + share * span));
    const date = picked < this.start() ? this.start() : picked > lastDay ? startOfDay(lastDay) : picked;
    const business = profitOn(this.steps(), date);
    const fd = this.fdAt(addDays(date, 1));
    const x = this.x(date);
    this.hovered.set({ date, x, business, fd, origin: { x: box.left + x, y: box.top + Math.min(this.y(business), this.y(fd)) } });
  }

  protected label(date: Date): string {
    return formatAppDate(date);
  }

  private fdAt(date: Date): number {
    return bankFdInterest(this.capital(), this.start(), date);
  }

  private x(date: Date): number {
    const span = this.yearEnd().getTime() - this.start().getTime() || DAY_MS;
    return this.left + ((date.getTime() - this.start().getTime()) / span) * (this.right() - this.left);
  }
}
