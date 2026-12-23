import { Routes } from '@angular/router';
import { BscpPlanPageComponent } from './pages/bscp-plan-page';
import { WEEK_ROUTES } from './pages/bscp-plan-page/weeks/week-routes';
import { HomePageComponent } from './pages/home-page';

export const routes: Routes = [
  { path: 'home-page', component: HomePageComponent },
  { path: 'bscp-plan-page', component: BscpPlanPageComponent },
  ...WEEK_ROUTES,
  { path: '', pathMatch: 'full', redirectTo: 'home-page' },
  { path: '**', redirectTo: 'home-page' },
];
