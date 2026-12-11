import { Injectable, inject, signal } from '@angular/core';
import { EventBroadcastService, toast } from 'a-common-lib';

import { GithubApiService, saveErrorMessage } from '../../../../github/github-api.service';
import { SaveStatusService } from '../../../../github/save-status.service';
import { IMAGE_DIR, dataApiUrl, dataRawUrl } from '../../../../stock/stock.config';
import { StockUnit } from '../../../../stock/stock-item';
import { ItemDetails } from './add-item-details-dialog.component';

/** Item details live in one file next to the lots folder: a list of items in display order (an item's id never changes). */
const ITEM_INDEX_URL = dataApiUrl('items/0_item-index.json');

/** One entry of items/0_item-index.json. */
export interface StoredItem {
  id: string;
  name_en: string;
  name_bn: string;
  /** Other names people use for the item, shown to the customer as #tags (stored without the #). */
  tags: string[];
  color_code: string;
  /** Path of the picture file relative to the shop folder (`images/<id>.jpg`), or empty. */
  image: string;
  /** How the item is counted, fixed for life: `kg` (weighed) or `pc` (counted); empty until it is set. */
  unit: StockUnit | '';
  /** The item's price now; 0 until one is set. */
  newPrice: number;
  /** The price before the new one; 0 until there is one. */
  oldPrice: number;
  /** Price for retail customers; 0 until one is set. */
  retailPrice: number;
  /** Price for wholesale customers; 0 until one is set. */
  wholesalePrice: number;
}

/** Prices equal to the paisa (a lot's sell price can carry more decimals than are shown). */
export const samePrice = (a: number, b: number) => Math.round(a * 100) === Math.round(b * 100);

/** Picture `src` for a stored image path (also accepts a data URL, as picked in the dialog). */
export const imageSrc = (image: string) => (!image || image.startsWith('data:') ? image : dataRawUrl(image));

/**
 * The items of the file (empty when it does not exist yet). Any other content throws instead of reading as
 * empty, so a save can never overwrite a file this code does not understand.
 */
function readItems(raw: unknown): StoredItem[] {
  if (raw == null) return [];
  if (!Array.isArray(raw)) throw new Error('items/0_item-index.json is not a list of items.');
  return raw as StoredItem[];
}

/** The dialog sets the unit and the wholesale and retail prices; the new and old prices it leaves alone (a new item starts at 0). */
const toStored = (d: ItemDetails, image: string, old: StoredItem | undefined): StoredItem => ({
  id: d.id,
  name_en: d.nameEn,
  name_bn: d.nameBn,
  tags: d.tags,
  color_code: d.colorCode,
  image,
  unit: d.unit,
  newPrice: old?.newPrice ?? 0,
  oldPrice: old?.oldPrice ?? 0,
  retailPrice: d.retailPrice,
  wholesalePrice: d.wholesalePrice,
});

@Injectable({ providedIn: 'root' })
export class ItemDetailsService {
  private readonly github = inject(GithubApiService);
  private readonly status = inject(SaveStatusService);
  private readonly broadcast = inject(EventBroadcastService);
  private loadRun: Promise<void> | null = null;

  /** Items of items/0_item-index.json, in file order. */
  readonly items = signal<StoredItem[]>([]);
  readonly loading = signal(false);
  /** The last load failed (the error itself is shown as a toast); hides the "no items yet" text. */
  readonly loadFailed = signal(false);
  /** GitHub page (with the diff) of the last price update saved in this session; empty until there is one. */
  readonly priceCommitUrl = signal('');

  /** Reads items/0_item-index.json into `items` (empty when the file does not exist yet). */
  load(): Promise<void> {
    this.loadRun ??= this.read().finally(() => (this.loadRun = null));
    return this.loadRun;
  }

  /** Loads once; later calls reuse the loaded list (or wait for the running load). */
  async ensureLoaded() {
    if (this.loadRun) return this.loadRun;
    if (!this.items().length) await this.load();
  }

  /** The item with this id, if it is in the loaded list. */
  find(id: string): StoredItem | undefined {
    return this.items().find((i) => i.id === id);
  }

  /** Adds one item at the end of the list (the file is created when missing). */
  add(details: ItemDetails): Promise<boolean> {
    return this.write(details.id, `Add item details ${details.id}`, `Item details "${details.id}" saved to GitHub.`, (items) => {
      if (items.some((i) => i.id.toLowerCase() === details.id.toLowerCase())) {
        return `Item details with ID "${details.id}" already exist.`;
      }
      return details;
    });
  }

  /** Replaces the item with the same id, keeping its place in the list. */
  update(details: ItemDetails): Promise<boolean> {
    return this.write(details.id, `Update item details ${details.id}`, `Item details "${details.id}" updated on GitHub.`, (items) =>
      items.some((i) => i.id === details.id) ? details : `Item details "${details.id}" no longer exist.`,
    );
  }

  /** Removes the item with this id (and its picture). */
  remove(id: string): Promise<boolean> {
    return this.write(id, `Remove item details ${id}`, `Item details "${id}" deleted from GitHub.`, (items) =>
      items.some((i) => i.id === id) ? null : `Item details "${id}" no longer exist.`,
    );
  }

