import { Component, inject, output } from '@angular/core';
import { ItemsService } from '../../../../../services/items';
import { OrderCartService } from '../../../../../services/order-cart';

/** Step 1 of 3: pick the items (chips). The bottom button appears once something is picked. */
@Component({
  selector: 'app-select-item',
  templateUrl: './select-item.component.html',
  styleUrl: './select-item.component.scss',
})
export class SelectItemComponent {
  /** The bottom button: on to the amounts. */
  readonly next = output<void>();

  protected readonly itemsService = inject(ItemsService);
  protected readonly cart = inject(OrderCartService);

  constructor() {
    this.itemsService.load();
  }
}
