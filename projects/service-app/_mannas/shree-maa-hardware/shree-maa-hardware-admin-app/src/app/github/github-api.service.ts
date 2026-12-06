import { HttpClient, HttpErrorResponse, HttpHeaders, HttpResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { STOCK_BRANCH, TOKEN_KEY } from '../stock/stock.config';

interface ContentsResponse {
  sha: string;
  content: string;
}

/** Result of a file write: the file's new sha and the GitHub page of the commit (shows its diff). */
export interface PutResult {
  sha: string;
  commitUrl: string;
}

export interface RateLimit {
  limit: number;
  remaining: number;
  /** When the window resets. */
  resetAt: Date;
}

/** HTTP status of a failed request (undefined for other errors). */
export const statusOf = (e: unknown) => (e as { status?: number }).status;

/** Message for a failed GitHub write: a refused token gets a hint, anything else the given fallback. */
export function saveErrorMessage(e: unknown, fallback: string): string {
  return [401, 403, 404].includes(statusOf(e) ?? 0)
    ? 'GitHub refused the save: check the token (needs Contents: read and write on the data repo).'
    : fallback;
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

/**
 * Talks to the GitHub Contents API: the token (kept in this browser only), reading and writing
 * files by url, and the rate limit read from the response headers.
 */
@Injectable({ providedIn: 'root' })
export class GithubApiService {
  private readonly http = inject(HttpClient);

  readonly token = signal(readToken());
  readonly hasToken = computed(() => this.token().length > 0);
  readonly rateLimit = signal<RateLimit | null>(null);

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

  /** Reads a JSON file by its Contents API url; null when it does not exist. */
  async getJson<T>(url: string): Promise<{ sha: string; data: T } | null> {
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

  /** Writes (creates or updates) a JSON file by its Contents API url; returns the new sha and the commit's page. */
  putJson(url: string, data: unknown, message: string, sha: string | null): Promise<PutResult> {
    return this.putBase64(url, toBase64(JSON.stringify(data, null, 2) + '\n'), message, sha);
  }

  /** Writes (creates or updates) any file, given as base64, by its Contents API url; returns the new sha and the commit's page. */
  async putBase64(url: string, content: string, message: string, sha: string | null): Promise<PutResult> {
    try {
      const res = await firstValueFrom(
        this.http.put<{ content: { sha: string }; commit: { html_url: string } }>(
          url,
          { message, branch: STOCK_BRANCH, content, ...(sha ? { sha } : {}) },
          { headers: this.headers(), observe: 'response' },
        ),
      );
      this.trackRateLimit(res);
      return { sha: res.body!.content.sha, commitUrl: res.body!.commit.html_url };
    } catch (e) {
      if (e instanceof HttpErrorResponse) this.trackRateLimit(e);
      throw e;
    }
  }

  /** sha of any file by its Contents API url; null when it does not exist. */
  async getSha(url: string): Promise<string | null> {
    try {
      const res = await firstValueFrom(
        this.http.get<{ sha: string }>(`${url}?ref=${STOCK_BRANCH}&t=${Date.now()}`, { headers: this.headers(), observe: 'response' }),
      );
      this.trackRateLimit(res);
      return res.body!.sha;
    } catch (e) {
      if (e instanceof HttpErrorResponse) this.trackRateLimit(e);
      if (statusOf(e) === 404) return null;
      throw e;
    }
  }

  /** Deletes a file by its Contents API url; a file that is already gone counts as deleted. */
  async deleteFile(url: string, message: string) {
    const sha = await this.getSha(url);
    if (!sha) return;
    try {
      const res = await firstValueFrom(
        this.http.delete(url, { headers: this.headers(), body: { message, branch: STOCK_BRANCH, sha }, observe: 'response' }),
      );
      this.trackRateLimit(res);
    } catch (e) {
      if (e instanceof HttpErrorResponse) this.trackRateLimit(e);
      if (statusOf(e) === 404) return;
      throw e;
    }
  }

  private headers(): HttpHeaders {
    let h = new HttpHeaders({ Accept: 'application/vnd.github+json' });
    if (this.token()) h = h.set('Authorization', `Bearer ${this.token()}`);
    return h;
  }

  private trackRateLimit(res: HttpResponse<unknown> | HttpErrorResponse) {
    const limit = Number(res.headers.get('x-ratelimit-limit'));
    const remaining = Number(res.headers.get('x-ratelimit-remaining'));
    const reset = Number(res.headers.get('x-ratelimit-reset'));
    if (res.headers.has('x-ratelimit-limit') && Number.isFinite(limit)) {
      this.rateLimit.set({ limit, remaining, resetAt: new Date(reset * 1000) });
    }
  }
}
