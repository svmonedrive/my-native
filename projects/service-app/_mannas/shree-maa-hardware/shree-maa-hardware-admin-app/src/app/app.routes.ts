import { Routes } from '@angular/router';
import { DashboardPageComponent } from './pages/dashboard-page';
import { HomePageComponent } from './pages/home-page';

export const routes: Routes = [
  { path: 'dashboard-page', component: DashboardPageComponent },
  { path: 'home-page', component: HomePageComponent },
  { path: '', pathMatch: 'full', redirectTo: 'home-page' },
  { path: '**', redirectTo: 'home-page' },
];
