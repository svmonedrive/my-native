import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterOutlet } from '@angular/router';
import { ParallaxHeroDirective } from '../../../../components/parallax-hero';
import { SectionPanelComponent, SectionViewService } from '../../../../components/section-panel';
import { findTopic, topicRoute } from '../../../appsec-page/appsec-topics';
import { PLAN_WEEK_COUNT, PLAN_WEEK_TOPICS, findPlanWeek, planWeekRoute } from '../../bscp-plan';
import { RichTextComponent } from '../../rich-text';
import { WEEK_TOPICS } from '../week-topics';

/**
 * Route component of /bscp-plan-page/week-N-page (N from the route data): the week header, a left panel with the
 * week's topics, and the week's own page (child route) on the right. A new instance per week, since each week
 * has its own route.
 */
@Component({
  imports: [ParallaxHeroDirective, RichTextComponent, RouterLink, RouterOutlet, SectionPanelComponent],
  selector: 'app-week-shell',
  templateUrl: './week-shell.component.html',
  styleUrl: './week-shell.component.scss',
  host: { class: 'page page-reading', '[attr.data-phase]': 'entry()?.phase?.number' },
  providers: [SectionViewService],
})
export class WeekShellComponent {
  protected readonly week: number = inject(ActivatedRoute).snapshot.data['week'];

  protected readonly entry = computed(() => findPlanWeek(this.week));
  protected readonly previous = computed(() => findPlanWeek(this.week - 1)?.item);
  protected readonly next = computed(() => findPlanWeek(this.week + 1)?.item);
  protected readonly weeks = Array.from({ length: PLAN_WEEK_COUNT }, (_, i) => i + 1);
  protected readonly weekRoute = planWeekRoute;
  protected readonly topicRoute = topicRoute;
  protected readonly libraryTopics = (PLAN_WEEK_TOPICS[this.week] ?? []).map((id) => findTopic(id)).filter((t) => !!t);

  constructor() {
    inject(SectionViewService).sections.set(WEEK_TOPICS[this.week] ?? []);
  }

  protected phaseOf(week: number): number | undefined {
    return findPlanWeek(week)?.phase.number;
  }
}
