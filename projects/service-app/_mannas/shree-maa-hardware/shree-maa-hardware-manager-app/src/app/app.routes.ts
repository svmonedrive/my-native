import { Routes } from '@angular/router';
import { authGuard } from 'a-common-lib';
import { LoginPageComponent } from './pages/login-page';

export const routes: Routes = [
  { path: 'login-page', component: LoginPageComponent },
  // Lazy: the home page (panels, timeline, dialog, forms) is its own chunk, keeping the initial bundle
  // under the 1 MB production budget (Firebase alone is most of it).
  {
    path: 'home-page',
    loadComponent: () => import('./pages/home-page').then((m) => m.HomePageComponent),
    canActivate: [authGuard()],
  },
  { path: '', pathMatch: 'full', redirectTo: 'home-page' },
  { path: '**', redirectTo: 'home-page' },
];
