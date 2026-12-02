import { Injectable, computed, inject, signal } from '@angular/core';
import { ItemsService } from '../items';

/** The customer's picked items, shared by the 3 step pages. In memory only (lost on reload). */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly items = inject(ItemsService);

  private readonly ids = signal<ReadonlySet<string>>(new Set());

  readonly count = computed(() => this.ids().size);
  /** Picked items in catalog order. */
  readonly selectedItems = computed(() => this.items.items().filter((i) => this.ids().has(i.id)));

  has(id: string): boolean {
    return this.ids().has(id);
  }

  toggle(id: string) {
    this.ids.update((s) => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  clear() {
    this.ids.set(new Set());
  }
}
