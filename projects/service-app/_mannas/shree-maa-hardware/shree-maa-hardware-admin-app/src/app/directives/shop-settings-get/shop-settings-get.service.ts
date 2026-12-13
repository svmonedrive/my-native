import { Injectable, inject } from '@angular/core';
import { Observable, defer } from 'rxjs';

import { GithubApiService } from '../../github-services';
import { ShopSettings, shopSettingsApiUrl } from './shop-settings-get';

@Injectable({ providedIn: 'root' })
export class ShopSettingsGetService {
  private readonly github = inject(GithubApiService);

  /** settings/shop.json, fresh from GitHub; null when it does not exist. */
  getShopSettings(): Observable<{ sha: string; data: ShopSettings } | null> {
    return defer(() => this.github.getJson<ShopSettings>(shopSettingsApiUrl()));
  }
}
