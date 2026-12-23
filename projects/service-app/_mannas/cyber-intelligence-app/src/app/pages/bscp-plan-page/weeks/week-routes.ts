import { Route, Routes } from '@angular/router';
import { WeekShellComponent } from './week-shell';

/** /bscp-plan-page/week-N-page: the shell (header, topic panel, pager) with week N's own page lazy-loaded inside. */
const weekPage = (week: number, loadComponent: Route['loadComponent']): Route => ({
  path: `bscp-plan-page/week-${week}-page`,
  component: WeekShellComponent,
  data: { week },
  children: [{ path: '', loadComponent }],
});

/** planWeekRoute() in bscp-plan.ts builds these paths. */
export const WEEK_ROUTES: Routes = [
  weekPage(1, () => import('./week-1-page').then((m) => m.Week1PageComponent)),
  weekPage(2, () => import('./week-2-page').then((m) => m.Week2PageComponent)),
  weekPage(3, () => import('./week-3-page').then((m) => m.Week3PageComponent)),
  weekPage(4, () => import('./week-4-page').then((m) => m.Week4PageComponent)),
  weekPage(5, () => import('./week-5-page').then((m) => m.Week5PageComponent)),
  weekPage(6, () => import('./week-6-page').then((m) => m.Week6PageComponent)),
  weekPage(7, () => import('./week-7-page').then((m) => m.Week7PageComponent)),
  weekPage(8, () => import('./week-8-page').then((m) => m.Week8PageComponent)),
  weekPage(9, () => import('./week-9-page').then((m) => m.Week9PageComponent)),
  weekPage(10, () => import('./week-10-page').then((m) => m.Week10PageComponent)),
  weekPage(11, () => import('./week-11-page').then((m) => m.Week11PageComponent)),
  weekPage(12, () => import('./week-12-page').then((m) => m.Week12PageComponent)),
];
