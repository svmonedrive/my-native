import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../services/cart';
import { ItemsService } from '../../services/items';

/** Step 2 of 3 (placeholder until its design is decided): review the picked items, then go to contact details. */
@Component({
  selector: 'app-order-place-page',
  imports: [RouterLink],
  templateUrl: './order-place-page.component.html',
  styleUrl: './order-place-page.component.scss',
})
export class OrderPlacePageComponent {
  protected readonly itemsService = inject(ItemsService);
  protected readonly cart = inject(CartService);

  constructor() {
    // Nothing picked (e.g. the page was reloaded): go back to the item list.
    if (!this.cart.count()) inject(Router).navigate(['/select-item-page'], { replaceUrl: true });
  }
}
