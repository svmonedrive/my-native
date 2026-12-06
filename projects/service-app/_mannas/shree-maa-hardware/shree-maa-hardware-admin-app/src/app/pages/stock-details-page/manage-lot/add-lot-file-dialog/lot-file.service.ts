import { Injectable, inject } from '@angular/core';
import { EventBroadcastService, toast } from 'a-common-lib';

import { GithubApiService, saveErrorMessage, statusOf } from '../../../../github/github-api.service';
import { SaveStatusService } from '../../../../github/save-status.service';
import { LotFile, toEntries } from '../../../../stock/lot-types';
import { NewLot } from '../../../../stock/new-lot';
import { StockService } from '../../../../stock/stock.service';
import { LOT_INDEX_NAME, lotApiUrl } from '../../../../stock/stock.config';

/** Creates a lot file on GitHub (added to the top of lot-index.json), or deletes one. */
@Injectable({ providedIn: 'root' })
export class LotFileService {
  private readonly github = inject(GithubApiService);
  private readonly status = inject(SaveStatusService);
  private readonly broadcast = inject(EventBroadcastService);
  private readonly stock = inject(StockService);

  /** Creates `<name>.json` ({ info, itemList }), indexes it and selects it in the stock table. */
  async create({ name, ...costs }: NewLot): Promise<boolean> {
    if (!/^[\w][\w .-]*$/.test(name) || name.endsWith('.') || name.toLowerCase() === LOT_INDEX_NAME) {
      this.broadcast.next(toast('error', 'Invalid file name: use letters, numbers, spaces, "-", "_" and ".", and not "lot-index".'));
      return false;
    }
    this.status.saving.set(true);
    try {
      // The lot file's info holds only the costs: name and date are the file name itself.
      const lot: LotFile = { info: { ...costs }, itemList: [] };
      let sha: string;
      try {
        sha = (await this.github.putJson(lotApiUrl(name), lot, `Add lot file ${name}`, null)).sha;
      } catch (e) {
        if (statusOf(e) === 422) {
          this.broadcast.next(toast('error', `A lot file named "${name}.json" already exists.`));
          return false;
        }
        throw e;
      }
      // Add to the top of the index (created when missing).
      const index = await this.github.getJson<unknown>(lotApiUrl(LOT_INDEX_NAME));
      const entries = toEntries(index?.data);
      if (!entries.some((e) => e.fileName === name)) entries.unshift({ fileName: name, info: lot.info });
      await this.github.putJson(lotApiUrl(LOT_INDEX_NAME), entries, `Add ${name} to lot index`, index?.sha ?? null);

      this.stock.adoptNewLot(name, entries.map((e) => e.fileName), sha, lot.info);
      this.broadcast.next(toast('success', `Lot file "${name}.json" created on GitHub.`));
      return true;
    } catch (e) {
      this.broadcast.next(toast('error', saveErrorMessage(e, 'Could not create the lot file.')));
      return false;
    } finally {
      this.status.saving.set(false);
    }
  }

  /**
   * Deletes `<name>.json` and its lot-index.json entry (the reason goes into both commit messages), then reloads the stock (the newest remaining lot
   * is selected). The index is updated first: if deleting the file then fails, it is only an unlisted file.
   */
  async remove(name: string, reason: string): Promise<boolean> {
    this.status.saving.set(true);
    try {
      const index = await this.github.getJson<unknown>(lotApiUrl(LOT_INDEX_NAME));
      const entries = toEntries(index?.data);
      const rest = entries.filter((e) => e.fileName !== name);
      if (index && rest.length !== entries.length) {
        await this.github.putJson(lotApiUrl(LOT_INDEX_NAME), rest, `Remove ${name} from lot index: ${reason}`, index.sha);
      }
      await this.github.deleteFile(lotApiUrl(name), `Delete lot file ${name}: ${reason}`);
      this.broadcast.next(toast('success', `Lot file "${name}.json" deleted from GitHub.`));
      return true;
    } catch (e) {
      this.broadcast.next(toast('error', saveErrorMessage(e, 'Could not delete the lot file.')));
      return false;
    } finally {
      this.status.saving.set(false);
      await this.stock.load();
    }
  }
}
