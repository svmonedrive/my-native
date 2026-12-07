import { Component, inject, input, output, signal } from '@angular/core';
import { FormField, FormRoot, applyEach, form, min, required, validate } from '@angular/forms/signals';
import { ORDER_UNITS } from '../../home-page';
import { ItemsService } from '../../../../services/items';
import { OrderCartService } from '../../../../services/order-cart';

/**
 * An amount and a unit (kg / pieces) for every picked item. Used by the create-order dialog (step 2 of 3, then
 * contact details) and the add-item dialog (step 2 of 2, saves into the order), each with its own cart.
 */
@Component({
  selector: 'app-order-place',
  imports: [FormField, FormRoot],
  templateUrl: './order-place.component.html',
  styleUrl: './order-place.component.scss',
})
export class OrderPlaceComponent {
  /** Text of the submit button. */
  readonly submitText = input('Next: contact details');
  /**
   * Run on submit once every amount is valid, before `next`; the button shows "Saving…" meanwhile. A throw
   * keeps the step open and shows the error above the button.
   */
  readonly save = input<() => Promise<void>>();
  /** Every amount is valid (and `save`, if given, is done): on to the next step. */
  readonly next = output<void>();
  /** "‹ Back to items", or the last item was removed: back to the item chips. */
  readonly back = output<void>();

  protected readonly itemsService = inject(ItemsService);
  protected readonly cart = inject(OrderCartService);
  protected readonly units = ORDER_UNITS;
  protected readonly saveError = signal<string | null>(null);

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
        action: async () => {
          this.saveError.set(null);
          try {
            await this.save()?.();
          } catch (e) {
            this.saveError.set(`Could not save: ${e instanceof Error ? e.message : String(e)}`);
            return;
          }
          this.next.emit();
        },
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
