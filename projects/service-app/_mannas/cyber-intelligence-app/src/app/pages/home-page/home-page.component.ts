import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NeuralNetworkComponent } from '../../components/neural-network';
import { ParallaxHeroDirective } from '../../components/parallax-hero';
import { TypingTerminalComponent } from '../../components/typing-terminal';
import { HOME_CATCHPHRASES, SECURITY_TOPICS, STUDY_PLANS, SecurityTopic, StudyPlan } from './security-topics';

@Component({
  imports: [NeuralNetworkComponent, ParallaxHeroDirective, RouterLink, TypingTerminalComponent],
  selector: 'app-home-page',
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
  host: { class: 'page' },
})
export class HomePageComponent {
  protected readonly catchphrases = HOME_CATCHPHRASES;
  protected readonly topics = SECURITY_TOPICS;
  protected readonly plans = STUDY_PLANS;
  protected readonly stats = [
    { value: String(SECURITY_TOPICS.length), label: 'Topics' },
    { value: String(STUDY_PLANS.length), label: STUDY_PLANS.length === 1 ? 'Study plan' : 'Study plans' },
    { value: '∞', label: 'Curiosity' },
    { value: '0', label: 'Trust' },
  ];

  private readonly topicsById = new Map(SECURITY_TOPICS.map((t) => [t.id, t]));

  protected plansOf(topic: SecurityTopic): StudyPlan[] {
    return this.plans.filter((p) => p.topicId === topic.id);
  }

  protected topicOf(plan: StudyPlan): SecurityTopic | undefined {
    return this.topicsById.get(plan.topicId);
  }

  protected accentVar(topic: SecurityTopic | undefined): string {
    return `var(--ci-${topic?.accent ?? 'violet'})`;
  }
}
