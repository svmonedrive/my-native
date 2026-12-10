import { Injectable, computed, inject, signal } from '@angular/core';
import { I18nService } from 'a-common-lib';
import { CatalogItem, ItemGroup, MAX_ROW_COUNT } from '../../models/item';

/**
 * Public raw files, so no GitHub token and no API rate limit. Neither the browser nor the service worker keeps a
 * copy (no-store, no dataGroup), but GitHub's own CDN caches them for about 5 minutes (a query string does not get
 * past it), so a change saved in the admin app can take that long to show here.
 */
const DATA_URL = 'https://raw.githubusercontent.com/svmonedrive/mannas-one-app-data/main/shree-maa-hardware/items';
const ITEM_INDEX_URL = `${DATA_URL}/0_item-index.json`;
const ITEM_GROUP_URL = `${DATA_URL}/0_item-group.json`;

/** A heading with its items, as the select-item page shows them. */
export interface ItemSection {
  /** The group's name; empty for the one section shown when there are no groups. */
  name: string;
  /** 0 = a vertical (wrapping) list; 1 or more = that many rows scrolling sideways. */
  rowCount: number;
  items: CatalogItem[];
}

/** The group's row count when it is a whole number from 0 to MAX_ROW_COUNT; anything else shows the vertical list (0). */
const validRowCount = (n: unknown) => (Number.isInteger(n) && (n as number) >= 0 && (n as number) <= MAX_ROW_COUNT ? (n as number) : 0);

/** Name of the last section: the items that are in no group. */
const OTHER_ITEMS = 'Other items';

/** Reads a JSON list; a missing file (404) is an empty list, any other failure throws. */
async function fetchList<T>(url: string, optional = false): Promise<T[]> {
  const res = await fetch(url, { cache: 'no-store' });
  if (optional && res.status === 404) return [];
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const raw: unknown = await res.json();
  return Array.isArray(raw) ? (raw as T[]) : [];
}

@Injectable({ providedIn: 'root' })
export class ItemsService {
  private readonly i18n = inject(I18nService);

  /** Items in file order. */
  readonly items = signal<CatalogItem[]>([]);
  /** Item groups in file order (empty when the admin has made none). */
  readonly groups = signal<ItemGroup[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  private loaded = false;

  /**
   * The items as the admin grouped them: each group in file order with its items in the group's order and its
   * row count (ids no longer in the item list are skipped, groups left empty are not shown), then "Other items"
   * (vertical) for the items in no group. An item in two groups shows in both. With no groups at all: one
   * vertical section without a heading, all items.
   */
  readonly sections = computed<ItemSection[]>(() => {
    const items = this.items();
    const groups = this.groups();
    if (!groups.length) return items.length ? [{ name: '', rowCount: 0, items }] : [];
    const byId = new Map(items.map((i) => [i.id, i]));
    const sections: ItemSection[] = groups
      .map((g) => ({ name: g.groupName, rowCount: validRowCount(g.rowCount), items: g.group.flatMap((id) => byId.get(id) ?? []) }))
      .filter((s) => s.items.length);
    const grouped = new Set(groups.flatMap((g) => g.group));
    const others = items.filter((i) => !grouped.has(i.id));
    if (others.length) sections.push({ name: OTHER_ITEMS, rowCount: 0, items: others });
    return sections;
  });

  /** Loads both files once per app start; `force` reloads (e.g. "Try again"). */
  async load(force = false) {
    if ((this.loaded && !force) || this.loading()) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      const [items, groups] = await Promise.all([
        fetchList<CatalogItem>(ITEM_INDEX_URL),
        fetchList<ItemGroup>(ITEM_GROUP_URL, true),
      ]);
      this.items.set(items);
      this.groups.set(groups);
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
