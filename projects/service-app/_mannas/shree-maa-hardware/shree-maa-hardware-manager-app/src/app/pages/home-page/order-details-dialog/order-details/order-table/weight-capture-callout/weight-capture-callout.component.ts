import { Component, computed, DestroyRef, ElementRef, inject, input, linkedSignal, output, viewChild } from '@angular/core';
import { FormField, form, validate } from '@angular/forms/signals';
import { CalloutValues, OrderItem, OVER_TOLERANCE } from '../../../../home-page';

/**
 * Called-out item row, for typing its Act. Weight and Price: the screen goes dark and hazy and a card near the top
 * of the screen (clear of a phone's keyboard) shows the item and its Est. Weight, then the Act. Weight box and,
 * under it, the Price box (per kg / per piece). Enter in the weight box moves to the price box.
 * The green Done (or Enter in the price box) emits `done` with both values (null = empty box); the ✕ on the card's
 * corner or Escape emits `closed` (tapping the haze does nothing). The parent removes the card on either.
 * The parent calls `focusBox()` during the tap that opens it, so phones bring up the number pad.
 * The boxes are text boxes (inputmode="decimal"), not type="number": the form holds exactly what was typed, so it
 * never rewrites the box mid-edit (a number box reads "12." back as 12, and the rewrite threw the cursor to the
 * start). Only digits and one "." can be typed; the text becomes a number on Done.
 */
@Component({
  selector: 'app-weight-capture-callout',
  host: { '(keydown.escape)': 'onEscape($event)' },
  imports: [FormField],
  templateUrl: './weight-capture-callout.component.html',
  styleUrl: './weight-capture-callout.component.scss',
})
export class WeightCaptureCalloutComponent {
  readonly item = input.required<OrderItem>();
  /** What the boxes start with (null = empty). */
  readonly initial = input<CalloutValues>({ act: null, price: null });
  /** Done / Enter in the price box: both boxes' values (null = empty box). */
  readonly done = output<CalloutValues>();
  /** ✕ / Escape: nothing changes. */
  readonly closed = output<void>();

  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  private readonly priceBox = viewChild.required<ElementRef<HTMLInputElement>>('priceBox');
  private destroyed = false;

  /** What is in the boxes, as typed. */
  protected readonly value = linkedSignal(() => {
    const { act, price } = this.initial();
    return { act: toText(act), price: toText(price) };
  });
  protected readonly calloutForm = form(this.value, (v) => {
    // Only digits and "." get in, so the one bad text left is a lone ".".
    validate(v.act, ({ value }) => (parseAmount(value()) === undefined ? notANumber : undefined));
    validate(v.price, ({ value }) => (parseAmount(value()) === undefined ? notANumber : undefined));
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
  }

  /**
   * Focus the box, a value already in it left as it is (not selected). Phones (iOS Safari, Android Chrome)
   * only open the keyboard for a focus() made during the tap itself, so the parent calls this right then.
   */
  focusBox() {
    this.box().nativeElement.focus();
  }

  /**
   * Only digits and one "." get into a box: the text it would have after this input is checked, and anything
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

  /** Enter in the weight box: on to the price box. */
  protected focusPrice() {
    this.priceBox().nativeElement.focus();
  }

  /**
   * A tap anywhere on the haze or the card (✕, Done) must not take focus out of the boxes: stop the mousedown
   * from moving focus (the tap's click still runs, so ✕ / Done still work). A tap on either box moves to it.
   */
  protected keepFocus(event: MouseEvent) {
    if (!this.isBox(event.target)) event.preventDefault();
  }

  /** Focus left a box, not for the other box (Tab out, the phone's own UI): put it back while the card is open. */
  protected refocus(event: FocusEvent) {
    const left = event.target as HTMLInputElement;
    setTimeout(() => {
      if (!this.destroyed && !this.isBox(document.activeElement)) left.focus();
    });
  }

  protected submit() {
    if (this.calloutForm().invalid()) return;
    const { act, price } = this.value();
    this.done.emit({ act: parseAmount(act) ?? null, price: parseAmount(price) ?? null });
  }

  private isBox(el: EventTarget | null): boolean {
    return el === this.box().nativeElement || el === this.priceBox().nativeElement;
  }

  /** Stopped here so Escape does not also close the order dialog. */
  protected onEscape(event: Event) {
    event.stopPropagation();
    this.closed.emit();
  }
}

const notANumber = { kind: 'number', message: 'Enter a number.' };

/** A value for a box: "" for none. */
function toText(n: number | null): string {
  return n === null ? '' : String(n);
}

/** A box's text as a number: null = empty, undefined = not a number (a lone "."). */
function parseAmount(text: string): number | null | undefined {
  if (text.trim() === '') return null;
  const n = Number(text);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}
