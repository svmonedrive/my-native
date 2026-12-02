import { Routes } from '@angular/router';
import { HomePageComponent } from './pages/home-page';

// Open to everyone: no login page. Orders are sent with a silent anonymous sign-in (see OrdersService).
export const routes: Routes = [
  { path: 'home-page', component: HomePageComponent },
  { path: '', pathMatch: 'full', redirectTo: 'home-page' },
  { path: '**', redirectTo: 'home-page' },
];
