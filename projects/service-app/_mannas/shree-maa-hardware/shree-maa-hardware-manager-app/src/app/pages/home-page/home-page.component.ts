import { Dialog } from '@angular/cdk/dialog';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map, merge } from 'rxjs';
import { OrderCreateComponent } from './order-create';
import { OrderTimelineComponent } from './order-timeline';
import { openOrderDetailsDialog } from './order-details-dialog';
import { openPriceTypeDialog } from './price-type-dialog';
import { Order } from './home-page';
import { AppUpdateService } from '../../services/app-update';
import { isOpenOrder, OrdersService } from '../../services/orders';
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
  private readonly drafts = inject(PriceDraftsService);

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

    // No reload into a new deploy while a dialog is open (an order being made or weighed). What is entered in an
    // order table is kept on the device (PriceDraftsService), so a reload with the dialogs closed loses nothing.
    const dialogOpen = toSignal(
      merge(this.dialog.afterOpened.pipe(map(() => true)), this.dialog.afterAllClosed.pipe(map(() => false))),
      { initialValue: false },
    );
    // The item list (names, wholesale / retail prices) right away: the order table needs it, and the ⋮ menu
    // shows the GitHub API calls left, which only the first load tells.
    inject(ItemsService).load();

    inject(AppUpdateService).holdWhile(dialogOpen, destroyRef);
  }

  /**
   * A tapped new order first asks Wholesale or Retail (small dialog), then opens full screen at the picked type;
   * closing the small dialog without a pick opens nothing. A paused (Draft) order opens at once at the type it was
   * saved with, and so does a done or cancelled one (its type is locked). Closing the order dialog clears the selection.
   */
  protected open(order: Order) {
    if (!isOpenOrder(order) || this.drafts.isPaused(order.id)) {
      this.openDetails(order);
      return;
    }
    const current = this.drafts.priceType(order.id);
    openPriceTypeDialog(this.dialog, { customerName: order.customerName, current }).closed.subscribe((type) => {
      if (!type) return;
      this.drafts.setPriceType(order.id, type);
      this.openDetails(order);
    });
  }

  private openDetails(order: Order) {
    this.picked.set(order);
    openOrderDetailsDialog(this.dialog, { order: this.selected }).closed.subscribe(() => this.picked.set(null));
  }
}
