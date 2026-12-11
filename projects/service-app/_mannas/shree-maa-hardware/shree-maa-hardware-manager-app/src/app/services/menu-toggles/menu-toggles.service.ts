import { Injectable, signal } from '@angular/core';

/** The ⋮ menu's toggle buttons, read by the pages they change. Last until the page is reloaded. */
@Injectable({ providedIn: 'root' })
export class MenuTogglesService {
  /** Upload mode: while on, every completed order in the timeline shows an upload button. */
  readonly upload = signal(false);
  /** The home page's "+ Create order" floating button shows (on) or is hidden (off). */
  readonly createOrder = signal(false);
}
