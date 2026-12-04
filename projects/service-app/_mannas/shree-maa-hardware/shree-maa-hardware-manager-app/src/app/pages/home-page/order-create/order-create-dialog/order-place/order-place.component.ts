import { Component, inject, output } from '@angular/core';
import { FormField, FormRoot, applyEach, form, min, required, validate } from '@angular/forms/signals';
import { ORDER_UNITS } from '../../../home-page';
import { ItemsService } from '../../../../../services/items';
import { OrderCartService } from '../../../../../services/order-cart';

/** Step 2 of 3: an amount and a unit (kg / pieces) for every picked item. */
@Component({
  selector: 'app-order-place',
  imports: [FormField, FormRoot],
  templateUrl: './order-place.component.html',
  styleUrl: './order-place.component.scss',
})
export class OrderPlaceComponent {
  /** Every amount is valid: on to the contact details. */
  readonly next = output<void>();
  /** "‹ Back to items", or the last item was removed: back to the item chips. */
  readonly back = output<void>();

  protected readonly itemsService = inject(ItemsService);
  protected readonly cart = inject(OrderCartService);
  protected readonly units = ORDER_UNITS;

  /** Bound straight to the cart, so amounts are kept when the manager goes back and forth. */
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
        action: async () => this.next.emit(),
      },
    },
  );

  /** Takes the item out of the order; with nothing left, back to the item chips. */
  protected remove(id: string) {
    this.cart.toggle(id);
    if (!this.cart.count()) this.back.emit();
  }

  protected nameOf(id: string): string {
    const item = this.cart.itemOf(id);
    return item ? this.itemsService.nameOf(item) : id;
  }
}
