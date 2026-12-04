import { Injectable, computed, inject, signal } from '@angular/core';
import { CartLine, CatalogItem } from '../../pages/home-page/home-page';
import { ItemsService } from '../items';

/**
 * The items picked in the create-order dialog, shared by its 3 steps (amounts survive going back and forth).
 * Not root: the dialog provides it, so every opened dialog starts empty and closing it forgets the picks.
 */
@Injectable()
export class OrderCartService {
  private readonly items = inject(ItemsService);

  /** Picked items in the order they were picked. Writable so the order-place step can bind a form to it. */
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
