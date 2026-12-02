import { Injectable, computed, inject, signal } from '@angular/core';
import { CatalogItem } from '../../models/item';
import { OrderUnit } from '../../models/order';
import { ItemsService } from '../items';

/** One picked item with what the customer types on the order-place page. */
export interface CartLine {
  id: string;
  /** null until the customer types an amount. */
  qty: number | null;
  unit: OrderUnit;
}

/** The customer's picked items, shared by the 3 step pages. In memory only (lost on reload). */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly items = inject(ItemsService);

  /** Picked items in the order they were picked. Writable so the order-place page can bind a form to it. */
  readonly lines = signal<CartLine[]>([]);

  readonly count = computed(() => this.lines().length);
  private readonly catalog = computed(() => new Map(this.items.items().map((i) => [i.id, i])));

  has(id: string): boolean {
    return this.lines().some((l) => l.id === id);
  }

  /** Catalog entry of a picked item (for its name). */
  itemOf(id: string): CatalogItem | undefined {
    return this.catalog().get(id);
  }

  toggle(id: string) {
    this.lines.update((lines) =>
      lines.some((l) => l.id === id) ? lines.filter((l) => l.id !== id) : [...lines, { id, qty: null, unit: 'kg' }],
    );
  }

  clear() {
    this.lines.set([]);
  }
}
