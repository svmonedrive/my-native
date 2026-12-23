import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ParallaxHeroDirective } from '../../components/parallax-hero';
import { PLAN_CLOSING, PLAN_PARALLEL, PLAN_PHASES, planWeekRoute } from './bscp-plan';
import { PlanHeroComponent } from './plan-hero';
import { PlanLayout, PlanViewService } from './plan-view.service';
import { RichTextComponent } from './rich-text';
import { WeekFocusComponent } from './week-focus';

@Component({
  imports: [ParallaxHeroDirective, PlanHeroComponent, RichTextComponent, RouterLink, WeekFocusComponent],
  selector: 'app-bscp-plan-page',
  templateUrl: './bscp-plan-page.component.html',
  styleUrl: './bscp-plan-page.component.scss',
  host: { class: 'page' },
  providers: [PlanViewService],
})
export class BscpPlanPageComponent {
  protected readonly view = inject(PlanViewService);
  protected readonly phases = PLAN_PHASES;
  protected readonly parallel = PLAN_PARALLEL;
  protected readonly closing = PLAN_CLOSING;
  protected readonly weekRoute = planWeekRoute;
  protected readonly layouts: { id: PlanLayout; icon: string; label: string }[] = [
    { id: 'timeline', icon: '☰', label: 'Timeline' },
    { id: 'focus', icon: '◧', label: 'One by one' },
  ];
}
