import { Component, inject } from '@angular/core';
import { FormField, FormRoot, applyEach, form, min, required, validate } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { OrderUnit } from '../../models/order';
import { CartService } from '../../services/cart';
import { ItemsService } from '../../services/items';

/** Step 2 of 3: an amount and a unit (kg / pieces) for every picked item. */
@Component({
  selector: 'app-order-place-page',
  imports: [FormField, FormRoot, RouterLink],
  templateUrl: './order-place-page.component.html',
  styleUrl: './order-place-page.component.scss',
})
export class OrderPlacePageComponent {
  private readonly router = inject(Router);
  protected readonly itemsService = inject(ItemsService);
  protected readonly cart = inject(CartService);

  protected readonly units: { value: OrderUnit; label: string }[] = [
    { value: 'kg', label: 'Kg' },
    { value: 'pcs', label: 'Pcs' },
  ];

  /** Bound straight to the cart, so amounts are kept when the customer goes back and forth. */
  protected readonly f = form(
    this.cart.lines,
    (lines) => {
      applyEach(lines, (line) => {
        // No message shown for this one: the empty box gets a red "Enter the amount" placeholder instead.
        required(line.qty);
        min(line.qty, 0.01, { message: 'Amount must be more than 0.' });
        validate(line.qty, ({ value, valueOf }) => {
          const qty = value();
          return valueOf(line.unit) === 'pcs' && qty != null && !Number.isInteger(qty)
            ? { kind: 'wholePieces', message: 'Pieces must be a whole number.' }
            : null;
        });
      });
    },
    {
      submission: {
        action: async () => {
          await this.router.navigate(['/contact-details-page']);
        },
      },
    },
  );

  constructor() {
    // Nothing picked (e.g. the page was reloaded): go back to the item list.
    if (!this.cart.count()) this.router.navigate(['/select-item-page'], { replaceUrl: true });
  }

  /** Takes the item out of the order; with nothing left, back to the item list. */
  protected remove(id: string) {
    this.cart.toggle(id);
    if (!this.cart.count()) this.router.navigate(['/select-item-page']);
  }

  protected nameOf(id: string): string {
    const item = this.cart.itemOf(id);
    return item ? this.itemsService.nameOf(item) : id;
  }
}
