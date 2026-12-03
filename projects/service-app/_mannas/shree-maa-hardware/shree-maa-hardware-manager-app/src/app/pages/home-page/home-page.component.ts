import { Dialog } from '@angular/cdk/dialog';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { CompletedItemsComponent } from './completed-items';
import { PendingItemsComponent } from './pending-items';
import { ServingItemComponent } from './serving-item';
import { OrderTimelineComponent } from './order-timeline';
import { openServingItemDialog } from './serving-item-dialog';
import { PanelLayoutComponent } from './panel-layout';
import { LayoutService } from '../../services/layout';
import { Order, OrdersService } from '../../services/orders';

/**
 * split (mouse screens by default): left = pending, main = the order being served, right = completed.
 * stack (touch screens by default: phone, tablet): one timeline of all orders; a tapped order opens
 *   in a full-screen dialog.
 */
@Component({
  selector: 'app-home-page',
  imports: [
    PanelLayoutComponent,
    PendingItemsComponent,
    ServingItemComponent,
    CompletedItemsComponent,
    OrderTimelineComponent,
  ],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
})
export class HomePageComponent {
  protected readonly ordersService = inject(OrdersService);
  private readonly dialog = inject(Dialog);

  /** Device default (touch screen = stack, mouse = split) or the user's pick from the header button. */
  protected readonly layout = inject(LayoutService).layout;

  /** The order as it was when clicked. */
  private readonly picked = signal<Order | null>(null);
  protected readonly selectedId = computed(() => this.picked()?.id ?? null);
  /**
   * The live copy from the lists, so it follows status changes (pending -> completed);
   * falls back to the clicked copy when the lists no longer hold it (or it is a dummy test order).
   */
  protected readonly selected = computed<Order | null>(() => {
    const picked = this.picked();
    if (!picked) return null;
    const all = [...(this.ordersService.pending() ?? []), ...(this.ordersService.completed() ?? [])];
    return all.find((o) => o.id === picked.id) ?? picked;
  });

  constructor() {
    // Leaving the page (e.g. Sign out) also closes an open order dialog.
    inject(DestroyRef).onDestroy(() => this.dialog.closeAll());
  }

  /** Timeline: the tapped order opens full screen; closing the dialog clears the selection. */
  protected openInDialog(order: Order) {
    this.open(order);
    openServingItemDialog(this.dialog, { order: this.selected }).closed.subscribe(() => this.picked.set(null));
  }

  protected open(order: Order) {
    this.picked.set(order);
    // Opening a new order marks it seen; a failure (e.g. missing rule) is only logged.
    if (order.status === 'new') {
      this.ordersService.setStatus(order.id, 'seen').catch((e) => console.warn('Could not mark seen', e));
    }
  }
}
