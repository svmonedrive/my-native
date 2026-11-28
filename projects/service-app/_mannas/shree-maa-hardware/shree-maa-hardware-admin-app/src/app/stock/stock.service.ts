import { HttpClient, HttpErrorResponse, HttpHeaders, HttpResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { NewLot } from '../dialogs/lot-file-dialog';
import { StockItem } from './stock-item';
import { LOT_INDEX_NAME, STOCK_BRANCH, TOKEN_KEY, lotApiUrl } from './stock.config';

interface ContentsResponse {
  sha: string;
  content: string;
}

/** Shape of one lot file. */
interface LotFile {
  info: Record<string, unknown>;
  itemList: StockItem[];
}

function readToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
}

function toBase64(text: string): string {
  let bin = '';
  new TextEncoder().encode(text).forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

function fromBase64(b64: string): string {
  const bin = atob(b64.replace(/\n/g, ''));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** One entry of lot-index.json. */
interface LotIndexEntry {
  fileName: string;
  info: Record<string, unknown>;
}

/** Reads the index, also accepting the old format (array of plain names). */
function toEntries(raw: unknown): LotIndexEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((r) => (typeof r === "string" ? { fileName: r, info: {} } : (r as LotIndexEntry)));
}

const statusOf = (e: unknown) => (e as { status?: number }).status;

export interface RateLimit {
  limit: number;
  remaining: number;
  /** When the window resets. */
  resetAt: Date;
}

/**
 * Stock lives in lot files in the GitHub data repo: `lots/<name>.json` = { info, itemList },
 * and `lots/lot-index.json` = array of lot names. The table shows the items of the selected lot.
 */
@Injectable({ providedIn: 'root' })
export class StockService {
  private readonly http = inject(HttpClient);
  /** sha of the loaded lot file (null: not on GitHub yet). */
  private sha: string | null = null;
  /** `info` of the loaded lot file, written back unchanged on save. */
  private info: Record<string, unknown> = {};

  readonly token = signal(readToken());
  readonly hasToken = computed(() => this.token().length > 0);
  /** Lot names from lot-index.json. */
  readonly lots = signal<string[]>([]);
  readonly selectedLot = signal('');
  readonly items = signal<StockItem[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly dirty = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly rateLimit = signal<RateLimit | null>(null);

  private trackRateLimit(res: HttpResponse<unknown> | HttpErrorResponse) {
    const limit = Number(res.headers.get('x-ratelimit-limit'));
    const remaining = Number(res.headers.get('x-ratelimit-remaining'));
    const reset = Number(res.headers.get('x-ratelimit-reset'));
    if (res.headers.has('x-ratelimit-limit') && Number.isFinite(limit)) {
      this.rateLimit.set({ limit, remaining, resetAt: new Date(reset * 1000) });
    }
  }

  setToken(token: string) {
    const value = token.trim();
    this.token.set(value);
    try {
      if (value) localStorage.setItem(TOKEN_KEY, value);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* storage blocked: the token only lives for this session */
    }
  }

  private headers(): HttpHeaders {
    let h = new HttpHeaders({ Accept: 'application/vnd.github+json' });
    if (this.token()) h = h.set('Authorization', `Bearer ${this.token()}`);
    return h;
  }

  /** Reads a JSON file from the data repo; null when it does not exist. */
  private getJson<T>(name: string) {
    return this.getJsonAt<T>(lotApiUrl(name));
  }

  /** Reads a JSON file by its Contents API url; null when it does not exist. */
  async getJsonAt<T>(url: string): Promise<{ sha: string; data: T } | null> {
    try {
      const res = await firstValueFrom(
        this.http.get<ContentsResponse>(`${url}?ref=${STOCK_BRANCH}&t=${Date.now()}`, {
          headers: this.headers(),
          observe: 'response',
        }),
      );
      this.trackRateLimit(res);
      const body = res.body as ContentsResponse;
      return { sha: body.sha, data: JSON.parse(fromBase64(body.content)) as T };
    } catch (e) {
      if (e instanceof HttpErrorResponse) this.trackRateLimit(e);
      if (statusOf(e) === 404) return null;
      throw e;
    }
  }

  /** Writes (creates or updates) a JSON file; returns the new sha. */
  private putJson(name: string, data: unknown, message: string, sha: string | null) {
    return this.putJsonAt(lotApiUrl(name), data, message, sha);
  }

  /** Writes (creates or updates) a JSON file by its Contents API url; returns the new sha. */
  async putJsonAt(url: string, data: unknown, message: string, sha: string | null): Promise<string> {
    try {
      const res = await firstValueFrom(
        this.http.put<{ content: { sha: string } }>(
          url,
          {
            message,
            branch: STOCK_BRANCH,
            content: toBase64(JSON.stringify(data, null, 2) + '\n'),
            ...(sha ? { sha } : {}),
          },
          { headers: this.headers(), observe: 'response' },
        ),
      );
      this.trackRateLimit(res);
      return res.body!.content.sha;
    } catch (e) {
      if (e instanceof HttpErrorResponse) this.trackRateLimit(e);
      throw e;
    }
  }

  private clearLot() {
    this.sha = null;
    this.info = {};
    this.items.set([]);
    this.dirty.set(false);
  }

  /** Reloads the lot index, then the selected lot (the newest one when none is selected). */
  async load() {
    this.loading.set(true);
    this.error.set('');
    this.notice.set('');
    try {
      const index = await this.getJson<unknown>(LOT_INDEX_NAME);
      const lots = toEntries(index?.data).map((e) => e.fileName);
      this.lots.set(lots);
      if (!lots.includes(this.selectedLot())) this.selectedLot.set(lots[0] ?? '');
      await this.loadSelected();
    } catch {
      this.error.set('Could not load the lot list.');
    } finally {
      this.loading.set(false);
    }
  }

  /** Switches the table to another lot file. */
  async selectLot(name: string) {
    this.selectedLot.set(name);
    this.loading.set(true);
    this.error.set('');
    this.notice.set('');
    try {
      await this.loadSelected();
    } catch {
      this.error.set(`Could not load lot "${name}".`);
    } finally {
      this.loading.set(false);
    }
  }

  private async loadSelected() {
    const name = this.selectedLot();
    if (!name) return this.clearLot();
    const file = await this.getJson<LotFile>(name);
    if (!file) return this.clearLot();
    this.sha = file.sha;
    this.info = file.data.info ?? {};
    this.items.set(file.data.itemList ?? []);
    this.dirty.set(false);
  }

  /** Changes the local list; nothing is pushed until save(). */
  update(fn: (items: StockItem[]) => StockItem[]) {
    this.items.update(fn);
    this.dirty.set(true);
  }

  /** Creates `<name>.json` ({ info, itemList }), adds the name to lot-index.json and selects it. */
  async createLotFile({ name, ...costs }: NewLot): Promise<boolean> {
    this.error.set('');
    this.notice.set('');
    if (!/^[\w][\w .-]*$/.test(name) || name.endsWith('.') || name.toLowerCase() === LOT_INDEX_NAME) {
      this.error.set('Invalid file name: use letters, numbers, spaces, "-", "_" and ".", and not "lot-index".');
      return false;
    }
    this.saving.set(true);
    try {
      // The lot file's info holds only the costs: name and date are the file name itself.
      const lot: LotFile = { info: { ...costs }, itemList: [] };
      let sha: string;
      try {
        sha = await this.putJson(name, lot, `Add lot file ${name}`, null);
      } catch (e) {
        if (statusOf(e) === 422) {
          this.error.set(`A lot file named "${name}.json" already exists.`);
          return false;
        }
        throw e;
      }
      // Add to the top of the index (created when missing).
      const index = await this.getJson<unknown>(LOT_INDEX_NAME);
      const entries = toEntries(index?.data);
      if (!entries.some((e) => e.fileName === name)) entries.unshift({ fileName: name, info: lot.info });
      await this.putJson(LOT_INDEX_NAME, entries, `Add ${name} to lot index`, index?.sha ?? null);

      this.lots.set(entries.map((e) => e.fileName));
      this.selectedLot.set(name);
      this.sha = sha;
      this.info = lot.info;
      this.items.set([]);
      this.dirty.set(false);
      this.notice.set(`Lot file "${name}.json" created on GitHub.`);
      return true;
    } catch (e) {
      this.error.set(
        [401, 403, 404].includes(statusOf(e) ?? 0)
          ? 'GitHub refused the save: check the token (needs Contents: read and write on the data repo).'
          : 'Could not create the lot file.',
      );
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  /** Commits the selected lot (info + itemList) to GitHub. */
  async save() {
    const name = this.selectedLot();
    if (!name) return;
    this.saving.set(true);
    this.error.set('');
    this.notice.set('');
    try {
      const lot: LotFile = { info: this.info, itemList: this.items() };
      this.sha = await this.putJson(name, lot, `Update lot ${name}`, this.sha);
      this.dirty.set(false);
    } catch (e) {
      const status = statusOf(e);
      this.error.set(
        status === 401 || status === 403 || status === 404
          ? 'GitHub refused the save: check the token (needs Contents: read and write on the data repo).'
          : status === 409 || status === 422
            ? 'The file changed on GitHub. Press Reload and apply your change again.'
            : 'Save failed.',
      );
    } finally {
      this.saving.set(false);
    }
  }
}
