import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, linkedSignal, signal, untracked } from '@angular/core';
import { FormField, applyEach, form, min } from '@angular/forms/signals';
import { Order, OrdersService } from '../../../services/orders';
import { PriceDraftsService, PriceRow } from '../../../services/price-drafts';
import { DATE_FORMATS } from '../../../date-formats';

/**
 * The order the manager is working on: customer, item table (Item, Price, Est. Weight, Act. Weight)
 * and "Mark as done". Price is typed per row (per kg / per piece), kept in memory per order
 * (PriceDraftsService), not saved. Est. Weight = what the customer ordered. Act. Weight: empty for now.
 */
@Component({
  selector: 'app-serving-item',
  imports: [DatePipe, FormField],
  templateUrl: './serving-item.component.html',
  styleUrl: './serving-item.component.scss',
})
export class ServingItemComponent {
  protected readonly formats = DATE_FORMATS;
  private readonly ordersService = inject(OrdersService);
  private readonly drafts = inject(PriceDraftsService);

  /** `null` = nothing picked yet. */
  readonly order = input<Order | null>(null);
  /** false when the caller already shows the name and status (timeline card, dialog). */
  readonly showHeader = input(true);

  /** The live order object changes on every snapshot; this only changes when another order is shown. */
  private readonly orderId = computed(() => this.order()?.id ?? null);

  protected readonly saving = signal(false);
  /** Cleared whenever another order is shown. */
  protected readonly saveError = linkedSignal<string | null, string | null>({
    source: this.orderId,
    computation: () => null,
  });

  /** One row per item; loaded from the drafts whenever another order is shown. */
  protected readonly prices = linkedSignal<string | null, PriceRow[]>({
    source: this.orderId,
    computation: () => {
      const order = untracked(this.order);
      return order ? this.drafts.get(order) : [];
    },
  });

  protected readonly priceForm = form(this.prices, (rows) => {
    applyEach(rows, (row) => {
      min(row.price, 0, { message: 'Price cannot be negative.' });
    });
  });

  constructor() {
    // Keep what was typed, so it is still there after looking at another order.
    effect(() => {
      const id = this.orderId();
      const rows = this.prices();
      if (id) untracked(() => this.drafts.set(id, rows));
    });
  }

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
