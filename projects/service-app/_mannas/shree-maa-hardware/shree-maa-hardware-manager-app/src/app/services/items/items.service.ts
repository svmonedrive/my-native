import { Injectable, computed, inject, signal } from '@angular/core';
import { I18nService } from 'a-common-lib';
import { GithubTokenService } from '../github-token';
import { CatalogItem, ITEM_INDEX_URL, PriceType } from '../../pages/home-page/home-page';

/** GitHub API calls left this hour (no token: 60 an hour per IP; with one: 5,000), as the last answer said. */
export interface ApiLimit {
  remaining: number;
  limit: number;
  /** When the count starts again from `limit`. */
  resetAt: Date;
}

/**
 * The shop's item list (items/0_item-index.json): the item chips of the create-order and add-item dialogs, and the
 * wholesale / retail prices of the order table.
 */
@Injectable({ providedIn: 'root' })
export class ItemsService {
  private readonly i18n = inject(I18nService);
  private readonly github = inject(GithubTokenService);

  /** Items in file order. */
  readonly items = signal<CatalogItem[]>([]);
  /** Items by id. */
  readonly byId = computed(() => new Map(this.items().map((i) => [i.id, i])));
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  /** From the last answer's X-RateLimit headers (shown in the ⋮ menu); null until the first load. */
  readonly apiLimit = signal<ApiLimit | null>(null);
  private loaded = false;

  /** Loads once per app start; `force` reloads (e.g. "Try again"). */
  async load(force = false) {
    if ((this.loaded && !force) || this.loading()) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      // raw: the file itself, not the JSON wrapper with base64 content. no-store: the API's answer may be cached
      // for 60 s, and a reload must get the newest prices. The token (⋮ → Token), when saved, raises the limit.
      const headers: Record<string, string> = { Accept: 'application/vnd.github.raw+json' };
      const token = this.github.token();
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch(ITEM_INDEX_URL, { headers, cache: 'no-store' });
      const limit = readApiLimit(res.headers);
      if (limit) this.apiLimit.set(limit);
      if (res.status === 401) throw new Error('GitHub refused the token: change or remove it in ⋮ → Token');
      if (limit?.remaining === 0 || res.status === 429) {
        throw new Error(`GitHub limit reached (${limit?.limit ?? 60} an hour), try again later`);
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw: unknown = await res.json();
      this.items.set(Array.isArray(raw) ? (raw as CatalogItem[]) : []);
      this.loaded = true;
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.loading.set(false);
    }
  }

  /** Tracked: the item's wholesale or retail price; null while the list is not loaded, or the price is not set (0). */
  priceOf(id: string, type: PriceType): number | null {
    const item = this.byId().get(id);
    const price = type === 'retail' ? item?.retailPrice : item?.wholesalePrice;
    return typeof price === 'number' && Number.isFinite(price) && price > 0 ? price : null;
  }

  /** Bengali name when the app is in Bengali, English otherwise. */
  nameOf(item: CatalogItem): string {
    return (this.i18n.lang() === 'bn' && item.name_bn) || item.name_en;
  }
}

/** GitHub's X-RateLimit-* headers (CORS lets the app read them); null when missing. */
function readApiLimit(headers: Headers): ApiLimit | null {
  const remaining = Number(headers.get('x-ratelimit-remaining'));
  const limit = Number(headers.get('x-ratelimit-limit'));
  const reset = Number(headers.get('x-ratelimit-reset'));
  if (!headers.has('x-ratelimit-limit') || ![remaining, limit, reset].every(Number.isFinite)) return null;
  return { remaining, limit, resetAt: new Date(reset * 1000) };
}
