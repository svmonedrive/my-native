import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { Order, OrderStatus } from '../../home-page';
import { isOpenOrder, OrdersService } from '../../../../services/orders';
import { OrderTableComponent } from './order-table';

/**
 * The order the manager is working on (inside the order dialog, which shows the name, status, date-time and
 * "Mark as done"): call button, then the item table (`app-order-table`).
 * Right end of the phone number row, no question asked (only the status label changes):
 * - "Cancel order" (new orders): sets status cancelled, then emits `cancelled` (the dialog closes on it);
 * - "Mark as New" (cancelled orders, the customer asked again): sets status new; the order stays open here.
 */
@Component({
  selector: 'app-order-details',
  imports: [OrderTableComponent],
  templateUrl: './order-details.component.html',
  styleUrl: './order-details.component.scss',
})
export class OrderDetailsComponent {
  private readonly ordersService = inject(OrdersService);

  readonly order = input.required<Order>();
  /** The order was cancelled (saved). */
  readonly cancelled = output<void>();

  /** The live order object changes on every snapshot; this only changes when another order is shown. */
  private readonly orderId = computed(() => this.order().id);

  /** Still to be served (new): Cancel order shows only then. */
  protected readonly isOpen = computed(() => isOpenOrder(this.order()));

  /** Cancel order / Mark as New being saved. */
  protected readonly changingStatus = signal(false);
  /** Cancel order / Mark as New failed. Cleared whenever another order is shown. */
  protected readonly statusError = linkedSignal<string, string | null>({
    source: this.orderId,
    computation: () => null,
  });

  /** Cancel order. No confirmation: only the status (label) changes, nothing is deleted. */
  protected async cancelOrder(order: Order) {
    if (await this.changeStatus(order, 'cancelled')) this.cancelled.emit();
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
