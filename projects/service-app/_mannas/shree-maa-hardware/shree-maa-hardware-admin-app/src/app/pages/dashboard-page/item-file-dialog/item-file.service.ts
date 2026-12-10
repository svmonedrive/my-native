import { Injectable, inject } from '@angular/core';

import { GithubApiService } from '../../../github/github-api.service';
import { dataApiUrl } from '../../../stock/stock.config';
import { StoredItem } from '../../item-details-page/item-details-table/add-item-details-dialog';

/** An item's own file, items/<id>.json. For now it holds the item's items/0_item-index.json fields, without the prices. */
export type ItemFile = Omit<StoredItem, 'newPrice' | 'oldPrice' | 'retailPrice' | 'wholesalePrice'>;

/**
 * Reads an item's own file when its card is opened: one API call per item, kept in memory, so opening the
 * same card again costs nothing.
 */
@Injectable({ providedIn: 'root' })
export class ItemFileService {
  private readonly github = inject(GithubApiService);
  private readonly cache = new Map<string, Promise<ItemFile | null>>();

  /** The item's file, or null when it does not exist. A failed read is not kept, so it can be tried again. */
  get(id: string): Promise<ItemFile | null> {
    let run = this.cache.get(id);
    if (!run) {
      run = this.github.getJson<ItemFile>(dataApiUrl(`items/${encodeURIComponent(id)}.json`)).then((f) => f?.data ?? null);
      run.catch(() => this.cache.delete(id));
      this.cache.set(id, run);
    }
    return run;
  }
}
