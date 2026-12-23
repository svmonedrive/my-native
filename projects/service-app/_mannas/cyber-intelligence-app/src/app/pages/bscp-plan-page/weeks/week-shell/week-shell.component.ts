import { Component, ElementRef, computed, inject, viewChild } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterOutlet } from '@angular/router';
import { PLAN_WEEK_COUNT, findPlanWeek, planWeekRoute } from '../../bscp-plan';
import { RichTextComponent } from '../../rich-text';
import { WeekViewService } from '../week-view.service';

/**
 * Route component of /bscp-plan-page/week-N-page (N from the route data): the week header, a left panel with the
 * week's topics, and the week's own page (child route) on the right. A new instance per week, since each week
 * has its own route.
 */
@Component({
  imports: [RichTextComponent, RouterLink, RouterOutlet],
  selector: 'app-week-shell',
  templateUrl: './week-shell.component.html',
  styleUrl: './week-shell.component.scss',
  host: { class: 'page page-wide', '[attr.data-phase]': 'entry()?.phase?.number' },
  providers: [WeekViewService],
})
export class WeekShellComponent {
  protected readonly view = inject(WeekViewService);
  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');

  protected readonly entry = computed(() => findPlanWeek(this.view.week()));
  protected readonly previous = computed(() => findPlanWeek(this.view.week() - 1)?.item);
  protected readonly next = computed(() => findPlanWeek(this.view.week() + 1)?.item);
  protected readonly weeks = Array.from({ length: PLAN_WEEK_COUNT }, (_, i) => i + 1);
  protected readonly weekRoute = planWeekRoute;

  constructor() {
    this.view.week.set(inject(ActivatedRoute).snapshot.data['week']);
  }

  protected pick(topicId: string): void {
    this.view.topicId.set(topicId);
    // After picking from far down a long topic, bring the new topic's start into view.
    const box = this.content().nativeElement;
    if (box.getBoundingClientRect().top < 0) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  protected phaseOf(week: number): number | undefined {
    return findPlanWeek(week)?.phase.number;
  }
}
