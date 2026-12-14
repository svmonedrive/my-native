import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { I18nService } from '../../i18n/i18n.service';
import { TranslatePipe } from '../../i18n/translate.pipe';
import { DATE_LOCALES, TimelineEvent } from '../site-events';

export type CalendarView = 'month' | 'year';

interface CalendarDay {
  day: number;
  iso: string;
  today: boolean;
  events: readonly TimelineEvent[];
}

interface CalendarMonth {
  /** 0-11 */
  month: number;
  name: string;
  /** Leading nulls fill the week before the 1st. */
  cells: (CalendarDay | null)[];
}

const NO_EVENTS: readonly TimelineEvent[] = [];

/**
 * Event calendar with a Month view (a big grid, each event's title on its day) and a Year view (12 small months,
 * event days filled). ‹ › page by month or by year; in the Year view a month's name or an event day opens that month.
 */
@Component({
  selector: 'lib-event-calendar',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './event-calendar.component.html',
  styleUrl: './event-calendar.component.scss',
})
export class EventCalendarComponent {
  readonly events = input.required<readonly TimelineEvent[]>();
  readonly initialView = input<CalendarView>('month');

  private readonly i18n = inject(I18nService);
  private readonly todayIso = toIso(new Date());

  private readonly pickedView = signal<CalendarView | null>(null);
  protected readonly view = computed(() => this.pickedView() ?? this.initialView());
  /** First day of the month on show; the Year view shows its year. */
  protected readonly anchor = signal(firstOfMonth(new Date()));

  private readonly locale = computed(() => DATE_LOCALES[this.i18n.lang()]);

  private readonly byDate = computed(() => {
    const map = new Map<string, TimelineEvent[]>();
    for (const e of this.events()) {
      const list = map.get(e.date);
      if (list) list.push(e);
      else map.set(e.date, [e]);
    }
    return map;
  });

  protected readonly label = computed(() => {
    const options: Intl.DateTimeFormatOptions =
      this.view() === 'year' ? { year: 'numeric' } : { month: 'long', year: 'numeric' };
    return new Intl.DateTimeFormat(this.locale(), options).format(this.anchor());
  });

  /** Sunday first; 4 Jan 1970 was a Sunday. */
  protected readonly weekdays = computed(() => weekdayNames(this.locale(), 'short'));
  protected readonly weekdayInitials = computed(() => weekdayNames(this.locale(), 'narrow'));

  protected readonly month = computed(() => this.buildMonth(this.anchor().getFullYear(), this.anchor().getMonth()));

  protected readonly year = computed(() => {
    const y = this.anchor().getFullYear();
    return Array.from({ length: 12 }, (_, m) => this.buildMonth(y, m));
  });

  protected setView(view: CalendarView): void {
    this.pickedView.set(view);
  }

  protected shift(step: number): void {
    const a = this.anchor();
    const months = this.view() === 'year' ? step * 12 : step;
    this.anchor.set(new Date(a.getFullYear(), a.getMonth() + months, 1));
  }

  protected openMonth(month: number): void {
    this.anchor.set(new Date(this.anchor().getFullYear(), month, 1));
    this.pickedView.set('month');
  }

  protected eventTitles(day: CalendarDay): string {
    return day.events.map((e) => this.i18n.t(e.titleKey)).join('\n');
  }

  private buildMonth(year: number, month: number): CalendarMonth {
    const first = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (CalendarDay | null)[] = Array(first.getDay()).fill(null);
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = toIso(new Date(year, month, day));
      cells.push({ day, iso, today: iso === this.todayIso, events: this.byDate().get(iso) ?? NO_EVENTS });
    }
    const name = new Intl.DateTimeFormat(this.locale(), { month: 'long' }).format(first);
    return { month, name, cells };
  }
}

function weekdayNames(locale: string, weekday: 'short' | 'narrow'): string[] {
  const fmt = new Intl.DateTimeFormat(locale, { weekday });
  return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(1970, 0, 4 + i)));
}

function firstOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function toIso(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${mm}-${dd}`;
}
