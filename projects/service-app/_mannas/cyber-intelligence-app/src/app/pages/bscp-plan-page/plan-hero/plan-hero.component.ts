import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TypingTerminalComponent } from '../../../components/typing-terminal';
import { PLAN_CADENCE, PLAN_CATCHPHRASES, PLAN_PHASES, PLAN_TARGET } from '../bscp-plan';

@Component({
  imports: [RouterLink, TypingTerminalComponent],
  selector: 'app-plan-hero',
  templateUrl: './plan-hero.component.html',
  styleUrl: './plan-hero.component.scss',
  host: { class: 'hero', role: 'banner' },
})
export class PlanHeroComponent {
  protected readonly target = PLAN_TARGET;
  protected readonly cadence = PLAN_CADENCE;
  protected readonly phases = PLAN_PHASES;
  protected readonly catchphrases = PLAN_CATCHPHRASES;
  protected readonly stats = [
    { value: '12', label: 'Weeks' },
    { value: '3', label: 'Phases' },
    { value: '4h', label: 'Exam' },
    { value: '2', label: 'Full chains' },
  ];

  /** A plain #anchor link would resolve against the base href and reload the app. */
  protected scrollTo(id: string): void {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
