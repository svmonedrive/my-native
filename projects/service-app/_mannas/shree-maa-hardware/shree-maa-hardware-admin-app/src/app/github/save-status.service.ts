import { Injectable, signal } from '@angular/core';

/**
 * Whether a save to GitHub is running (drives progress bars and disabled buttons).
 * Success and error messages are not kept here: they are sent as toasts on the
 * EventBroadcastService (`broadcast.next(toast('error', ...))`) and shown by the app's lib-toaster.
 */
@Injectable({ providedIn: 'root' })
export class SaveStatusService {
  readonly saving = signal(false);
}
