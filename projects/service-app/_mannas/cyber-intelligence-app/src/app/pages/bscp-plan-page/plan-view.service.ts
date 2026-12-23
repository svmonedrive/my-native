import { Injectable, signal } from '@angular/core';
import { PLAN_PHASES } from './bscp-plan';

export type PlanLayout = 'timeline' | 'focus';

/** Layout and current week of the plan page; provided by the page, shared with its hero. Not saved. */
@Injectable()
export class PlanViewService {
  readonly layout = signal<PlanLayout>('timeline');
  readonly week = signal(1);

  /** Id of the element to scroll to for a phase: its section in the timeline, the week view in focus. */
  showPhase(phase: number): string {
    if (this.layout() === 'timeline') return `phase-${phase}`;
    const first = PLAN_PHASES.find((p) => p.number === phase)?.items[0]?.week;
    if (first) this.week.set(first);
    return 'plan-view';
  }
}
