import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PLAN_WEEK_COUNT, findPlanWeek, planWeekRoute } from '../bscp-plan';
import { PlanViewService } from '../plan-view.service';
import { RichTextComponent } from '../rich-text';

/** "One by one" layout of the plan: one week at a time, a 12-step bar and previous / next. */
@Component({
  imports: [RichTextComponent, RouterLink],
  selector: 'app-week-focus',
  templateUrl: './week-focus.component.html',
  styleUrl: './week-focus.component.scss',
  host: { '[attr.data-phase]': 'entry()?.phase?.number' },
})
export class WeekFocusComponent {
  private readonly view = inject(PlanViewService);

  protected readonly week = this.view.week;
  protected readonly weeks = Array.from({ length: PLAN_WEEK_COUNT }, (_, i) => i + 1);
  protected readonly entry = computed(() => findPlanWeek(this.week()));
  protected readonly previous = computed(() => findPlanWeek(this.week() - 1)?.item);
  protected readonly next = computed(() => findPlanWeek(this.week() + 1)?.item);

  protected readonly weekRoute = planWeekRoute;

  protected go(week: number): void {
    this.view.week.set(week);
  }

  protected phaseOf(week: number): number | undefined {
    return findPlanWeek(week)?.phase.number;
  }
}
