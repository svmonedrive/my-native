import { Injectable, computed, inject, signal } from '@angular/core';
import { EventBroadcastService, toast } from 'a-common-lib';

import { GithubApiService, saveErrorMessage, statusOf } from '../github/github-api.service';
import { SaveStatusService } from '../github/save-status.service';
import { ItemDetailsService } from '../pages/item-details-page/item-details-table/add-item-details-dialog/item-details.service';
import { ItemCostBreakdown, SellPriceService } from '../pages/stock-details-page/stock-table/sell-price';
import { LotFile, toEntries } from './lot-types';
import { StockItem } from './stock-item';
import { LOT_INDEX_NAME, lotApiUrl } from './stock.config';

/**
 * The stock shown in the table: the lot list (lots/lot-index.json), the selected lot file
 * (`lots/<name>.json` = { info, itemList }) and its items. Creating a lot file is LotFileService's job.
 */
@Injectable({ providedIn: 'root' })
export class StockService {
  private readonly github = inject(GithubApiService);
  private readonly status = inject(SaveStatusService);
  private readonly broadcast = inject(EventBroadcastService);
  private readonly details = inject(ItemDetailsService);
  /** sha of the loaded lot file (null: not on GitHub yet). */
  private sha: string | null = null;
  /** `info` of the loaded lot file (cost figures), written back unchanged on save. */
  readonly info = signal<Record<string, unknown>>({});

  /** Lot names from lot-index.json. */
  readonly lots = signal<string[]>([]);
  readonly selectedLot = signal('');
  readonly items = signal<StockItem[]>([]);
  readonly loading = signal(false);
  readonly dirty = signal(false);

  private readonly sellPrice = inject(SellPriceService);
  /** Sell price breakdown of each item by itemId, recalculated live from the items and the lot info. */
  readonly sellPrices = computed<Record<string, ItemCostBreakdown>>(() =>
    Object.fromEntries(this.sellPrice.calculateSellPrices(this.items(), this.info()).map((b) => [b.itemId, b])),
  );
  /**
   * Why the sell prices may not match the lot yet (soft warnings: a lot can be saved half entered). Empty when
   * the calculation matches the lot, or while there is no lot to check.
   */
  readonly warnings = computed(() => {
    if (this.loading() || !this.selectedLot()) return [];
    if (!this.items().length) return ['No items in this lot yet.'];
    return this.sellPrice.lotWarnings(this.items(), this.info());
  });
  /** Items whose saved sell price (in the file) differs from the live calculation; Save updates them. */
  readonly outdatedPrices = computed(() => {
    const prices = this.sellPrices();
    return this.items().filter((i) => {
      const p = prices[i.itemId];
      return !!p && (i.sellPrice !== p.sellPerUnit || i.neutralPrice !== p.costPerUnit);
    }).length;
  });
  /** Something to save: an edit, or saved sell prices that are out of date. */
  readonly canSave = computed(() => this.dirty() || this.outdatedPrices() > 0);

  /** Reloads the lot index, then the selected lot (the newest one when none is selected). */
  async load() {
    this.loading.set(true);
    try {
      const index = await this.github.getJson<unknown>(lotApiUrl(LOT_INDEX_NAME));
      const lots = toEntries(index?.data).map((e) => e.fileName);
      this.lots.set(lots);
      if (!lots.includes(this.selectedLot())) this.selectedLot.set(lots[0] ?? '');
      await this.loadSelected();
    } catch {
      this.broadcast.next(toast('error', 'Could not load the lot list.'));
    } finally {
      this.loading.set(false);
    }
  }

  /** Switches the table to another lot file. */
  async selectLot(name: string) {
    this.selectedLot.set(name);
    this.loading.set(true);
    try {
      await this.loadSelected();
    } catch {
      this.broadcast.next(toast('error', `Could not load lot "${name}".`));
    } finally {
      this.loading.set(false);
    }
  }

  /** Changes the local list; nothing is pushed until save(). */
  update(fn: (items: StockItem[]) => StockItem[]) {
    this.items.update(fn);
    this.dirty.set(true);
  }

  /** Replaces the loaded lot's info (cost figures); nothing is pushed until save(). */
  updateInfo(info: Record<string, unknown>) {
    this.info.set(info);
    this.dirty.set(true);
  }

  /** Makes a freshly created (empty) lot file the selected one. */
  adoptNewLot(name: string, lots: string[], sha: string, info: Record<string, unknown>) {
    this.lots.set(lots);
    this.selectedLot.set(name);
    this.sha = sha;
    this.info.set(info);
    this.items.set([]);
    this.dirty.set(false);
  }

  /** Commits the selected lot (info + itemList, with the live sell prices) to GitHub. */
  async save() {
    const name = this.selectedLot();
    if (!name) return;
    this.status.saving.set(true);
    try {
      const prices = this.sellPrices();
      const itemList = this.items().map((i) => {
        const p = prices[i.itemId];
        const name = this.details.find(i.itemId)?.name_en ?? i.name;
        return p ? { ...i, name, sellPrice: p.sellPerUnit, neutralPrice: p.costPerUnit } : { ...i, name };
      });
      const lot: LotFile = { info: this.info(), itemList };
      this.sha = (await this.github.putJson(lotApiUrl(name), lot, `Update lot ${name}`, this.sha)).sha;
      this.items.set(itemList);
      this.dirty.set(false);
      this.broadcast.next(toast('success', `Lot "${name}" saved to GitHub.`));
    } catch (e) {
      const code = statusOf(e);
      const message =
        code === 409 || code === 422
          ? 'The file changed on GitHub. Press Reload and apply your change again.'
          : saveErrorMessage(e, 'Save failed.');
      this.broadcast.next(toast('error', message));
    } finally {
      this.status.saving.set(false);
    }
  }

  private async loadSelected() {
    const name = this.selectedLot();
    if (!name) return this.clearLot();
    const file = await this.github.getJson<LotFile>(lotApiUrl(name));
    if (!file) return this.clearLot();
    await this.details.ensureLoaded(); // the table shows the items' names from item details
    this.sha = file.sha;
    this.info.set(file.data.info ?? {});
    this.items.set(file.data.itemList ?? []);
    this.dirty.set(false);
  }

  private clearLot() {
    this.sha = null;
    this.info.set({});
    this.items.set([]);
    this.dirty.set(false);
  }
}
