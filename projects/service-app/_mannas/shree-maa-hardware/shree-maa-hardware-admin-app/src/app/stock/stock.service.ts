import { HttpClient, HttpErrorResponse, HttpHeaders, HttpResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { StockItem } from './stock-item';
import { STOCK_API_URL, STOCK_BRANCH, TOKEN_KEY } from './stock.config';

interface ContentsResponse {
  sha: string;
  content: string;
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

export interface RateLimit {
  limit: number;
  remaining: number;
  /** When the window resets. */
  resetAt: Date;
}

@Injectable({ providedIn: 'root' })
export class StockService {
  private readonly http = inject(HttpClient);
  private sha: string | null = null;

  readonly token = signal(readToken());
  readonly hasToken = computed(() => this.token().length > 0);
  readonly items = signal<StockItem[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly dirty = signal(false);
  readonly error = signal('');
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

  async load() {
    this.loading.set(true);
    this.error.set('');
    try {
      const res = await firstValueFrom(
        this.http.get<ContentsResponse>(`${STOCK_API_URL}?ref=${STOCK_BRANCH}&t=${Date.now()}`, {
          headers: this.headers(),
          observe: 'response',
        }),
      );
      this.trackRateLimit(res);
      const body = res.body as ContentsResponse;
      this.sha = body.sha;
      this.items.set(JSON.parse(fromBase64(body.content)) as StockItem[]);
      this.dirty.set(false);
    } catch (e) {
      if (e instanceof HttpErrorResponse) this.trackRateLimit(e);
      if ((e as { status?: number }).status === 404) {
        // File not created yet: start with an empty list, the first save creates it.
        this.sha = null;
        this.items.set([]);
        this.dirty.set(false);
      } else {
        this.error.set('Could not load the stock list.');
      }
    } finally {
      this.loading.set(false);
    }
  }

  /** Changes the local list; nothing is pushed until save(). */
  update(fn: (items: StockItem[]) => StockItem[]) {
    this.items.update(fn);
    this.dirty.set(true);
  }

  /** Commits the whole list to GitHub. */
  async save() {
    this.saving.set(true);
    this.error.set('');
    try {
      const body = {
        message: 'Update shree-maa-hardware stock',
        branch: STOCK_BRANCH,
        content: toBase64(JSON.stringify(this.items(), null, 2) + '\n'),
        ...(this.sha ? { sha: this.sha } : {}),
      };
      const res = await firstValueFrom(
        this.http.put<{ content: { sha: string } }>(STOCK_API_URL, body, { headers: this.headers(), observe: 'response' }),
      );
      this.trackRateLimit(res);
      this.sha = res.body!.content.sha;
      this.dirty.set(false);
    } catch (e) {
      if (e instanceof HttpErrorResponse) this.trackRateLimit(e);
      const status = (e as { status?: number }).status;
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
