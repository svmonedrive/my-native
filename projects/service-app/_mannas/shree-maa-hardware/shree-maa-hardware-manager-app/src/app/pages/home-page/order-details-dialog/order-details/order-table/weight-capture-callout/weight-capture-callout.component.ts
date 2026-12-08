import { DecimalPipe } from '@angular/common';
import {
  afterNextRender, Component, computed, DestroyRef, ElementRef, inject, input, linkedSignal, output, viewChild,
} from '@angular/core';
import { FormField, form, validate } from '@angular/forms/signals';
import { CalloutValues, OrderItem, OVER_TOLERANCE } from '../../../../home-page';

/** The price chips: the list price, then 1–5% less on its left and 1–5% more on its right. */
const PRICE_STEPS = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];

/** One price chip: `percent` off the list price (0 = the list price itself), `value` in rupees with paise. */
export interface PriceChip {
  percent: number;
  value: number;
}

/**
 * Called-out item row, for its Act. Weight and Price: the screen goes dark and hazy and a card near the top of the
 * screen (clear of a phone's keyboard) shows the item and its Est. Weight, then the Act. Weight box and, under it,
 * the price chips (per kg / per piece; Clear, left of the weight box, empties it): round chips in one row, the list price (`listPrice`, wholesale or retail)
 * in the middle, 1–5% less on its left, 1–5% more on its right. The row scrolls sideways and opens with the
 * picked chip in its middle. Prices can only be picked, not typed; an item without a list price shows no chips.
 * The green Done (or Enter in the weight box) emits `done` with the weight (null = empty box) and the picked
 * price; the ✕ on the card's corner or Escape emits `closed` (tapping the haze does nothing). The parent removes
 * the card on either. The parent calls `focusBox()` during the tap that opens it, so phones bring up the number pad.
 * The weight box is a text box (inputmode="decimal"), not type="number": the form holds exactly what was typed, so
 * it never rewrites the box mid-edit (a number box reads "12." back as 12, and the rewrite threw the cursor to the
 * start). Only digits and one "." can be typed; the text becomes a number on Done.
 */
@Component({
  selector: 'app-weight-capture-callout',
  host: { '(keydown.escape)': 'onEscape($event)' },
  imports: [DecimalPipe, FormField],
  templateUrl: './weight-capture-callout.component.html',
  styleUrl: './weight-capture-callout.component.scss',
})
export class WeightCaptureCalloutComponent {
  readonly item = input.required<OrderItem>();
  /** Today's wholesale or retail price of the item, the middle chip; null = not loaded or not set (no chips). */
  readonly listPrice = input<number | null>(null);
  /** What the weight box and the price chips start with (null = empty box / the list price). */
  readonly initial = input<CalloutValues>({ act: null, price: null });
  /** Done / Enter in the weight box: the weight (null = empty box) and the picked price. */
  readonly done = output<CalloutValues>();
  /** ✕ / Escape: nothing changes. */
  readonly closed = output<void>();

  private readonly card = viewChild.required<ElementRef<HTMLElement>>('card');
  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  private readonly chipRow = viewChild<ElementRef<HTMLElement>>('chipRow');
  private destroyed = false;

  /** The list price and 1–5% either side, rounded to the paisa; none without a list price. */
  protected readonly chips = computed((): PriceChip[] => {
    const base = this.listPrice();
    if (base == null || !(base > 0)) return [];
    return PRICE_STEPS.map((percent) => ({ percent, value: Math.round(base * (100 + percent)) / 100 }));
  });

  /**
   * The picked chip's price: the starting price when it is one of the chips, else the list price (a price picked
   * against an older list falls back to today's); null without chips.
   */
  protected readonly price = linkedSignal(() => {
    const chips = this.chips();
    const start = this.initial().price;
    return (chips.find((c) => c.value === start) ?? chips.find((c) => c.percent === 0))?.value ?? null;
  });

