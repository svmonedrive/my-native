import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { I18nService } from '../../i18n/i18n.service';
import { TranslatePipe } from '../../i18n/translate.pipe';
import { DATE_LOCALES, TimelineEvent } from '../site-events';

interface CalendarDay {
  day: number;
  iso: string;
  today: boolean;
  events: TimelineEvent[];
}

/** Placeholder month calendar of events: a month grid with ‹ › paging, each event's title on its day. */
@Component({
  selector: 'lib-event-calendar',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './event-calendar.component.html',
  styleUrl: './event-calendar.component.scss',
})
export class EventCalendarComponent {
  readonly events = input.required<readonly TimelineEvent[]>();

  private readonly i18n = inject(I18nService);
  private readonly todayIso = toIso(new Date());

  /** First day of the month on show. */
  protected readonly month = signal(firstOfMonth(new Date()));

  private readonly locale = computed(() => DATE_LOCALES[this.i18n.lang()]);

  protected readonly monthLabel = computed(() =>
    new Intl.DateTimeFormat(this.locale(), { month: 'long', year: 'numeric' }).format(this.month()),
  );

  /** Sunday first; 4 Jan 1970 was a Sunday. */
  protected readonly weekdays = computed(() => {
    const fmt = new Intl.DateTimeFormat(this.locale(), { weekday: 'short' });
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(1970, 0, 4 + i)));
  });

  /** Leading nulls fill the week before the 1st. */
  protected readonly cells = computed<(CalendarDay | null)[]>(() => {
    const first = this.month();
    const year = first.getFullYear();
    const month = first.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (CalendarDay | null)[] = Array(first.getDay()).fill(null);
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = toIso(new Date(year, month, day));
      cells.push({
        day,
        iso,
        today: iso === this.todayIso,
        events: this.events().filter((e) => e.date === iso),
      });
    }
    return cells;
  });

  protected shift(months: number): void {
    const m = this.month();
    this.month.set(new Date(m.getFullYear(), m.getMonth() + months, 1));
  }
}

function firstOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function toIso(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${mm}-${dd}`;
}
