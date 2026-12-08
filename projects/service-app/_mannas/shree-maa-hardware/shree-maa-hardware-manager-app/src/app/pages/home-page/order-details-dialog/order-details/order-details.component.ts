import { Dialog } from '@angular/cdk/dialog';
import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { ConfirmDialogService } from 'a-common-lib';
import { MOBILE_PATTERN, Order, OrderStatus } from '../../home-page';
import { isOpenOrder, OrdersService } from '../../../../services/orders';
import { PriceDraftsService } from '../../../../services/price-drafts';
import { openAddItemDialog } from './add-item-dialog';
import { OrderTableComponent } from './order-table';

/**
 * The order the manager is working on (inside the order dialog, which shows the name, status, date-time and
 * "Mark as done"): round call button (phone icon), then the item table (`app-order-table`).
 * The call button first shows the number in a small dialog (it can be dialled from another phone); only its
 * Call button opens the phone's call app.
 * Right end of the phone number row:
 * - Wholesale / Retail switch (every order, wholesale at first): which price the table's Price column shows;
 *   kept per order on the device (PriceDraftsService); locked on a done or cancelled order (a completed one shows
 *   its saved bill's);
 * Status buttons (only the status label changes, nothing is deleted):
 * - "+" (icon button, new orders): opens the full-screen "Add new item" dialog on top of the order dialog
 *   (pick items, set amounts, saved into this order);
 * - "Cancel order" (⊘ icon button, new orders): after a small confirm dialog, sets status cancelled, then emits
 *   `cancelled` (the order dialog closes on it); its draft (weights, prices, Paid, switch, Draft mark) is cleared;
 * - "Mark as New" (↺ icon button, cancelled orders, the customer asked again): no question asked, sets status new;
 *   the order stays open here.
 */
@Component({
  selector: 'app-order-details',
  imports: [OrderTableComponent],
  templateUrl: './order-details.component.html',
  styleUrl: './order-details.component.scss',
})
export class OrderDetailsComponent {
  private readonly ordersService = inject(OrdersService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly dialog = inject(Dialog);
  private readonly drafts = inject(PriceDraftsService);

  readonly order = input.required<Order>();
  /** The order was cancelled (saved). */
  readonly cancelled = output<void>();

  /** The live order object changes on every snapshot; this only changes when another order is shown. */
  private readonly orderId = computed(() => this.order().id);

  /** Still to be served (new): Cancel order shows only then. */
  protected readonly isOpen = computed(() => isOpenOrder(this.order()));

  /** A done or cancelled order is read-only: the switch is locked (a completed order shows its bill's type). */
  protected readonly locked = computed(() => !this.isOpen());

  /** The order's price type: the switch's label and colour (a completed order's, as saved). */
  protected readonly priceType = computed(() => this.order().bill?.priceType ?? this.drafts.priceType(this.orderId()));

  protected togglePriceType() {
    if (!this.locked()) this.drafts.togglePriceType(this.orderId());
  }

  /** Cancel order / Mark as New being saved. */
  protected readonly changingStatus = signal(false);
  /** Cancel order / Mark as New failed. Cleared whenever another order is shown. */
  protected readonly statusError = linkedSignal<string, string | null>({
    source: this.orderId,
    computation: () => null,
  });

  /** "+": the full-screen "Add new item" dialog over this order's dialog. */
  protected addItem() {
    openAddItemDialog(this.dialog, { order: this.order() });
  }

  /**
   * Call works only for a real 10-digit mobile number: off for an Anonymous order's "Unknown" (or anything else), so
   * the phone's call app never opens with a number that cannot be dialled.
   */
  protected readonly canCall = computed(() => MOBILE_PATTERN.test(this.order().customerPhone));

  /** Phone icon: shows the number with Cancel / Call; Call opens the phone's call app. */
  protected async call(order: Order) {
    if (!this.canCall()) return;
    const confirmed = await this.confirmDialog.confirm({
      title: `Call ${order.customerName}`,
      message: order.customerPhone,
      confirmText: 'Call',
      cancelText: 'Cancel',
    });
    if (confirmed) window.location.href = `tel:${order.customerPhone}`;
  }

  /** Cancel order, once confirmed: the ⊘ sits next to "+", so a slip of the thumb must not cancel. */
  protected async cancelOrder(order: Order) {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Cancel order',
      message: `Cancel ${order.customerName}'s order? It can be marked as New again later.`,
      confirmText: 'Cancel order',
      cancelText: 'Keep order',
      danger: true,
    });
    if (!confirmed) return;
    if (await this.changeStatus(order, 'cancelled')) {
      // The dialog closes first, so the order table cannot write its values back after the clear.
      this.cancelled.emit();
      this.drafts.clear(order.id);
    }
  }

  /** Mark as New: a cancelled order goes back to new (the customer asked again). */
  protected async markNew(order: Order) {
    await this.changeStatus(order, 'new');
  }

  /** true = saved. */
  private async changeStatus(order: Order, status: OrderStatus): Promise<boolean> {
    this.changingStatus.set(true);
    this.statusError.set(null);
    try {
      await this.ordersService.setStatus(order.id, status);
      return true;
    } catch (e) {
      this.statusError.set(e instanceof Error ? e.message : String(e));
      return false;
    } finally {
      this.changingStatus.set(false);
    }
  }
}
