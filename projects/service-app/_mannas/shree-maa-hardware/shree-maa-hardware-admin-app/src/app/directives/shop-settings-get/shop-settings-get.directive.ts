import { Directive, computed, effect, input, output, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, map, of, switchMap, tap } from 'rxjs';

import { statusOf } from '../../github-services';
import { SHOP_SETTINGS_PATH, ShopSettings, ShopSettingsGetPayload } from './shop-settings-get';
import { ShopSettingsGetService } from './shop-settings-get.service';

/**
 * Reads the shop settings (settings/shop.json) fresh each time a `payload` arrives; a newer payload replaces a
 * read still running.
 *
 * Use on an <ng-container>:
 * `<ng-container appShopSettingsGet #shop="shopSettingsGet" [payload]="..." (successEvent)="..." (errorEvent)="..." />`
 */
@Directive({
  selector: '[appShopSettingsGet]',
  exportAs: 'shopSettingsGet'
})
export class ShopSettingsGetDirective {
  readonly payload = input<ShopSettingsGetPayload | null>(null);

  readonly successEvent = output<ShopSettings>();
  readonly errorEvent = output<string>();

  readonly apiProgress = computed(() => this._apiProgress());
  readonly settings = computed(() => this._settings());
  readonly error = computed(() => this._error());

  private readonly _apiProgress = signal(false);
  private readonly _settings = signal<ShopSettings | null>(null);
  private readonly _error = signal('');
  private readonly requests = new Subject<ShopSettingsGetPayload>();

  constructor(private readonly api: ShopSettingsGetService) {
    this.requests
      .pipe(
        switchMap(() => this.read()),
        takeUntilDestroyed(),
      )
      .subscribe();

    effect(() => {
      const p = this.payload();
      if (p) untracked(() => this.requests.next(p));
    });
  }

  private read() {
    this._apiProgress.set(true);
    this._error.set('');
    return this.api.getShopSettings().pipe(
      map((file) => {
        if (!file) throw new Error(`${SHOP_SETTINGS_PATH} is missing in the data repo.`);
        return file.data;
      }),
      tap((settings) => {
        this._settings.set(settings);
        this._apiProgress.set(false);
        this.successEvent.emit(settings);
      }),
      catchError((e: unknown) => {
        const status = statusOf(e);
        const message = status === 403 || status === 429
          ? `GitHub refused to read ${SHOP_SETTINGS_PATH} (HTTP ${status}): the hourly API limit is probably used up. Set the token, or try again later.`
          : e instanceof Error && !status
            ? e.message
            : `Could not read ${SHOP_SETTINGS_PATH}${status ? ` (HTTP ${status})` : ''}.`;
        this._error.set(message);
        this._apiProgress.set(false);
        this.errorEvent.emit(message);
        return of(null);
      }),
    );
  }
}
