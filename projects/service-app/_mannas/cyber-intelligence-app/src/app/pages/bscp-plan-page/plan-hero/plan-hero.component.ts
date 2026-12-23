import { Component, inject } from '@angular/core';
import { TypingTerminalComponent } from '../../../components/typing-terminal';
import { PLAN_CADENCE, PLAN_CATCHPHRASES, PLAN_PHASES, PLAN_TARGET } from '../bscp-plan';
import { PlanViewService } from '../plan-view.service';

@Component({
  imports: [TypingTerminalComponent],
  selector: 'app-plan-hero',
  templateUrl: './plan-hero.component.html',
  styleUrl: './plan-hero.component.scss',
  host: { class: 'hero', role: 'banner' },
})
export class PlanHeroComponent {
  private readonly view = inject(PlanViewService);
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
  protected showPhase(phase: number): void {
    const id = this.view.showPhase(phase);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
