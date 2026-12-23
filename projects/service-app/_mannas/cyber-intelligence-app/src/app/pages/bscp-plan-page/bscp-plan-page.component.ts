import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { PlanHeroComponent } from './plan-hero';
import { PLAN_CLOSING, PLAN_PARALLEL, PLAN_PHASES } from './bscp-plan';

@Component({
  imports: [NgTemplateOutlet, PlanHeroComponent],
  selector: 'app-bscp-plan-page',
  templateUrl: './bscp-plan-page.component.html',
  styleUrl: './bscp-plan-page.component.scss',
  host: { class: 'page' },
})
export class BscpPlanPageComponent {
  protected readonly phases = PLAN_PHASES;
  protected readonly parallel = PLAN_PARALLEL;
  protected readonly closing = PLAN_CLOSING;
}
