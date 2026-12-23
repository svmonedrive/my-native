import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterOutlet } from '@angular/router';
import { ParallaxHeroDirective } from '../../../components/parallax-hero';
import { SectionPanelComponent, SectionViewService } from '../../../components/section-panel';
import { planWeekRoute, planWeeksOfTopic } from '../../bscp-plan-page/bscp-plan';
import { APPSEC_TOPICS, findTopic, findTopicGroup, topicRoute } from '../appsec-topics';

/**
 * Route component of /appsec-page/<topic>-page (topic id from the route data): the topic header, its chapters in
 * a left panel (only when it has more than one), and the topic's own content (child route) on the right.
 */
@Component({
  imports: [ParallaxHeroDirective, RouterLink, RouterOutlet, SectionPanelComponent],
  selector: 'app-topic-shell',
  templateUrl: './topic-shell.component.html',
  styleUrl: './topic-shell.component.scss',
  host: { class: 'page page-reading', '[style.--accent]': 'group()?.accent', '[style.--accent-2]': 'group()?.accent2' },
  providers: [SectionViewService],
})
export class TopicShellComponent {
  private readonly topicId: string = inject(ActivatedRoute).snapshot.data['topicId'];

  protected readonly topic = computed(() => findTopic(this.topicId));
  protected readonly group = computed(() => findTopicGroup(this.topic()?.group ?? 'server'));
  protected readonly planWeeks = planWeeksOfTopic(this.topicId);
  private readonly index = APPSEC_TOPICS.findIndex((t) => t.id === this.topicId);
  protected readonly previous = APPSEC_TOPICS[this.index - 1];
  protected readonly next = APPSEC_TOPICS[this.index + 1];
  protected readonly topicRoute = topicRoute;
  protected readonly weekRoute = planWeekRoute;

  constructor() {
    inject(SectionViewService).sections.set(this.topic()?.sections ?? []);
  }
}
