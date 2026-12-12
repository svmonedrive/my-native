import { Injectable, inject } from '@angular/core';
import { Observable, defer } from 'rxjs';

import { GithubApiService, PutResult } from '../../github/github-api.service';
import { ItemFile } from '../../pages/dashboard-page/item-file-dialog';
import { itemFileUrl } from './update-timeline-push';

/** API calls for adding a lot to an item's timeline: read the item file, write it back. Nothing else. */
@Injectable({ providedIn: 'root' })
export class UpdateTimelinePushService {
  private readonly github = inject(GithubApiService);

  /** The item file (items/<id>.json) with its sha, fresh from GitHub; null when it does not exist. */
  getItemFile(itemId: string): Observable<{ sha: string; data: ItemFile } | null> {
    return defer(() => this.github.getJson<ItemFile>(itemFileUrl(itemId)));
  }

  /** Writes the item file (creates it when `sha` is null) in one commit. */
  putItemFile(file: ItemFile, message: string, sha: string | null): Observable<PutResult> {
    return defer(() => this.github.putJson(itemFileUrl(file.id), file, message, sha));
  }
}
