import { DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FormField, form, min } from '@angular/forms/signals';
import { OrderItem, OrderStatus } from '../../../models/order';
import { isOpenOrder, Order, ORDER_STATUS_LABEL, OrdersService } from '../../../services/orders';
import { isPaidEntered, OrderDraft, PriceDraftsService } from '../../../services/price-drafts';
import { DATE_FORMATS } from '../../../date-formats';
import { TableFontService } from '../../../services/table-font';

/** The called-out item row. */
interface Callout {
  index: number;
  /** Row that was tapped: focus goes back to it when the card closes. */
  row: HTMLElement;
}

/**
 * The order the manager is working on: customer, item table (Item, Est. Weight, Act. Weight, Price, Cal. Price)
 * and "Mark as done". Est. Weight = what the customer ordered. Act. Weight = what the manager weighed.
 * Price (per kg / per piece): where it comes from is not decided yet, so "—" for now (`unitPrices`).
 * Cal. Price = Price x Act. Weight, or Est. Weight until it is weighed.
 * Tapping an item row calls it out: the screen goes dark and hazy and a card near the top of the screen (clear
 * of a phone's keyboard) shows the item and its Est. Weight, then a box for the Act. Weight (already holding the
 * ordered count for pieces). The green Done (or Enter) puts the box's value in the table; the ✕ on the card's
 * corner or Escape closes it without changing the table (tapping the haze does nothing).
 * Footer rows: Total (weights per unit, sum of Cal. Price); Paid (money received). Act. weights and Paid are
 * kept in memory per order by PriceDraftsService, not saved. "Mark as done" stays disabled until Paid is typed.
 * Right end of the phone number row, no question asked (only the status label changes):
 * - "Cancel order" (new orders): sets status cancelled, then emits `cancelled` (the dialog closes on it);
 * - "Mark as New" (cancelled orders, the customer asked again): sets status new; the order stays open here.
 */
@Component({
  selector: 'app-serving-item',
  host: { '(keydown.escape)': 'closeCallout($event)' },
  imports: [DatePipe, DecimalPipe, FormField],
  templateUrl: './serving-item.component.html',
  styleUrl: './serving-item.component.scss',
})
export class ServingItemComponent {
  protected readonly formats = DATE_FORMATS;
  protected readonly statusLabel = ORDER_STATUS_LABEL;
  private readonly ordersService = inject(OrdersService);
  private readonly drafts = inject(PriceDraftsService);
  private readonly cdr = inject(ChangeDetectorRef);
  /** Text size of the table rows (A− / A+ in the order dialog), kept on the device. */
  protected readonly tableFont = inject(TableFontService);

  /** `null` = nothing picked yet. */
  readonly order = input<Order | null>(null);
  /** false when the caller already shows the name, status and date-time (timeline card, dialog). */
  readonly showHeader = input(true);
  /** false when the caller shows "Mark as done" itself (the dialog puts it in its footer). */
  readonly showActions = input(true);
  /** The order was cancelled (saved). */
  readonly cancelled = output<void>();

  /** The live order object changes on every snapshot; this only changes when another order is shown. */
  private readonly orderId = computed(() => this.order()?.id ?? null);

  /** Still to be served (new): Cancel order and Mark as done show only then. */
  protected readonly isOpen = computed(() => {
    const order = this.order();
    return order ? isOpenOrder(order) : false;
  });

  protected readonly saving = signal(false);
  /** Cancel order / Mark as New being saved. */
  protected readonly changingStatus = signal(false);
  /** Cancel order / Mark as New failed. Cleared whenever another order is shown. */
  protected readonly statusError = linkedSignal<string | null, string | null>({
    source: this.orderId,
    computation: () => null,
  });
  /** Cleared whenever another order is shown. */
  protected readonly saveError = linkedSignal<string | null, string | null>({
    source: this.orderId,
    computation: () => null,
  });

  /** The called-out item row (`null` = none). Cleared whenever another order is shown. */
  protected readonly callout = linkedSignal<string | null, Callout | null>({
    source: this.orderId,
    computation: () => null,
  });

  /** The Act. Weight box in the callout card: focused when the card opens, so the number pad comes up. */
  private readonly actInput = viewChild<ElementRef<HTMLInputElement>>('actInput');

  /** What is in the callout's box. Goes into the table only on Done; ✕ / Escape drop it. */
  protected readonly calloutValue = signal<{ act: number | null }>({ act: null });
  protected readonly calloutForm = form(this.calloutValue, (v) => {
    min(v.act, 0, { message: 'Weight cannot be negative.' });
  });

  /**
   * The box's value against the called-out item's Est. Weight, for the est. weight colour:
   * 'ok' (steady green) = equal, or up to OVER_TOLERANCE (10%) more;
   * 'off' (red, zooming in and out) = empty, less, or more than that.
   */
  protected readonly calloutCheck = computed((): 'ok' | 'off' => {
    const c = this.callout();
    const item = c ? this.order()?.items[c.index] : undefined;
    const a = this.calloutValue().act;
    if (!item || !isAmount(a)) return 'off';
    // Small epsilon: 40 x 1.1 is 44.000000000000004 in floating point, 44 must still pass.
    return a >= item.qty && a <= item.qty * (1 + OVER_TOLERANCE) + 1e-9 ? 'ok' : 'off';
  });

