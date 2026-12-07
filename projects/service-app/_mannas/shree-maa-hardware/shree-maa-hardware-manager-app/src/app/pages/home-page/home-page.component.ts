import { Dialog } from '@angular/cdk/dialog';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map, merge } from 'rxjs';
import { OrderCreateComponent } from './order-create';
import { OrderTimelineComponent } from './order-timeline';
import { openOrderDetailsDialog } from './order-details-dialog';
import { Order } from './home-page';
import { AppUpdateService } from '../../services/app-update';
import { OrdersService } from '../../services/orders';
import { ItemsService } from '../../services/items';
import { PriceDraftsService } from '../../services/price-drafts';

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
    const destroyRef = inject(DestroyRef);
    // Leaving the page (e.g. Sign out) also closes an open order dialog.
    destroyRef.onDestroy(() => this.dialog.closeAll());

    // No reload into a new deploy while a dialog is open (an order being made or weighed) or something typed
    // in an order table (in memory only) would be lost.
    const dialogOpen = toSignal(
      merge(this.dialog.afterOpened.pipe(map(() => true)), this.dialog.afterAllClosed.pipe(map(() => false))),
      { initialValue: false },
    );
    // The item list (names, wholesale / retail prices) right away: the order table needs it, and the ⋮ menu
    // shows the GitHub API calls left, which only the first load tells.
    inject(ItemsService).load();

    const drafts = inject(PriceDraftsService);
    inject(AppUpdateService).holdWhile(
      computed(() => dialogOpen() || drafts.anyTyped()),
      destroyRef,
    );
  }

  /** The tapped order opens full screen; closing the dialog clears the selection. */
  protected open(order: Order) {
    this.picked.set(order);
    openOrderDetailsDialog(this.dialog, { order: this.selected }).closed.subscribe(() => this.picked.set(null));
  }
}
