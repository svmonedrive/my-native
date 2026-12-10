import { DecimalPipe } from '@angular/common';
import { ChangeDetectorRef, Component, computed, effect, inject, input, linkedSignal, signal, untracked, viewChild } from '@angular/core';
import { FormField, form, min, validate } from '@angular/forms/signals';
import { Callout, CalloutValues, Order, OrderDraft, OrderItem, UnitTotal } from '../../../home-page';
import { ItemsService } from '../../../../../services/items';
import { isOpenOrder, OrdersService } from '../../../../../services/orders';
import { PriceDraftsService } from '../../../../../services/price-drafts';
import { TableFontService } from '../../../../../services/table-font';
import { buildBill } from './order-bill';
import { WeightCaptureCalloutComponent } from './weight-capture-callout';

/**
 * The order's item table: Item, Act. Weight, Price, Cal. Price.
 * Est. Weight = what the customer ordered, shown in red after the item name. Act. Weight = what the manager weighed.
 * Price (per kg / per piece): the item's wholesale or retail price from items/0_item-index.json, as the order's
 * switch (order details) says, unless another price chip (±1–5%) was picked in the callout (`unitPrices`); tapping
 * the switch puts the list price of the new type back on every row.
 * Cells not filled yet show grey zeros: 00.000 for Act. Weight, 00.00 for Price and Cal. Price.
 * Cal. Price = Price x Act. Weight; a row not weighed yet (or its weight removed again) counts nothing: 00.00.
 * Tapping an item row calls it out (`app-weight-capture-callout`): its weight box starts with the row's Act. Weight,
 * or the ordered count for pieces, its price chips (the list price ±1–5%) with the row's Price picked; Done puts both
 * values in the table,
 * ✕ / Escape leave the table as it was.
 * Footer rows: Labour (₹14 per 100 kg of the kg items weighed so far); Total (weights per unit, Labour + sum of Cal. Price);
 * Paid (money received); Balance (what is still to pay, or to give back). An unpaid balance is let go by default;
 * "Keep record" saves it on the order in Firestore (`remainingBalance`, button goes green); tapping it again
 * removes the record. Act. weights, picked prices and Paid are
 * kept per order on the device by PriceDraftsService until the order is marked done or cancelled (the dialog's
 * "Mark as done" waits for Paid). The figures come from `buildBill`; Mark as done saves them on the order as `bill`,
 * and a completed order with a bill shows it. A done or cancelled order is read-only (no callout, Paid as text;
 * Keep record still works).
 */
@Component({
  selector: 'app-order-table',
  imports: [DecimalPipe, FormField, WeightCaptureCalloutComponent],
  templateUrl: './order-table.component.html',
  styleUrl: './order-table.component.scss',
})
export class OrderTableComponent {
  private readonly drafts = inject(PriceDraftsService);
  private readonly ordersService = inject(OrdersService);
  /** Item list with the wholesale / retail prices; "Try again" when it did not load. */
  protected readonly itemsService = inject(ItemsService);
  private readonly cdr = inject(ChangeDetectorRef);
  /** Text size of the table rows (A− / A+ in the order dialog), kept on the device. */
  protected readonly tableFont = inject(TableFontService);

  readonly order = input.required<Order>();

  /** The live order object changes on every snapshot; this only changes when another order is shown. */
  private readonly orderId = computed(() => this.order().id);

  /** The called-out item row (`null` = none). Cleared whenever another order is shown. */
  protected readonly callout = linkedSignal<string, Callout | null>({
    source: this.orderId,
    computation: () => null,
  });

  /** The open callout card: focused during the tap that opens it. */
  private readonly weightCallout = viewChild(WeightCaptureCalloutComponent);

  /** The shown order and its Wholesale / Retail switch; changes only when one of the two does (not for another order's switch). */
  private readonly orderAndType = computed(
    () => {
      const id = this.orderId();
      return { id, type: this.drafts.priceType(id) };
    },
    { equal: (a, b) => a.id === b.id && a.type === b.type },
  );

