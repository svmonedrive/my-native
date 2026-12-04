import { Component, inject, output, signal } from '@angular/core';
import { FormField, FormRoot, form, pattern, required } from '@angular/forms/signals';
import { OrderCartService } from '../../../../../services/order-cart';
import { OrdersService } from '../../../../../services/orders';

/** Step 3 of 3: the customer's name + mobile, then the order is saved (status new, shows in the timeline). */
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

  protected readonly model = signal({ name: '', phone: '' });
  protected readonly f = form(
    this.model,
    (p) => {
      // No message for these two: the empty field gets a red placeholder instead.
      required(p.name);
      required(p.phone);
      pattern(p.phone, /^[6-9]\d{9}$/, { message: 'Enter a 10-digit mobile number.' });
    },
    {
      submission: {
        action: async () => {
          this.error.set(null);
          const m = this.model();
          // The order-place step only lets the manager through once every amount is valid.
          const items = this.cart.lines().map((l) => ({
            id: l.id,
            name: this.cart.itemOf(l.id)?.name_en ?? l.id,
            qty: l.qty ?? 0,
            unit: l.unit,
          }));
          try {
            this.sentId.set(await this.orders.create({ name: m.name.trim(), phone: m.phone.trim() }, items));
            this.cart.clear();
          } catch (e) {
            this.error.set(`Failed: ${(e as Error).message}`);
          }
        },
      },
    },
  );
}
