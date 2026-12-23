import { Routes } from '@angular/router';
import { BiologyPageComponent } from './pages/biology-page';
import { ChemistryPageComponent } from './pages/chemistry-page';
import { HomePageComponent } from './pages/home-page';
import { MathPageComponent } from './pages/math-page';
import { PhysicsPageComponent } from './pages/physics-page';

export const routes: Routes = [
  { path: 'home-page', component: HomePageComponent },
  { path: 'physics-page', component: PhysicsPageComponent },
  { path: 'chemistry-page', component: ChemistryPageComponent },
  { path: 'math-page', component: MathPageComponent },
  { path: 'biology-page', component: BiologyPageComponent },
  { path: '', pathMatch: 'full', redirectTo: 'home-page' },
  { path: '**', redirectTo: 'home-page' },
];