  /**
   * Actual weights, picked prices and Paid; loaded from the drafts whenever another order is shown. Tapping the
   * Wholesale / Retail switch drops every picked price, so each row shows the 0_item-index.json price of the new type
   * (weights and Paid stay).
   */
  protected readonly draft = linkedSignal<{ id: string; type: string }, OrderDraft>({
    source: this.orderAndType,
    computation: (src, prev) =>
      prev && prev.source.id === src.id
        ? { ...prev.value, prices: prev.value.prices.map(() => null) }
        : this.drafts.get(untracked(this.order)),
  });

  /** Today's wholesale or retail price per item (as the order's switch says); null = not loaded or not set. */
  protected readonly listPrices = computed(() => {
    const type = this.drafts.priceType(this.orderId());
    return this.order().items.map((item) => this.itemsService.priceOf(item.id, type));
  });

  /** The bill saved by Mark as done: a completed order shows it, read-only. null while the order is served. */
  protected readonly saved = computed(() => this.order().bill ?? null);

  /**
   * Only a new order is served: a done or cancelled one is read-only (its saved bill, or nothing entered), since
   * nothing entered for it would be kept.
   */
  protected readonly readonly = computed(() => !isOpenOrder(this.order()));

  /** The table's figures: the saved bill, else worked out live from what is entered (`buildBill`). */
  protected readonly bill = computed(
    () => this.saved() ?? buildBill(this.order(), this.draft(), this.listPrices(), this.drafts.priceType(this.orderId())),
  );

  /** Item name per row, shortened to fit the column: "(Local)" shows as "(L)", "(Shyam)" as "(S)". */
  protected readonly shortNames = computed(() =>
    this.bill().rows.map((r) => r.name.replaceAll('(Local)', '(L)').replaceAll('(Shyam)', '(S)')),
  );

  /** Price per kg / per piece per row: the picked price chip, else the list price; null = none. */
  protected readonly unitPrices = computed(() => this.bill().rows.map((r) => r.price));

  /** Act. Weight per row (set by the callout's Done), null = not weighed. */
  protected readonly actWeights = computed(() => this.bill().rows.map((r) => r.actWeight));

  /**
   * Cal. Price per row: Price x Act. Weight. null (00.00, adds nothing to the Total) while the row is not weighed,
   * after its weight is removed again, or while it has no price.
   */
  protected readonly calcPrices = computed(() => this.bill().rows.map((r) => r.calPrice));

  /** Labour rate shown in the footer row's label. */
  protected readonly labourRate = computed(() => this.bill().labourRatePer100Kg);

  /** Labour cost: the kg rows' Act. Weights x ₹14 / 100 kg (rows not weighed count nothing). */
  protected readonly labourCost = computed(() => this.bill().labourCost);

  /**
   * Table footer. price: Labour cost plus the Cal. Prices that are there.
   * actWeight: kg and pieces added up apart, e.g. "43 kg · 15 pcs" ([] = none).
   */
  protected readonly totals = computed(() => {
    const bill = this.bill();
    const actEntries: [string, number][] = [];
    for (const r of bill.rows) if (r.actWeight !== null) actEntries.push([r.unit, r.actWeight]);
    return { price: bill.total, actWeight: sumByUnit(actEntries) };
  });

  /**
   * Total minus Paid, in whole rupees (the Total rounded to the rupee first). Positive = still to pay, negative =
   * paid too much (to give back), 0 = settled. null while the Total is still 0: no Balance to show.
   */
  protected readonly balance = computed(() => this.bill().balance);

  /** The order has a record and it is the current balance: "Keep record" shows green (pressed). */
  protected readonly recorded = computed(() => {
    const b = this.balance();
    return b !== null && b > 0 && this.order().remainingBalance === b;
  });

  /** "Keep record" being saved or removed. */
  protected readonly keepingRecord = signal(false);
  /** "Keep record" failed (e.g. the Firestore rule does not allow it yet). Cleared whenever another order is shown. */
  protected readonly recordError = linkedSignal<string, string | null>({
    source: this.orderId,
    computation: () => null,
  });

