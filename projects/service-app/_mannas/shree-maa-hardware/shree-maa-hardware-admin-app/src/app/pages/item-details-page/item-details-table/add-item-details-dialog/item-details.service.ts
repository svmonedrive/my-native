import { Injectable, inject, signal } from '@angular/core';
import { EventBroadcastService, toast } from 'a-common-lib';

import { GithubApiService, saveErrorMessage } from '../../../../github/github-api.service';
import { SaveStatusService } from '../../../../github/save-status.service';
import { STOCK_REPO } from '../../../../stock/stock.config';
import { ItemDetails } from './add-item-details-dialog.component';

/** Item details live in one file next to the lots folder: an object keyed by item id. */
const ITEM_DETAILS_URL = `https://api.github.com/repos/${STOCK_REPO}/contents/shree-maa-hardware/item-details.json`;

/** One entry of item-details.json. */
export interface StoredItem {
  id: string;
  name_en: string;
  name_bn: string;
  category: string;
  color_code: string;
  image: string;
}

type StoredItems = Record<string, StoredItem>;

const toStored = (d: ItemDetails): StoredItem => ({
  id: d.id,
  name_en: d.nameEn,
  name_bn: d.nameBn,
  category: d.category,
  color_code: d.colorCode,
  image: d.image,
});

@Injectable({ providedIn: 'root' })
export class ItemDetailsService {
  private readonly github = inject(GithubApiService);
  private readonly status = inject(SaveStatusService);
  private readonly broadcast = inject(EventBroadcastService);

  /** Items of item-details.json, in file order. */
  readonly items = signal<StoredItem[]>([]);
  readonly loading = signal(false);
  /** The last load failed (the error itself is shown as a toast); hides the "no items yet" text. */
  readonly loadFailed = signal(false);

  /** Reads item-details.json into `items` (empty when the file does not exist yet). */
  async load() {
    this.loading.set(true);
    this.loadFailed.set(false);
    try {
      const file = await this.github.getJson<unknown>(ITEM_DETAILS_URL);
      const raw = file?.data;
      this.items.set(raw && typeof raw === 'object' && !Array.isArray(raw) ? Object.values(raw as StoredItems) : []);
    } catch {
      this.loadFailed.set(true);
      this.broadcast.next(toast('error', 'Could not load the item details.'));
    } finally {
      this.loading.set(false);
    }
  }

  /** Adds one item (the file is created when missing). */
  add(details: ItemDetails): Promise<boolean> {
    return this.write(`Add item details ${details.id}`, `Item details "${details.id}" saved to GitHub.`, (items) => {
      if (Object.keys(items).some((key) => key.toLowerCase() === details.id.toLowerCase())) {
        return `Item details with ID "${details.id}" already exist.`;
      }
      items[details.id] = toStored(details);
      return '';
    });
  }

  /** Replaces the item with the same id. */
  update(details: ItemDetails): Promise<boolean> {
    return this.write(`Update item details ${details.id}`, `Item details "${details.id}" updated on GitHub.`, (items) => {
      if (!items[details.id]) return `Item details "${details.id}" no longer exist.`;
      items[details.id] = toStored(details);
      return '';
    });
  }

  /** Removes the item with this id. */
  remove(id: string): Promise<boolean> {
    return this.write(`Remove item details ${id}`, `Item details "${id}" deleted from GitHub.`, (items) => {
      if (!items[id]) return `Item details "${id}" no longer exist.`;
      delete items[id];
      return '';
    });
  }

  /** Reads the file, applies `change` (returns an error text to abort), writes it back. */
  private async write(commitMessage: string, notice: string, change: (items: StoredItems) => string): Promise<boolean> {
    const { status, github } = this;
    status.saving.set(true);
    try {
      const file = await github.getJson<unknown>(ITEM_DETAILS_URL);
      const raw = file?.data;
      const items: StoredItems = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as StoredItems) : {};
      const problem = change(items);
      if (problem) {
        this.broadcast.next(toast('error', problem));
        return false;
      }
      await github.putJson(ITEM_DETAILS_URL, items, commitMessage, file?.sha ?? null);
      this.items.set(Object.values(items));
      this.broadcast.next(toast('success', notice));
      return true;
    } catch (e) {
      this.broadcast.next(toast('error', saveErrorMessage(e, 'Could not save the item details.')));
      return false;
    } finally {
      status.saving.set(false);
    }
  }
}
