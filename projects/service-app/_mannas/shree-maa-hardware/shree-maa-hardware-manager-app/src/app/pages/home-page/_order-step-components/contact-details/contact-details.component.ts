import { DatePipe } from '@angular/common';
import { Component, effect, inject, output, signal } from '@angular/core';
import { FormField, FormRoot, form, pattern, required, validate } from '@angular/forms/signals';
import { OrderCartService } from '../../../../services/order-cart';
import { OrdersService } from '../../../../services/orders';
import { DATE_FORMATS, MOBILE_PATTERN, UNKNOWN_CUSTOMER } from '../../home-page';

/**
 * Create-order dialog only, step 3 of 3: the customer's name + mobile, then the order is saved (status new, shows in
 * the timeline). Ticking Anonymous types "Unknown" into both boxes (a box already filled keeps its text) and makes
 * them optional: the manager can still type a real name or number, and a box emptied again is saved as "Unknown".
 * Unticking empties the boxes that still say "Unknown". A real mobile number must still be 10 digits.
 * Date (optional): an order of a past day; it is saved with that date (and the time of the save), so the timeline
 * shows it on that day. Empty or today: saved with the server's time, as before. A future date is refused. The date
 * stays for "Create another order" (kept in the dialog's OrderCartService) and goes when the dialog closes; the
 * "Order created" card says which day a backdated order was saved under.
 */
@Component({
  selector: 'app-contact-details',
  imports: [DatePipe, FormField, FormRoot],
  templateUrl: './contact-details.component.html',
  styleUrl: './contact-details.component.scss',
})
export class ContactDetailsComponent {
  /** "‹ Back to your items": back to the amounts. */
  readonly back = output<void>();
  /** "Create another order" after a save: back to the item chips (the cart is already empty). */
  readonly another = output<void>();
  /** "Close" after a save. */
  readonly finished = output<void>();

  private readonly orders = inject(OrdersService);
  private readonly cart = inject(OrderCartService);

  /** Set once the order is saved; the step then shows the confirmation. */
  protected readonly sentId = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  /** The day a backdated order was saved under (the "Order created" card says it); null = saved as now. */
  protected readonly savedFor = signal<Date | null>(null);
  protected readonly formats = DATE_FORMATS;

  protected readonly unknown = UNKNOWN_CUSTOMER;
  /** The Date box's limit: today (no future orders). */
  protected readonly today = todayIso();
  protected readonly model = signal({ anonymous: false, name: '', phone: '', date: this.cart.date() });
  protected readonly f = form(
    this.model,
    (p) => {
      // No message for these two: the empty field gets a red placeholder instead. Not needed when Anonymous.
      required(p.name, { when: ({ valueOf }) => !valueOf(p.anonymous) });
      required(p.phone, { when: ({ valueOf }) => !valueOf(p.anonymous) });
      pattern(p.phone, MOBILE_PATTERN, {
        message: 'Enter a 10-digit mobile number.',
        when: ({ value, valueOf }) => !(valueOf(p.anonymous) && value().trim() === UNKNOWN_CUSTOMER),
      });
      validate(p.date, ({ value }) =>
        value() > todayIso() ? { kind: 'future', message: 'The date cannot be after today.' } : null,
      );
    },
    {
      submission: {
        action: async () => {
          this.error.set(null);
          const m = this.model();
          // The order-place step only lets the manager through once every amount is valid.
          const items = this.cart.toOrderItems();
          try {
            const customer = { name: m.name.trim() || UNKNOWN_CUSTOMER, phone: m.phone.trim() || UNKNOWN_CUSTOMER };
            const date = pastDate(m.date);
            this.sentId.set(await this.orders.create(customer, items, date));
            this.savedFor.set(date);
            this.cart.clear();
          } catch (e) {
            this.error.set(`Failed: ${(e as Error).message}`);
          }
        },
      },
    },
  );

  constructor() {
    // The Date box into the dialog's cart, so "Create another order" (or ‹ Back and on again) starts with it.
    effect(() => this.cart.date.set(this.model().date));
  }

  /** The Anonymous checkbox: fills the empty boxes with "Unknown", or takes it out again. */
  protected setAnonymous(on: boolean) {
    const fill = (v: string) => v.trim() || UNKNOWN_CUSTOMER;
    const unfill = (v: string) => (v.trim() === UNKNOWN_CUSTOMER ? '' : v);
    this.model.update((m) =>
      on
        ? { ...m, anonymous: true, name: fill(m.name), phone: fill(m.phone) }
        : { ...m, anonymous: false, name: unfill(m.name), phone: unfill(m.phone) },
    );
  }
}

/** Today on this device as the date box writes it: yyyy-mm-dd. */
function todayIso(): string {
  return isoDate(new Date());
}

function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** The Date box's day at the current time of day; null when empty or today (the server's time is used then). */
function pastDate(iso: string): Date | null {
  if (!iso || iso >= todayIso()) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const now = new Date();
  return new Date(y, m - 1, d, now.getHours(), now.getMinutes(), now.getSeconds());
}