  /** What is in the weight box, as typed. */
  protected readonly value = linkedSignal(() => ({ act: toText(this.initial().act) }));
  protected readonly calloutForm = form(this.value, (v) => {
    // Only digits and "." get in, so the one bad text left is a lone ".".
    validate(v.act, ({ value }) => (parseAmount(value()) === undefined ? notANumber : undefined));
  });

  /**
   * The box's value against the item's Est. Weight, for the est. weight colour:
   * 'ok' (steady green) = equal, or up to OVER_TOLERANCE (10%) more;
   * 'off' (red, zooming in and out) = empty, less, or more than that.
   */
  protected readonly check = computed((): 'ok' | 'off' => {
    const qty = this.item().qty;
    const a = parseAmount(this.value().act);
    if (a == null) return 'off';
    // Small epsilon: 40 x 1.1 is 44.000000000000004 in floating point, 44 must still pass.
    return a >= qty && a <= qty * (1 + OVER_TOLERANCE) + 1e-9 ? 'ok' : 'off';
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.destroyed = true));
    afterNextRender(() => this.centrePicked());
  }

  /**
   * Focus the box, a value already in it left as it is (not selected). Phones (iOS Safari, Android Chrome)
   * only open the keyboard for a focus() made during the tap itself, so the parent calls this right then.
   */
  focusBox() {
    this.box().nativeElement.focus();
  }

  /**
   * Only digits and one "." get into the box: the text it would have after this input is checked, and anything
   * else ("-", "e", a second ".", a pasted "12,5") is not let in. beforeinput, not keydown: phone keyboards send
   * keydown without the real key.
   */
  protected decimalOnly(event: InputEvent) {
    if (!event.data) return;
    const box = event.target as HTMLInputElement;
    const start = box.selectionStart ?? box.value.length;
    const end = box.selectionEnd ?? start;
    const next = box.value.slice(0, start) + event.data + box.value.slice(end);
    if (!/^\d*\.?\d*$/.test(next)) event.preventDefault();
  }

  /** Clear (left of the weight box): empties the box; focus stays in it, so the number pad stays open. */
  protected clearWeight() {
    this.value.set({ act: '' });
    this.focusBox();
  }

  /**
   * A tap anywhere on the haze or the card (✕, Done, a price chip) must not take focus out of the weight box, or
   * the phone's number pad would close: stop the mousedown from moving focus (the tap's click still runs, so the
   * buttons still work, and swiping the chip row still scrolls it).
   */
  protected keepFocus(event: MouseEvent) {
    if (event.target !== this.box().nativeElement) event.preventDefault();
  }

  /**
   * Focus left the weight box, not for something else on the card (Tab to a chip, ✕ or Done; the phone's own UI):
   * put it back while the card is open.
   */
  protected refocus(event: FocusEvent) {
    const left = event.target as HTMLInputElement;
    setTimeout(() => {
      if (!this.destroyed && !this.card().nativeElement.contains(document.activeElement)) left.focus();
    });
  }

  protected submit() {
    if (this.calloutForm().invalid()) return;
    this.done.emit({ act: parseAmount(this.value().act) ?? null, price: this.price() });
  }

  /** Scroll the chip row so the picked chip (the list price at first) sits in its middle. */
  private centrePicked() {
    const row = this.chipRow()?.nativeElement;
    const chip = row?.querySelector<HTMLElement>('.picked');
    if (!row || !chip) return;
    const r = row.getBoundingClientRect();
    const c = chip.getBoundingClientRect();
    row.scrollLeft += c.left + c.width / 2 - (r.left + r.width / 2);
  }

  /** Stopped here so Escape does not also close the order dialog. */
  protected onEscape(event: Event) {
    event.stopPropagation();
    this.closed.emit();
  }
}

const notANumber = { kind: 'number', message: 'Enter a number.' };

/** A value for the box: "" for none. */
function toText(n: number | null): string {
  return n === null ? '' : String(n);
}

/** The box's text as a number: null = empty, undefined = not a number (a lone "."). */
function parseAmount(text: string): number | null | undefined {
  if (text.trim() === '') return null;
  const n = Number(text);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}
