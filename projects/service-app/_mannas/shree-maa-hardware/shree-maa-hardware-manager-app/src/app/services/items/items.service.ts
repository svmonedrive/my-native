import { Injectable, inject, signal } from '@angular/core';
import { I18nService } from 'a-common-lib';
import { CatalogItem, ITEM_INDEX_URL } from '../../pages/home-page/home-page';

/** The shop's item list (items/item-index.json), for the create-order dialog's item chips. */
@Injectable({ providedIn: 'root' })
export class ItemsService {
  private readonly i18n = inject(I18nService);

  /** Items in file order. */
  readonly items = signal<CatalogItem[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  private loaded = false;

  /** Loads once per app start; `force` reloads (e.g. "Try again"). */
  async load(force = false) {
    if ((this.loaded && !force) || this.loading()) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      const res = await fetch(ITEM_INDEX_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw: unknown = await res.json();
      this.items.set(Array.isArray(raw) ? (raw as CatalogItem[]) : []);
      this.loaded = true;
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.loading.set(false);
    }
  }

  /** Bengali name when the app is in Bengali, English otherwise. */
  nameOf(item: CatalogItem): string {
    return (this.i18n.lang() === 'bn' && item.name_bn) || item.name_en;
  }
}
