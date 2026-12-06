import { Injectable, inject, signal } from '@angular/core';
import { EventBroadcastService, toast } from 'a-common-lib';

import { GithubApiService, saveErrorMessage, statusOf } from '../github/github-api.service';
import { SaveStatusService } from '../github/save-status.service';
import { ItemDetailsService } from '../pages/item-details-page/item-details-table/add-item-details-dialog/item-details.service';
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

  /**
   * Stores the calculated prices (per kg / per piece, by itemId) on the items. Only a real change marks
   * the stock dirty (enabling Save), so calling this again with the same prices does nothing.
   */
  applyPrices(prices: Record<string, { sellPerUnit: number; costPerUnit: number }>) {
    const items = this.items();
    const changed = items.some((i) => {
      const p = prices[i.itemId];
      return !!p && (i.sellPrice !== p.sellPerUnit || i.neutralPrice !== p.costPerUnit);
    });
    if (!changed) return;
    this.update((all) =>
      all.map((i) => {
        const p = prices[i.itemId];
        return p ? { ...i, sellPrice: p.sellPerUnit, neutralPrice: p.costPerUnit } : i;
      }),
    );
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

  /** Commits the selected lot (info + itemList) to GitHub. */
  async save() {
    const name = this.selectedLot();
    if (!name) return;
    this.status.saving.set(true);
    try {
      const itemList = this.items().map((i) => ({ ...i, name: this.details.find(i.itemId)?.name_en ?? i.name }));
      const lot: LotFile = { info: this.info(), itemList };
      this.sha = (await this.github.putJson(lotApiUrl(name), lot, `Update lot ${name}`, this.sha)).sha;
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
