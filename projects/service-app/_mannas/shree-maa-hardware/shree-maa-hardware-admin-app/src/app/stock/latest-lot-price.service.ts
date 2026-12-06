import { Injectable, inject, signal } from '@angular/core';
import { EventBroadcastService, toast } from 'a-common-lib';

import { GithubApiService } from '../github/github-api.service';
import { LotFile, toEntries } from './lot-types';
import { StockUnit } from './stock-item';
import { LOT_INDEX_NAME, lotApiUrl } from './stock.config';

/** An item's sell price in the latest lot file. */
export interface LotPrice {
  sellPrice: number;
  unit: StockUnit;
}

/**
 * Sell prices of the latest lot file (the first entry of lots/lot-index.json: new lots are added at the top),
 * by item id. Only items whose sell price was calculated and saved in that lot are included.
 */
@Injectable({ providedIn: 'root' })
export class LatestLotPriceService {
  private readonly github = inject(GithubApiService);
  private readonly broadcast = inject(EventBroadcastService);

  /** Sell prices by item id; null until pulled. */
  readonly prices = signal<Record<string, LotPrice> | null>(null);
  /** Name of the lot file the prices come from. */
  readonly lotName = signal('');
  readonly loading = signal(false);

  /** Loads the prices; true when the lot has any saved sell prices (failures are shown as a toast). */
  async pull(): Promise<boolean> {
    this.loading.set(true);
    try {
      const index = await this.github.getJson<unknown>(lotApiUrl(LOT_INDEX_NAME));
      const name = toEntries(index?.data)[0]?.fileName;
      const file = name ? await this.github.getJson<LotFile>(lotApiUrl(name)) : null;
      if (!name || !file) {
        this.broadcast.next(toast('error', 'There is no lot file yet.'));
        return false;
      }
      const prices: Record<string, LotPrice> = {};
      for (const i of file.data.itemList ?? []) {
        if (i.sellPrice != null) prices[i.itemId] = { sellPrice: i.sellPrice, unit: i.unit };
      }
      this.prices.set(prices);
      this.lotName.set(name);
      if (Object.keys(prices).length) return true;
      this.broadcast.next(toast('error', `Lot "${name}" has no saved sell prices yet.`));
      return false;
    } catch {
      this.broadcast.next(toast('error', 'Could not load the latest lot file.'));
      return false;
    } finally {
      this.loading.set(false);
    }
  }
}