  /** Actual weights and Paid; loaded from the drafts whenever another order is shown. */
  protected readonly draft = linkedSignal<string | null, OrderDraft>({
    source: this.orderId,
    computation: () => {
      const order = untracked(this.order);
      return order ? this.drafts.get(order) : { actWeights: [], paid: null };
    },
  });

  /**
   * Price per kg / per piece, one per item (same order as `Order.items`); null = not known.
   * The source is not decided yet, so all null for now: load them here when it is.
   */
  protected readonly unitPrices = computed<(number | null)[]>(() => (this.order()?.items ?? []).map(() => null));

  /** Act. Weight per item as the table shows it (set by the callout's Done), null = not done yet. */
  protected readonly actWeights = computed(() => {
    const typed = this.draft().actWeights;
    return (this.order()?.items ?? []).map((_, i) => {
      const a = typed[i];
      return isAmount(a) ? a : null;
    });
  });

  /** Weight used for the price: Act. Weight once weighed, else Est. Weight. */
  private readonly weights = computed(() => {
    const act = this.actWeights();
    return (this.order()?.items ?? []).map((item, i) => act[i] ?? item.qty);
  });

  /** Cal. Price per row: price x weight; null while the row has no price. */
  protected readonly calcPrices = computed(() => {
    const prices = this.unitPrices();
    return this.weights().map((w, i) => {
      const p = prices[i];
      return isAmount(p) ? p * w : null;
    });
  });

  /**
   * Table footer. price: sum of the Cal. Prices that are there (null = no prices yet).
   * estWeight / actWeight: kg and pieces added up apart, e.g. "43 kg · 15 pcs" (shown grey; [] = none).
   */
  protected readonly totals = computed(() => {
    const items = this.order()?.items ?? [];
    const act = this.actWeights();
    let price: number | null = null;
    for (const c of this.calcPrices()) if (c !== null) price = (price ?? 0) + c;

    const actEntries: [string, number][] = [];
    items.forEach((item, i) => {
      const a = act[i];
      if (a !== null) actEntries.push([item.unit, a]);
    });
    return {
      price,
      estWeight: sumByUnit(items.map((item) => [item.unit, item.qty])),
      actWeight: sumByUnit(actEntries),
    };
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

  protected openCallout(index: number, event: Event) {
    const item = this.order()?.items[index];
    if (!item) return;
    // The box starts with what the table has; for pieces not done yet, with the ordered count.
    const current = this.actWeights()[index];
    this.calloutValue.set({ act: current ?? (isPieces(item) ? item.qty : null) });
    this.callout.set({ index, row: event.currentTarget as HTMLElement });

    // Straight into the Act. Weight box. Phones (iOS Safari, Android Chrome) only open the keyboard for a
    // focus() made during the tap itself, so draw the card now and focus it here, not later in an effect.
    this.cdr.detectChanges();
    const box = this.actInput()?.nativeElement;
    box?.focus();
    // A value already in the box is selected, so typing replaces it.
    box?.select();
  }

  /**
   * While the card is open, a tap anywhere (haze, card, ✕, Done) must not take focus out of the Act. Weight
   * box: stop the mousedown from moving focus (the tap's click still runs, so ✕ / Done still work).
   */
  protected keepActFocus(event: MouseEvent) {
    if (event.target !== this.actInput()?.nativeElement) event.preventDefault();
  }

  /** Focus left the box anyway (Tab, the phone's own UI): put it back while the card is open. */
  protected refocusAct() {
    setTimeout(() => {
      if (this.callout()) this.actInput()?.nativeElement.focus();
    });
  }

  /** Done / Enter: the box's value goes into the table (an empty box clears it), then the card closes. */
  protected doneCallout() {
    const c = this.callout();
    if (!c || this.calloutForm.act().invalid()) return;
    const a = this.calloutValue().act;
    this.draft.update((d) => {
      const actWeights = [...d.actWeights];
      actWeights[c.index] = isAmount(a) ? a : null;
      return { ...d, actWeights };
    });
    this.cancelCallout();
  }

  /** ✕ / Escape: close the card, the table stays as it was. Back to the row. */
  protected cancelCallout() {
    const row = this.callout()?.row;
    this.callout.set(null);
    row?.focus({ preventScroll: true });
  }

  /** Escape closes the card; stopped here so it does not also close the order dialog. */
  protected closeCallout(event: Event) {
    if (this.callout() === null) return;
    event.stopPropagation();
    this.cancelCallout();
  }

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

/** How much more than ordered still counts as a right weighing: 0.1 = up to 10% more. */
const OVER_TOLERANCE = 0.1;

/** Sold by the piece: counted, not weighed, so the callout's box starts with the ordered count. */
function isPieces(item: OrderItem): boolean {
  return item.unit === 'pcs';
}

function isAmount(n: number | null | undefined): n is number {
  return typeof n === 'number' && Number.isFinite(n);
}

/** One part of a footer weight total, e.g. { unit: 'kg', text: '43 kg' }. */
export interface UnitTotal {
  unit: string;
  text: string;
}

/** Quantities added up per unit, kg first ("43 kg", then "15 pcs"); empty array = none. */
function sumByUnit(entries: [string, number][]): UnitTotal[] {
  const byUnit = new Map<string, number>();
  for (const [unit, qty] of entries) byUnit.set(unit, (byUnit.get(unit) ?? 0) + qty);
  return [...byUnit]
    .sort(([a], [b]) => (a === 'kg' ? -1 : b === 'kg' ? 1 : 0))
    .map(([unit, qty]) => ({ unit, text: `${+qty.toFixed(3)} ${unit}` }));
}
