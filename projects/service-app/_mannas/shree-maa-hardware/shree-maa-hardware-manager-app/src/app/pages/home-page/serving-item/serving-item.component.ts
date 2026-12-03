import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, input, linkedSignal, signal, untracked } from '@angular/core';
import { FormField, form, min } from '@angular/forms/signals';
import { Order, OrdersService } from '../../../services/orders';
import { isPaidEntered, OrderDraft, PriceDraftsService } from '../../../services/price-drafts';
import { DATE_FORMATS } from '../../../date-formats';
import { TableFontService } from '../../../services/table-font';

/**
 * The order the manager is working on: customer, item table (Item, Est. Weight, Act. Weight, Price, Cal. Price)
 * and "Mark as done". Est. Weight = what the customer ordered. Act. Weight: empty for now.
 * Price (per kg / per piece): where it comes from is not decided yet, so "—" for now (`unitPrices`).
 * Cal. Price = Price x Est. Weight (Act. Weight once it is filled in).
 * Footer rows: Total (est. weight per unit, sum of Cal. Price); Paid (money received, typed in, kept in
 * memory per order by PriceDraftsService, not saved). "Mark as done" stays disabled until Paid is typed.
 */
@Component({
  selector: 'app-serving-item',
  imports: [DatePipe, DecimalPipe, FormField],
  templateUrl: './serving-item.component.html',
  styleUrl: './serving-item.component.scss',
})
export class ServingItemComponent {
  protected readonly formats = DATE_FORMATS;
  private readonly ordersService = inject(OrdersService);
  private readonly drafts = inject(PriceDraftsService);
  /** Text size of the table rows (A− / A+ in the order dialog), kept on the device. */
  protected readonly tableFont = inject(TableFontService);

  /** `null` = nothing picked yet. */
  readonly order = input<Order | null>(null);
  /** false when the caller already shows the name and status (timeline card, dialog). */
  readonly showHeader = input(true);
  /** false when the caller shows "Mark as done" itself (the dialog puts it in its footer). */
  readonly showActions = input(true);

  /** The live order object changes on every snapshot; this only changes when another order is shown. */
  private readonly orderId = computed(() => this.order()?.id ?? null);

  protected readonly saving = signal(false);
  /** Cleared whenever another order is shown. */
  protected readonly saveError = linkedSignal<string | null, string | null>({
    source: this.orderId,
    computation: () => null,
  });

  /** Paid; loaded from the drafts whenever another order is shown. */
  protected readonly draft = linkedSignal<string | null, OrderDraft>({
    source: this.orderId,
    computation: () => {
      const order = untracked(this.order);
      return order ? this.drafts.get(order) : { paid: null };
    },
  });

  /**
   * Price per kg / per piece, one per item (same order as `Order.items`); null = not known.
   * The source is not decided yet, so all null for now: load them here when it is.
   */
  protected readonly unitPrices = computed<(number | null)[]>(() => (this.order()?.items ?? []).map(() => null));

  /** Cal. Price per row: price x est. weight; null while the row has no price. */
  protected readonly calcPrices = computed(() => {
    const items = this.order()?.items ?? [];
    const prices = this.unitPrices();
    return items.map((item, i) => {
      const p = prices[i];
      return p !== null && Number.isFinite(p) ? p * item.qty : null;
    });
  });

  /**
   * Table footer. price: sum of the Cal. Prices that are there (null = no prices yet).
   * weight: kg and pieces added up apart, e.g. "43 kg · 15 pcs" (empty string = no items).
   */
  protected readonly totals = computed(() => {
    const items = this.order()?.items ?? [];
    const calc = this.calcPrices();
    let price: number | null = null;
    const byUnit = new Map<string, number>();
    items.forEach((item, i) => {
      const c = calc[i];
      if (c !== null) price = (price ?? 0) + c;
      byUnit.set(item.unit, (byUnit.get(item.unit) ?? 0) + item.qty);
    });
    const weight = [...byUnit].map(([unit, qty]) => `${+qty.toFixed(3)} ${unit}`).join(' · ');
    return { price: price as number | null, weight };
  });

  /** "Mark as done" is enabled only once a Paid amount (0 or more) is typed. */
  protected readonly paidEntered = computed(() => isPaidEntered(this.draft()));

  protected readonly draftForm = form(this.draft, (d) => {
    min(d.paid, 0, { message: 'Paid cannot be negative.' });
  });

  constructor() {
    // Keep what was typed, so it is still there after looking at another order.
    effect(() => {
      const id = this.orderId();
      const draft = this.draft();
      if (id) untracked(() => this.drafts.set(id, draft));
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
