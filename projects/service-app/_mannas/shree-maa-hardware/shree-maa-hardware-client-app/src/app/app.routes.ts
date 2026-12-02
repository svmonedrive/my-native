import { Routes } from '@angular/router';
import { ContactDetailsPageComponent } from './pages/contact-details-page';
import { OrderPlacePageComponent } from './pages/order-place-page';
import { SelectItemPageComponent } from './pages/select-item-page';

// Open to everyone: no login page. Orders are sent with a silent anonymous sign-in (see OrdersService).
// Flow: select-item-page -> order-place-page -> contact-details-page.
export const routes: Routes = [
  { path: 'select-item-page', component: SelectItemPageComponent },
  { path: 'order-place-page', component: OrderPlacePageComponent },
  { path: 'contact-details-page', component: ContactDetailsPageComponent },
  { path: '', pathMatch: 'full', redirectTo: 'select-item-page' },
  { path: '**', redirectTo: 'select-item-page' },
];
