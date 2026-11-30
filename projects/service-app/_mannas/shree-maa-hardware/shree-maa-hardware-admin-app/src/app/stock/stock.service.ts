import { Injectable, inject, signal } from '@angular/core';

import { GithubApiService, saveErrorMessage, statusOf } from '../github/github-api.service';
import { SaveStatusService } from '../github/save-status.service';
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
    this.status.reset();
    try {
      const index = await this.github.getJson<unknown>(lotApiUrl(LOT_INDEX_NAME));
      const lots = toEntries(index?.data).map((e) => e.fileName);
      this.lots.set(lots);
      if (!lots.includes(this.selectedLot())) this.selectedLot.set(lots[0] ?? '');
      await this.loadSelected();
    } catch {
      this.status.error.set('Could not load the lot list.');
    } finally {
      this.loading.set(false);
    }
  }

  /** Switches the table to another lot file. */
  async selectLot(name: string) {
    this.selectedLot.set(name);
    this.loading.set(true);
    this.status.reset();
    try {
      await this.loadSelected();
    } catch {
      this.status.error.set(`Could not load lot "${name}".`);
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

  /** Commits the selected lot (info + itemList) to GitHub. */
  async save() {
    const name = this.selectedLot();
    if (!name) return;
    this.status.saving.set(true);
    this.status.reset();
    try {
      const lot: LotFile = { info: this.info(), itemList: this.items() };
      this.sha = await this.github.putJson(lotApiUrl(name), lot, `Update lot ${name}`, this.sha);
      this.dirty.set(false);
    } catch (e) {
      const code = statusOf(e);
      this.status.error.set(
        code === 409 || code === 422
          ? 'The file changed on GitHub. Press Reload and apply your change again.'
          : saveErrorMessage(e, 'Save failed.'),
      );
    } finally {
      this.status.saving.set(false);
    }
  }

  private async loadSelected() {
    const name = this.selectedLot();
    if (!name) return this.clearLot();
    const file = await this.github.getJson<LotFile>(lotApiUrl(name));
    if (!file) return this.clearLot();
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
