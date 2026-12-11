import { Injectable, signal } from '@angular/core';

/**
 * Upload mode, switched with the Upload toggle in the ⋮ menu: while it is on, every completed order in the
 * timeline shows an upload button. Lasts until the page is reloaded.
 */
@Injectable({ providedIn: 'root' })
export class UploadModeService {
  readonly on = signal(false);

  toggle() {
    this.on.update((on) => !on);
  }
}
