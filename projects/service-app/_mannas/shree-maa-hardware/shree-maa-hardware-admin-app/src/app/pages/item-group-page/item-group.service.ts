import { Injectable, inject, signal } from '@angular/core';
import { EventBroadcastService, toast } from 'a-common-lib';

import { GithubApiService, saveErrorMessage } from '../../github/github-api.service';
import { SaveStatusService } from '../../github/save-status.service';
import { dataApiUrl } from '../../stock/stock.config';

/** The client's item groups: one file next to items/0_item-index.json, a list of groups in display order. */
const ITEM_GROUP_URL = dataApiUrl('items/0_item-group.json');

/** One entry of items/0_item-group.json: a named group of item ids (from items/0_item-index.json). */
export interface ItemGroup {
  groupName: string;
  /** How the client shows the group: 0 = a full vertical (wrapping) list, 1 to MAX_ROW_COUNT = that many rows scrolling sideways. */
  rowCount: number;
  /** Ids of the group's items. */
  group: string[];
}

/** Most rows a group can scroll sideways in; more would be about as tall as the vertical list on a phone. */
export const MAX_ROW_COUNT = 4;

/** "Vertical" for 0, else "1 row" / "2 rows" ... */
export const rowCountLabel = (rowCount: number) => (rowCount ? `${rowCount} ${rowCount === 1 ? 'row' : 'rows'}` : 'Vertical');

/** Group names are compared trimmed and case-insensitive, so "Rod" and " rod" are the same group. */
export const sameGroupName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The groups of the file (empty when it does not exist yet). Any other content throws instead of reading as
 * empty, so a save can never overwrite a file this code does not understand.
 */
function readGroups(raw: unknown): ItemGroup[] {
  if (raw == null) return [];
  if (!Array.isArray(raw)) throw new Error('items/0_item-group.json is not a list of groups.');
  return raw as ItemGroup[];
}

@Injectable({ providedIn: 'root' })
export class ItemGroupService {
  private readonly github = inject(GithubApiService);
  private readonly status = inject(SaveStatusService);
  private readonly broadcast = inject(EventBroadcastService);

  /** Groups of items/0_item-group.json, in file order. */
  readonly groups = signal<ItemGroup[]>([]);
  readonly loading = signal(false);
  /** The last load failed (the error itself is shown as a toast); hides the "no groups yet" text. */
  readonly loadFailed = signal(false);

  /** Reads items/0_item-group.json into `groups` (empty when the file does not exist yet). */
  async load() {
    this.loading.set(true);
    this.loadFailed.set(false);
    try {
      const file = await this.github.getJson<unknown>(ITEM_GROUP_URL);
      this.groups.set(readGroups(file?.data));
    } catch {
      this.loadFailed.set(true);
      this.broadcast.next(toast('error', 'Could not load the item groups.'));
    } finally {
      this.loading.set(false);
    }
  }

  /** Adds a group at the end of the list (the file is created when missing). */
  add(group: ItemGroup): Promise<boolean> {
    return this.write(`Add item group ${group.groupName}`, `Item group "${group.groupName}" saved to GitHub.`, (groups) =>
      groups.some((g) => sameGroupName(g.groupName, group.groupName))
        ? `An item group named "${group.groupName}" already exists.`
        : [...groups, group],
    );
  }

  /** Replaces the group named `oldName` (its name may change), keeping its place in the list. */
  update(oldName: string, group: ItemGroup): Promise<boolean> {
    return this.write(`Update item group ${group.groupName}`, `Item group "${group.groupName}" updated on GitHub.`, (groups) => {
      const index = groups.findIndex((g) => g.groupName === oldName);
      if (index < 0) return `Item group "${oldName}" no longer exists.`;
      if (groups.some((g, i) => i !== index && sameGroupName(g.groupName, group.groupName))) {
        return `An item group named "${group.groupName}" already exists.`;
      }
      return groups.map((g, i) => (i === index ? group : g));
    });
  }

  /** Removes the group with this name. */
  remove(name: string): Promise<boolean> {
    return this.write(`Remove item group ${name}`, `Item group "${name}" deleted from GitHub.`, (groups) =>
      groups.some((g) => g.groupName === name) ? groups.filter((g) => g.groupName !== name) : `Item group "${name}" no longer exists.`,
    );
  }

  /**
   * Stores the groups in the order of `ordered`, and each group's items in its order there, in one commit.
   * Shows the new order at once; when saving fails the groups are loaded again from GitHub. Groups and ids
   * changed elsewhere meanwhile are kept: groups missing from `ordered` stay at the end in file order, ids
   * missing from a group's new order stay at its end, and groups or ids no longer in the file are skipped.
   */
  async reorder(ordered: ItemGroup[]): Promise<boolean> {
    this.groups.set(ordered);
    const saved = await this.write('Reorder item groups', 'New order of the item groups saved to GitHub.', (groups) => {
      const byName = new Map(ordered.map((g, i) => [g.groupName, { g, i }]));
      const rankOf = (g: ItemGroup) => byName.get(g.groupName)?.i ?? ordered.length;
      return [...groups]
        .sort((a, b) => rankOf(a) - rankOf(b))
        .map((g) => {
          const ids = byName.get(g.groupName)?.g.group ?? [];
          const rank = new Map(ids.map((id, i) => [id, i]));
          const idRank = (id: string) => rank.get(id) ?? ids.length;
          return { ...g, group: [...g.group].sort((a, b) => idRank(a) - idRank(b)) };
        });
    });
    if (!saved) await this.load();
    return saved;
  }

  /**
   * Reads the file afresh and asks `change` for the new list, or an error text to abort; then saves it in one
   * commit. Reading first keeps a change made elsewhere meanwhile.
   */
  private async write(commitMessage: string, notice: string, change: (groups: ItemGroup[]) => ItemGroup[] | string): Promise<boolean> {
    const { status, github } = this;
    status.saving.set(true);
    try {
      const file = await github.getJson<unknown>(ITEM_GROUP_URL);
      const next = change(readGroups(file?.data));
      if (typeof next === 'string') {
        this.broadcast.next(toast('error', next));
        return false;
      }
      await github.putJson(ITEM_GROUP_URL, next, commitMessage, file?.sha ?? null);
      this.groups.set(next);
      this.broadcast.next(toast('success', notice));
      return true;
    } catch (e) {
      this.broadcast.next(toast('error', saveErrorMessage(e, 'Could not save the item groups.')));
      return false;
    } finally {
      status.saving.set(false);
    }
  }
}
