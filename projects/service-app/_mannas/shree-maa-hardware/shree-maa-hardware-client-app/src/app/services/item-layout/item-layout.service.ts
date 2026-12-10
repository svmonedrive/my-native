import { Injectable, inject, signal } from '@angular/core';
import { ItemLayout, LocalStoreService } from '../local-store';

/**
 * How the select-item page shows the items of a group: 'rows' (2 rows scrolling sideways, the default) or 'list'
 * (a wrapping list). Switched by the header toggle and kept on the device.
 */
@Injectable({ providedIn: 'root' })
export class ItemLayoutService {
  private readonly store = inject(LocalStoreService);

  readonly layout = signal<ItemLayout>(this.store.getItemLayout() ?? 'rows');

  toggle() {
    const next: ItemLayout = this.layout() === 'rows' ? 'list' : 'rows';
    this.layout.set(next);
    this.store.setItemLayout(next);
  }
}
