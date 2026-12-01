import { Routes } from '@angular/router';
import { DashboardPageComponent } from './pages/dashboard-page';
import { ItemDetailsPageComponent } from './pages/item-details-page';
import { StockDetailsPageComponent } from './pages/stock-details-page';

export const routes: Routes = [
  { path: 'dashboard', component: DashboardPageComponent },
  { path: 'item-details', component: ItemDetailsPageComponent },
  { path: 'stock-details', component: StockDetailsPageComponent },
  { path: '', pathMatch: 'full', redirectTo: 'stock-details' },
  { path: '**', redirectTo: 'stock-details' },
];
