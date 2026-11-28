import { Injectable, inject } from '@angular/core';

import { STOCK_REPO } from '../../stock/stock.config';
import { StockService } from '../../stock/stock.service';
import { ItemDetails } from './item-details-dialog.component';

/** Item details live in one file next to the lots folder: an object keyed by item id. */
const ITEM_DETAILS_URL = `https://api.github.com/repos/${STOCK_REPO}/contents/shree-maa-hardware/item-details.json`;

/** One entry of item-details.json. */
interface StoredItem {
  id: string;
  name_en: string;
  name_bn: string;
  category: string;
  color_code: string;
  image: string;
}

type StoredItems = Record<string, StoredItem>;

@Injectable({ providedIn: 'root' })
export class ItemDetailsService {
  private readonly stock = inject(StockService);

  /** Adds one item to item-details.json (the file is created when missing). */
  async add(details: ItemDetails): Promise<boolean> {
    const { stock } = this;
    stock.error.set('');
    stock.notice.set('');
    stock.saving.set(true);
    try {
      const file = await stock.getJsonAt<unknown>(ITEM_DETAILS_URL);
      const raw = file?.data;
      const items: StoredItems = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as StoredItems) : {};
      if (Object.keys(items).some((key) => key.toLowerCase() === details.id.toLowerCase())) {
        stock.error.set(`Item details with ID "${details.id}" already exist.`);
        return false;
      }
      items[details.id] = {
        id: details.id,
        name_en: details.nameEn,
        name_bn: details.nameBn,
        category: details.category,
        color_code: details.colorCode,
        image: details.image,
      };
      await stock.putJsonAt(ITEM_DETAILS_URL, items, `Add item details ${details.id}`, file?.sha ?? null);
      stock.notice.set(`Item details "${details.id}" saved to GitHub.`);
      return true;
    } catch (e) {
      const status = (e as { status?: number }).status ?? 0;
      stock.error.set(
        [401, 403, 404].includes(status)
          ? 'GitHub refused the save: check the token (needs Contents: read and write on the data repo).'
          : 'Could not save the item details.',
      );
      return false;
    } finally {
      stock.saving.set(false);
    }
  }
}
