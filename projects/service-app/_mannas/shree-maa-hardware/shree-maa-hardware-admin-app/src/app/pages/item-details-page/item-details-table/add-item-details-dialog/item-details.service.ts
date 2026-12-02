import { Injectable, inject, signal } from '@angular/core';
import { EventBroadcastService, toast } from 'a-common-lib';

import { GithubApiService, saveErrorMessage } from '../../../../github/github-api.service';
import { SaveStatusService } from '../../../../github/save-status.service';
import { IMAGE_DIR, dataApiUrl, dataRawUrl } from '../../../../stock/stock.config';
import { ItemDetails } from './add-item-details-dialog.component';

/** Item details live in one file next to the lots folder: an object keyed by item id (the id never changes). */
const ITEM_DETAILS_URL = dataApiUrl('item-details.json');

/** One entry of item-details.json. */
export interface StoredItem {
  id: string;
  name_en: string;
  name_bn: string;
  /** Other names people use for the item, shown to the customer as #tags (stored without the #). */
  tags: string[];
  color_code: string;
  /** Path of the picture file relative to the shop folder (`images/<id>.jpg`), or empty. */
  image: string;
}

type StoredItems = Record<string, StoredItem>;

/** Picture `src` for a stored image path (also accepts a data URL, as picked in the dialog). */
export const imageSrc = (image: string) => (!image || image.startsWith('data:') ? image : dataRawUrl(image));

function readItems(raw: unknown): StoredItems {
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as StoredItems) : {};
}

const toStored = (d: ItemDetails, image: string): StoredItem => ({
  id: d.id,
  name_en: d.nameEn,
  name_bn: d.nameBn,
  tags: d.tags,
  color_code: d.colorCode,
  image,
});

@Injectable({ providedIn: 'root' })
export class ItemDetailsService {
  private readonly github = inject(GithubApiService);
  private readonly status = inject(SaveStatusService);
  private readonly broadcast = inject(EventBroadcastService);
  private loadRun: Promise<void> | null = null;

  /** Items of item-details.json, in file order. */
  readonly items = signal<StoredItem[]>([]);
  readonly loading = signal(false);
  /** The last load failed (the error itself is shown as a toast); hides the "no items yet" text. */
  readonly loadFailed = signal(false);

  /** Reads item-details.json into `items` (empty when the file does not exist yet). */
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

  /** Adds one item (the file is created when missing). */
  add(details: ItemDetails): Promise<boolean> {
    return this.write(details.id, `Add item details ${details.id}`, `Item details "${details.id}" saved to GitHub.`, (items) => {
      if (Object.keys(items).some((key) => key.toLowerCase() === details.id.toLowerCase())) {
        return `Item details with ID "${details.id}" already exist.`;
      }
      return details;
    });
  }

  /** Replaces the item with the same id. */
  update(details: ItemDetails): Promise<boolean> {
    return this.write(details.id, `Update item details ${details.id}`, `Item details "${details.id}" updated on GitHub.`, (items) =>
      items[details.id] ? details : `Item details "${details.id}" no longer exist.`,
    );
  }

  /** Removes the item with this id (and its picture). */
  remove(id: string): Promise<boolean> {
    return this.write(id, `Remove item details ${id}`, `Item details "${id}" deleted from GitHub.`, (items) =>
      items[id] ? null : `Item details "${id}" no longer exist.`,
    );
  }

  /**
   * Stores the items in the order of `ids` (the file's key order is the list order). The list shows the new
   * order at once; when saving fails it is loaded again from GitHub. Items missing from `ids` keep their place
   * at the end, and ids no longer in the file are skipped.
   */
  async reorder(ids: string[]): Promise<boolean> {
    const byId = new Map(this.items().map((i) => [i.id, i]));
    this.items.set(ids.flatMap((id) => byId.get(id) ?? []));
    const { status, github } = this;
    status.saving.set(true);
    try {
      const file = await github.getJson<unknown>(ITEM_DETAILS_URL);
      const items = readItems(file?.data);
      const ordered: StoredItems = {};
      for (const id of ids) if (items[id]) ordered[id] = items[id];
      for (const [id, item] of Object.entries(items)) ordered[id] ??= item;
      await github.putJson(ITEM_DETAILS_URL, ordered, 'Reorder item details', file?.sha ?? null);
      this.items.set(Object.values(ordered));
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
      const file = await this.github.getJson<unknown>(ITEM_DETAILS_URL);
      this.items.set(Object.values(readItems(file?.data)));
    } catch {
      this.loadFailed.set(true);
      this.broadcast.next(toast('error', 'Could not load the item details.'));
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Reads the file and asks `change` for the new value of item `id`: the details to store, null to remove it,
   * or an error text to abort. A newly picked picture (a data URL) is uploaded as its own file first (overwriting
   * the item's earlier one), and a removed picture file is deleted once item-details.json is saved.
   */
  private async write(
    id: string,
    commitMessage: string,
    notice: string,
    change: (items: StoredItems) => ItemDetails | null | string,
  ): Promise<boolean> {
    const { status, github } = this;
    status.saving.set(true);
    try {
      const file = await github.getJson<unknown>(ITEM_DETAILS_URL);
      const items = readItems(file?.data);
      const next = change(items);
      if (typeof next === 'string') {
        this.broadcast.next(toast('error', next));
        return false;
      }
      const oldImage = items[id]?.image ?? '';
      if (next) {
        const image = next.image.startsWith('data:') ? await this.uploadImage(id, next.image) : next.image;
        items[id] = toStored(next, image);
      } else {
        delete items[id];
      }
      await github.putJson(ITEM_DETAILS_URL, items, commitMessage, file?.sha ?? null);
      this.items.set(Object.values(items));
      this.broadcast.next(toast('success', notice));
      if (oldImage && oldImage !== items[id]?.image) await this.deleteImage(id, oldImage);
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
