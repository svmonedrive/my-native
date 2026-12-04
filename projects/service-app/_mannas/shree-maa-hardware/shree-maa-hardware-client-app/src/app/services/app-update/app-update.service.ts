import { Injectable, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { filter, map } from 'rxjs';

import { CartService } from '../cart';

/**
 * PWA updates: the service worker downloads a new deploy in the background on app open; this reloads
 * into it instead of waiting for the next open. The cart lives in memory only, so the reload waits
 * until it cannot lose anything: on select-item-page with nothing picked.
 */
@Injectable({ providedIn: 'root' })
export class AppUpdateService {
  private readonly swUpdate = inject(SwUpdate);
  private readonly cart = inject(CartService);
  private readonly router = inject(Router);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  private readonly updateReady = signal(false);

  constructor() {
    if (!this.swUpdate.isEnabled) return;

    this.swUpdate.versionUpdates
      .pipe(filter((e) => e.type === 'VERSION_READY'))
      .subscribe(() => this.updateReady.set(true));
    // The cached app is broken (e.g. its files are gone from the server): only a reload helps.
    this.swUpdate.unrecoverable.subscribe(() => document.location.reload());

    effect(() => {
      if (this.updateReady() && !this.cart.count() && this.url().startsWith('/select-item-page')) {
        document.location.reload();
      }
    });
  }
}
