import { Injectable, inject } from '@angular/core';

import { GithubApiService } from '../../../github/github-api.service';
import { dataApiUrl } from '../../../stock/stock.config';
import { TimelineEntry } from '../timeline';

/**
 * An item's own file, items/<id>.json: only its id and timeline. Everything else about the item (names, tags,
 * color, picture, unit, prices) is in items/0_item-index.json.
 */
export interface ItemFile {
  id: string;
  timeline: TimelineEntry[];
}

/** Reads an item's own file, always fresh from GitHub (one API call per read). */
@Injectable({ providedIn: 'root' })
export class ItemFileService {
  private readonly github = inject(GithubApiService);

  /** The item's file, or null when it does not exist. */
  async get(id: string): Promise<ItemFile | null> {
    const file = await this.github.getJson<ItemFile>(dataApiUrl(`items/${encodeURIComponent(id)}.json`));
    return file?.data ?? null;
  }
}
