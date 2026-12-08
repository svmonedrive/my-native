import { Injectable, computed, inject, signal } from '@angular/core';
import { CartLine, CatalogItem, OrderItem } from '../../pages/home-page/home-page';
import { ItemsService } from '../items';

/**
 * The items picked in the create-order or add-item dialog, shared by its steps (amounts survive going back and
 * forth). Not root: each dialog provides it, so every opened dialog starts empty and closing it forgets the picks.
 */
@Injectable()
export class OrderCartService {
  private readonly items = inject(ItemsService);

  /** Picked items in the order they were picked. Writable so the order-place step can bind a form to it. */
  readonly lines = signal<CartLine[]>([]);

  readonly count = computed(() => this.lines().length);

  /**
   * The create-order dialog's Date box (yyyy-mm-dd, '' = now). Kept here, not in the contact step, so it stays for
   * "Create another order" (several old orders of one day in a row) and goes when the dialog closes. `clear` keeps it.
   */
  readonly date = signal('');

  has(id: string): boolean {
    return this.lines().some((l) => l.id === id);
  }

  /** Catalog entry of a picked item (for its name). */
  itemOf(id: string): CatalogItem | undefined {
    return this.items.byId().get(id);
  }

  toggle(id: string) {
    this.lines.update((lines) =>
      lines.some((l) => l.id === id) ? lines.filter((l) => l.id !== id) : [...lines, { id, qty: null, unit: 'kg' }],
    );
  }

  /** The picks as order items; call once the order-place step let them through (every amount valid). */
  toOrderItems(): OrderItem[] {
    return this.lines().map((l) => ({
      id: l.id,
      name: this.itemOf(l.id)?.name_en ?? l.id,
      qty: l.qty ?? 0,
      unit: l.unit,
    }));
  }

  clear() {
    this.lines.set([]);
  }
}
