import { Component, inject, output, signal } from '@angular/core';
import { FormField, FormRoot, form, pattern, required } from '@angular/forms/signals';
import { OrderCartService } from '../../../../services/order-cart';
import { OrdersService } from '../../../../services/orders';
import { MOBILE_PATTERN, UNKNOWN_CUSTOMER } from '../../home-page';

/**
 * Create-order dialog only, step 3 of 3: the customer's name + mobile, then the order is saved (status new, shows in
 * the timeline). Ticking Anonymous types "Unknown" into both boxes (a box already filled keeps its text) and makes
 * them optional: the manager can still type a real name or number, and a box emptied again is saved as "Unknown".
 * Unticking empties the boxes that still say "Unknown". A real mobile number must still be 10 digits.
 */
@Component({
  selector: 'app-contact-details',
  imports: [FormField, FormRoot],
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

  protected readonly unknown = UNKNOWN_CUSTOMER;
  protected readonly model = signal({ anonymous: false, name: '', phone: '', date: '' });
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
            this.sentId.set(await this.orders.create(customer, items));
            this.cart.clear();
          } catch (e) {
            this.error.set(`Failed: ${(e as Error).message}`);
          }
        },
      },
    },
  );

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
