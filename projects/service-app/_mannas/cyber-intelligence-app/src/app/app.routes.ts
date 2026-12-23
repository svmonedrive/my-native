import { Routes } from '@angular/router';
import { HomePageComponent } from './pages/home-page';

export const routes: Routes = [
  { path: 'home-page', component: HomePageComponent },
  { path: '', pathMatch: 'full', redirectTo: 'home-page' },
  { path: '**', redirectTo: 'home-page' },
];