  /**
   * Makes each given price (by item id) that item's new price, its new price becoming the old one,
   * in one commit. Skipped: ids no longer in the file, and items whose new price already is the given one
   * (saving it again would wipe the old price).
   */
  async setCurrentPrices(prices: Record<string, number>): Promise<boolean> {
    const { status, github } = this;
    status.saving.set(true);
    try {
      const file = await github.getJson<unknown>(ITEM_INDEX_URL);
      const items = readItems(file?.data);
      const changes = (i: StoredItem) => i.id in prices && !samePrice(i.newPrice, prices[i.id]);
      const ids = items.filter(changes).map((i) => i.id);
      if (!ids.length) {
        this.broadcast.next(toast('info', 'The prices are already up to date.'));
        this.items.set(items);
        return true;
      }
      const next = items.map((i) => (changes(i) ? { ...i, oldPrice: i.newPrice, newPrice: prices[i.id] } : i));
      const message = ids.length === 1 ? `Update price of ${ids[0]}` : `Update prices of ${ids.length} items`;
      const { commitUrl } = await github.putJson(ITEM_INDEX_URL, next, message, file?.sha ?? null);
      this.items.set(next);
      this.priceCommitUrl.set(commitUrl);
      this.broadcast.next(toast('success', `${ids.length} ${ids.length === 1 ? 'price' : 'prices'} saved to GitHub.`));
      return true;
    } catch (e) {
      this.broadcast.next(toast('error', saveErrorMessage(e, 'Could not save the prices.')));
      return false;
    } finally {
      status.saving.set(false);
    }
  }

  /**
   * Stores the items in the order of `ids`. The list shows the new order at once; when saving fails it is
   * loaded again from GitHub. Items missing from `ids` (added elsewhere meanwhile) keep their file order at the
   * end, and ids no longer in the file are skipped.
   */
  async reorder(ids: string[]): Promise<boolean> {
    const byId = new Map(this.items().map((i) => [i.id, i]));
    this.items.set(ids.flatMap((id) => byId.get(id) ?? []));
    const { status, github } = this;
    status.saving.set(true);
    try {
      const file = await github.getJson<unknown>(ITEM_INDEX_URL);
      const items = readItems(file?.data);
      const rank = new Map(ids.map((id, i) => [id, i]));
      const rankOf = (item: StoredItem) => rank.get(item.id) ?? ids.length;
      // Stable sort, so items not in `ids` keep their file order.
      const ordered = [...items].sort((a, b) => rankOf(a) - rankOf(b));
      await github.putJson(ITEM_INDEX_URL, ordered, 'Reorder item details', file?.sha ?? null);
      this.items.set(ordered);
      return true;
    } catch (e) {
      this.broadcast.next(toast('error', saveErrorMessage(e, 'Could not save the new order of the item details.')));
      await this.read();
      return false;
    } finally {
      status.saving.set(false);
    }
  }

  private async read() {
    this.loading.set(true);
    this.loadFailed.set(false);
    try {
      const file = await this.github.getJson<unknown>(ITEM_INDEX_URL);
      this.items.set(readItems(file?.data));
    } catch {
      this.loadFailed.set(true);
      this.broadcast.next(toast('error', 'Could not load the item details.'));
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Reads the file and asks `change` for the new value of item `id`: the details to store, null to remove it,
   * or an error text to abort. A new item goes at the end; a changed one keeps its place. A newly picked picture
   * (a data URL) is uploaded as its own file first (overwriting the item's earlier one), and a removed picture
   * file is deleted once items/0_item-index.json is saved.
   */
  private async write(
    id: string,
    commitMessage: string,
    notice: string,
    change: (items: StoredItem[]) => ItemDetails | null | string,
  ): Promise<boolean> {
    const { status, github } = this;
    status.saving.set(true);
    try {
      const file = await github.getJson<unknown>(ITEM_INDEX_URL);
      const items = readItems(file?.data);
      const next = change(items);
      if (typeof next === 'string') {
        this.broadcast.next(toast('error', next));
        return false;
      }
      const index = items.findIndex((i) => i.id === id);
      const oldImage = items[index]?.image ?? '';
      let newImage = '';
      if (next) {
        newImage = next.image.startsWith('data:') ? await this.uploadImage(id, next.image) : next.image;
        const stored = toStored(next, newImage, items[index]);
        if (index < 0) items.push(stored);
        else items[index] = stored;
      } else {
        items.splice(index, 1);
      }
      await github.putJson(ITEM_INDEX_URL, items, commitMessage, file?.sha ?? null);
      this.items.set(items);
      this.broadcast.next(toast('success', notice));
      if (oldImage && oldImage !== newImage) await this.deleteImage(id, oldImage);
      return true;
    } catch (e) {
      this.broadcast.next(toast('error', saveErrorMessage(e, 'Could not save the item details.')));
      return false;
    } finally {
      status.saving.set(false);
    }
  }

  /**
   * Stores the picture as `images/<id>.jpg`, replacing the item's earlier picture. GitHub's public file server
   * caches files for about 5 minutes, so a replaced picture can take that long to show in the apps.
   */
  private async uploadImage(id: string, dataUrl: string): Promise<string> {
    const path = `${IMAGE_DIR}/${encodeURIComponent(id)}.jpg`;
    const url = dataApiUrl(path);
    const sha = await this.github.getSha(url);
    await this.github.putBase64(url, dataUrl.slice(dataUrl.indexOf(',') + 1), `${sha ? 'Replace' : 'Add'} picture of ${id}`, sha);
    return path;
  }

  /** A failed delete only leaves an unused file behind. */
  private async deleteImage(id: string, image: string) {
    try {
      await this.github.deleteFile(dataApiUrl(image), `Remove old picture of ${id}`);
    } catch {
      this.broadcast.next(toast('error', `Could not delete the old picture file ${image}.`));
    }
  }
}
