import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ParallaxHeroDirective } from '../../components/parallax-hero';
import { PLAN_WEEK_TOPICS, planWeeksOfTopic } from '../bscp-plan-page/bscp-plan';
import { APPSEC_TOPICS, AppsecTopic, TOPIC_GROUPS, topicRoute } from './appsec-topics';

/** Application Security library: PortSwigger's 32 web security topics in their three groups. */
@Component({
  imports: [ParallaxHeroDirective, RouterLink],
  selector: 'app-appsec-page',
  templateUrl: './appsec-page.component.html',
  styleUrl: './appsec-page.component.scss',
  host: { class: 'page' },
})
export class AppsecPageComponent {
  protected readonly groups = TOPIC_GROUPS.map((group) => ({
    ...group,
    topics: APPSEC_TOPICS.filter((t) => t.group === group.id),
  }));
  private readonly inPlan = new Set(Object.values(PLAN_WEEK_TOPICS).flat());
  protected readonly stats = [
    { value: String(APPSEC_TOPICS.length), label: 'Topics' },
    { value: String(TOPIC_GROUPS.length), label: 'Groups' },
    { value: String(this.inPlan.size), label: 'In BSCP plan' },
    { value: String(APPSEC_TOPICS.filter((t) => t.sections.length > 1).length), label: 'With material' },
  ];
  protected readonly topicRoute = topicRoute;

  protected weeksOf(topic: AppsecTopic): number[] {
    return planWeeksOfTopic(topic.id);
  }
}
