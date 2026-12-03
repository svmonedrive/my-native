import { DatePipe } from '@angular/common';
import { Component, inject, input, linkedSignal, signal } from '@angular/core';
import { Order, OrdersService } from '../../../services/orders';

/** The order the manager is working on: customer, items, and "Mark as done". */
@Component({
  selector: 'app-serving-item',
  imports: [DatePipe],
  templateUrl: './serving-item.component.html',
  styleUrl: './serving-item.component.scss',
})
export class ServingItemComponent {
  private readonly ordersService = inject(OrdersService);

  /** `null` = nothing picked yet. */
  readonly order = input<Order | null>(null);
  /** false when the caller already shows the name and status (timeline card). */
  readonly showHeader = input(true);

  protected readonly saving = signal(false);
  /** Cleared whenever another order is shown. */
  protected readonly saveError = linkedSignal<Order | null, string | null>({
    source: this.order,
    computation: () => null,
  });

  protected async markDone(order: Order) {
    this.saving.set(true);
    this.saveError.set(null);
    try {
      await this.ordersService.setStatus(order.id, 'done');
    } catch (e) {
      this.saveError.set(e instanceof Error ? e.message : String(e));
    } finally {
      this.saving.set(false);
    }
  }
}