  protected readonly draftForm = form(this.draft, (d) => {
    min(d.paid, 0, { message: 'Paid cannot be negative.' });
    // Whole rupees only (no paise): a number box then never holds a half-typed "12.", which made the form
    // rewrite the box and throw the cursor to the start.
    validate(d.paid, ({ value }) => {
      const v = value();
      return v === null || Number.isInteger(v) ? undefined : { kind: 'wholeRupees', message: 'Whole rupees only.' };
    });
  });

  constructor() {
    this.itemsService.load();

    // Keep what was entered, so it is still there after looking at another order. Only for a new order: a done or
    // cancelled one is not served, and its draft would never be cleared from the device.
    effect(() => {
      const id = this.orderId();
      const draft = this.draft();
      if (!untracked(this.readonly)) untracked(() => this.drafts.set(id, draft));
    });
  }

  /**
   * "Keep record" on the Balance row. Not recorded (or the record holds another amount): the unpaid balance is
   * saved on the order. Recorded (green), or a record left after the balance was paid: the record is removed.
   */
  protected async toggleRecord() {
    const amount = this.balance();
    const save = !this.recorded() && amount !== null && amount > 0;
    this.keepingRecord.set(true);
    this.recordError.set(null);
    try {
      await this.ordersService.setRemainingBalance(this.orderId(), save ? amount : null);
    } catch (e) {
      this.recordError.set(e instanceof Error ? e.message : String(e));
    } finally {
      this.keepingRecord.set(false);
    }
  }

  /**
   * Paid box: anything but digits (".", "-", "e", a pasted "250.50") is not let in. beforeinput, not keydown:
   * phone keyboards send keydown without the real key.
   */
  protected digitsOnly(event: InputEvent) {
    if (event.data && /\D/.test(event.data)) event.preventDefault();
  }

  protected openCallout(index: number, event: Event) {
    const item = this.order().items[index];
    // A done or cancelled order is read-only.
    if (!item || this.readonly()) return;
    // The boxes start with what the table has; the weight for pieces not done yet, with the ordered count.
    const initial = {
      act: this.actWeights()[index] ?? (isPieces(item) ? item.qty : null),
      price: this.unitPrices()[index],
    };
    this.callout.set({ index, row: event.currentTarget as HTMLElement, initial });

    // Phones only open the keyboard for a focus() made during the tap itself: draw the card now and focus its
    // box here, not later in an effect.
    this.cdr.detectChanges();
    this.weightCallout()?.focusBox();
  }

  /**
   * Done: weight and price go into the table, then the card closes. An emptied weight box removes the row's
   * weight and picked price: the row is back to not weighed (list Price, Cal. Price 00.00, nothing added to the
   * Total). A price equal to the list price is not
   * kept as picked, so the row keeps following the wholesale / retail switch.
   */
  protected saveCallout(value: CalloutValues) {
    const c = this.callout();
    if (!c) return;
    this.draft.update((d) => {
      const actWeights = [...d.actWeights];
      const prices = [...d.prices];
      actWeights[c.index] = value.act;
      prices[c.index] = value.act === null || value.price === this.listPrices()[c.index] ? null : value.price;
      return { ...d, actWeights, prices };
    });
    this.closeCallout();
  }

  /** Close the card (Done, ✕ or Escape) and go back to the row. */
  protected closeCallout() {
    const row = this.callout()?.row;
    this.callout.set(null);
    row?.focus({ preventScroll: true });
  }
}

/** Sold by the piece: counted, not weighed, so the callout's box starts with the ordered count. */
function isPieces(item: OrderItem): boolean {
  return item.unit === 'pcs';
}

/** Quantities added up per unit, kg first ("43 kg", then "15 pcs"); empty array = none. */
function sumByUnit(entries: [string, number][]): UnitTotal[] {
  const byUnit = new Map<string, number>();
  for (const [unit, qty] of entries) byUnit.set(unit, (byUnit.get(unit) ?? 0) + qty);
  return [...byUnit]
    .sort(([a], [b]) => (a === 'kg' ? -1 : b === 'kg' ? 1 : 0))
    .map(([unit, qty]) => ({ unit, text: `${+qty.toFixed(3)} ${unit}` }));
}
