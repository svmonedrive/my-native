import { Component, computed, inject, signal } from '@angular/core';
import { CompletedItemsComponent } from './completed-items';
import { PendingItemsComponent } from './pending-items';
import { ServingItemComponent } from './serving-item';
import { PanelLayoutComponent } from './panel-layout';
import { Order, OrdersService } from '../../services/orders';

/** Start (left/top) = pending, main = the order being served, end (right/bottom) = completed. */
@Component({
  selector: 'app-home-page',
  imports: [PanelLayoutComponent, PendingItemsComponent, ServingItemComponent, CompletedItemsComponent],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
})
export class HomePageComponent {
  protected readonly ordersService = inject(OrdersService);

  protected readonly selectedId = signal<string | null>(null);
  /** Looked up in the live lists, so it follows status changes (pending -> completed). */
  protected readonly selected = computed<Order | null>(() => {
    const id = this.selectedId();
    const all = [...(this.ordersService.pending() ?? []), ...(this.ordersService.completed() ?? [])];
    return all.find((o) => o.id === id) ?? null;
  });

  protected open(order: Order) {
    this.selectedId.set(order.id);
    // Opening a new order marks it seen; a failure (e.g. missing rule) is only logged.
    if (order.status === 'new') {
      this.ordersService.setStatus(order.id, 'seen').catch((e) => console.warn('Could not mark seen', e));
    }
  }
}
