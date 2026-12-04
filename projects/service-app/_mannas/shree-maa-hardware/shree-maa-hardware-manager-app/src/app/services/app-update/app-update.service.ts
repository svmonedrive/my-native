import { DestroyRef, Injectable, Signal, computed, effect, inject, signal } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';

/**
 * PWA updates: the service worker downloads a new deploy in the background on app open; this reloads into it
 * instead of waiting for the next open. Pages that hold unsaved work in memory put the reload off with
 * `holdWhile` (the home page: while a dialog is open or a weight, price or Paid amount is typed).
 */
@Injectable({ providedIn: 'root' })
export class AppUpdateService {
  private readonly swUpdate = inject(SwUpdate);

  private readonly holds = signal<readonly Signal<boolean>[]>([]);
  private readonly held = computed(() => this.holds().some((busy) => busy()));
  private readonly updateReady = signal(false);

  constructor() {
    if (!this.swUpdate.isEnabled) return;

    this.swUpdate.versionUpdates
      .pipe(filter((e) => e.type === 'VERSION_READY'))
      .subscribe(() => this.updateReady.set(true));
    // The cached app is broken (e.g. its files are gone from the server): only a reload helps.
    this.swUpdate.unrecoverable.subscribe(() => document.location.reload());

    effect(() => {
      if (this.updateReady() && !this.held()) document.location.reload();
    });
  }

  /** No reload while `busy` is true; the hold ends when the caller (`destroyRef`) is destroyed. */
  holdWhile(busy: Signal<boolean>, destroyRef: DestroyRef) {
    this.holds.update((list) => [...list, busy]);
    destroyRef.onDestroy(() => this.holds.update((list) => list.filter((b) => b !== busy)));
  }
}
