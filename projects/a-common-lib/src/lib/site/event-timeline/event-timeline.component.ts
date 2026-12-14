import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { I18nService } from '../../i18n/i18n.service';
import { TranslatePipe } from '../../i18n/translate.pipe';
import { TabComponent, TabsComponent } from '../../tabs';
import { EventCalendarComponent } from '../event-calendar/event-calendar.component';
import { RevealDirective } from '../reveal.directive';
import { SectionHeadingComponent } from '../section-heading/section-heading.component';
import { DATE_LOCALES, TimelineEvent } from '../site-events';

/** Events section: heading, then List (vertical timeline) and Calendar tabs. Give the element `id="events"` to anchor it. */
@Component({
  selector: 'lib-event-timeline',
  imports: [TranslatePipe, SectionHeadingComponent, RevealDirective, TabsComponent, TabComponent, EventCalendarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './event-timeline.component.html',
  styleUrl: './event-timeline.component.scss',
})
export class EventTimelineComponent {
  readonly titleKey = input.required<string>();
  readonly subtitleKey = input<string>();
  readonly events = input.required<readonly TimelineEvent[]>();

  private readonly i18n = inject(I18nService);

  protected formatDate(iso: string): string {
    const date = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(date.getTime())) return iso;
    return new Intl.DateTimeFormat(DATE_LOCALES[this.i18n.lang()], {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  }
}
