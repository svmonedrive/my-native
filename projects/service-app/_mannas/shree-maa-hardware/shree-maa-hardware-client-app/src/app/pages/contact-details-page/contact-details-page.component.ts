import { Component, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, pattern, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../services/cart';
import { LocalStoreService } from '../../services/local-store';
import { OrdersService } from '../../services/orders';

/** Step 3 of 3: name + mobile (remembered on the device), then the order is sent. */
@Component({
  selector: 'app-contact-details-page',
  imports: [FormField, FormRoot, RouterLink],
  templateUrl: './contact-details-page.component.html',
  styleUrl: './contact-details-page.component.scss',
})
export class ContactDetailsPageComponent {
  private readonly orders = inject(OrdersService);
  private readonly cart = inject(CartService);
  private readonly localStore = inject(LocalStoreService);

  /** Set once the order is saved; the page then shows the confirmation. */
  protected readonly sentId = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  /** Pre-filled from the last successful order on this device, so a returning customer need not type again. */
  private readonly saved = this.localStore.getContact();
  protected readonly model = signal({ name: this.saved?.name ?? '', phone: this.saved?.mobile ?? '' });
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
          // The order-place page only lets the customer through once every amount is valid.
          const items = this.cart.lines().map((l) => ({
            id: l.id,
            name: this.cart.itemOf(l.id)?.name_en ?? l.id,
            qty: l.qty ?? 0,
            unit: l.unit,
          }));
          const name = m.name.trim();
          const phone = m.phone.trim();
          try {
            this.sentId.set(await this.orders.submit({ name, phone }, items));
            // Remembered only after a successful order, so invalid or half-typed details are never stored.
            this.localStore.setContact({ name, mobile: phone });
            this.cart.clear();
          } catch (e) {
            this.error.set(`Failed: ${(e as Error).message}`);
          }
        },
      },
    },
  );

  constructor() {
    // Nothing picked (e.g. the page was reloaded): go back to the item list.
    if (!this.cart.count()) inject(Router).navigate(['/select-item-page'], { replaceUrl: true });
  }
}
