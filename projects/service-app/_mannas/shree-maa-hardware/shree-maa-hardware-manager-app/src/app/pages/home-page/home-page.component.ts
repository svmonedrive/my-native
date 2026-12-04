import { Dialog } from '@angular/cdk/dialog';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { OrderCreateComponent } from './order-create';
import { OrderTimelineComponent } from './order-timeline';
import { openOrderDetailsDialog } from './order-details-dialog';
import { Order } from './home-page';
import { OrdersService } from '../../services/orders';

/** One timeline of all orders; a tapped order opens in a full-screen dialog. */
@Component({
  selector: 'app-home-page',
  imports: [OrderCreateComponent, OrderTimelineComponent],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
})
export class HomePageComponent {
  protected readonly ordersService = inject(OrdersService);
  private readonly dialog = inject(Dialog);

  /** The order as it was when tapped. */
  private readonly picked = signal<Order | null>(null);
  /**
   * The live copy from the lists, so it follows status changes (new -> done / cancelled);
   * falls back to the tapped copy when the lists no longer hold it (or it is a dummy test order).
   */
  private readonly selected = computed<Order | null>(() => {
    const picked = this.picked();
    if (!picked) return null;
    const all = [...(this.ordersService.pending() ?? []), ...(this.ordersService.completed() ?? [])];
    return all.find((o) => o.id === picked.id) ?? picked;
  });

  constructor() {
    // Leaving the page (e.g. Sign out) also closes an open order dialog.
    inject(DestroyRef).onDestroy(() => this.dialog.closeAll());
  }

  /** The tapped order opens full screen; closing the dialog clears the selection. */
  protected open(order: Order) {
    this.picked.set(order);
    openOrderDetailsDialog(this.dialog, { order: this.selected }).closed.subscribe(() => this.picked.set(null));
  }
}
