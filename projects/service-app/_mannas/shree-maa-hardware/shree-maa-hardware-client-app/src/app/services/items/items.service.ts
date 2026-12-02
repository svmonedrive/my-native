import { Injectable, signal } from '@angular/core';
import { CatalogItem } from '../../models/item';

/**
 * Public raw file, so no GitHub token is needed. GitHub caches it for about 5 minutes,
 * so a change saved in the admin app can take that long to show here.
 */
const ITEM_DETAILS_URL =
  'https://raw.githubusercontent.com/svmonedrive/mannas-one-app-data/main/shree-maa-hardware/item-details.json';

@Injectable({ providedIn: 'root' })
export class ItemsService {
  /** Items in file order. */
  readonly items = signal<CatalogItem[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  async load() {
    this.loading.set(true);
    this.error.set(null);
    try {
      const res = await fetch(ITEM_DETAILS_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw: unknown = await res.json();
      this.items.set(
        raw && typeof raw === 'object' && !Array.isArray(raw) ? Object.values(raw as Record<string, CatalogItem>) : [],
      );
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.loading.set(false);
    }
  }
}
