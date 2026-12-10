import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../services/cart';
import { ItemLayoutService } from '../../services/item-layout';
import { ItemsService } from '../../services/items';

/** Step 1 of 3: the customer picks items (chips). The bottom button appears once something is picked. */
@Component({
  selector: 'app-select-item-page',
  imports: [RouterLink],
  templateUrl: './select-item-page.component.html',
  styleUrl: './select-item-page.component.scss',
})
export class SelectItemPageComponent {
  protected readonly itemsService = inject(ItemsService);
  protected readonly cart = inject(CartService);
  /** Groups as 2 sideways rows or as a wrapping list (header toggle). */
  protected readonly layout = inject(ItemLayoutService);

  constructor() {
    this.itemsService.load();
  }
}
