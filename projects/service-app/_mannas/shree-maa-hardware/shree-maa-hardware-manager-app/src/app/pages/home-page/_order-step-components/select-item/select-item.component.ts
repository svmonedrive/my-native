import { Component, inject, input, output } from '@angular/core';
import { ItemsService } from '../../../../services/items';
import { OrderCartService } from '../../../../services/order-cart';

/**
 * Pick the items (chips). A floating cart button (bottom-right, with the picked count) appears once something is picked. Used by the create-order dialog
 * (step 1 of 3) and the add-item dialog (step 1 of 2), each with its own `OrderCartService`.
 */
@Component({
  selector: 'app-select-item',
  templateUrl: './select-item.component.html',
  styleUrl: './select-item.component.scss',
})
export class SelectItemComponent {
  /**
   * Items already in the order (add-item dialog): shown picked in a deeper colour and cannot be unpicked.
   * They are not in the cart, so only new picks are counted and asked an amount for.
   */
  readonly inOrder = input<ReadonlySet<string>>(new Set());
  /** The floating button's text (read out after "{n} items selected, "). */
  readonly nextText = input('Place order');
  /** The floating button: on to the amounts. */
  readonly next = output<void>();

  protected readonly itemsService = inject(ItemsService);
  protected readonly cart = inject(OrderCartService);

  constructor() {
    this.itemsService.load();
  }
}
