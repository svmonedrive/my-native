import { Injectable, signal } from '@angular/core';

/** What the page tells the user about loads and saves: error and notice texts, and whether a save is running. */
@Injectable({ providedIn: 'root' })
export class SaveStatusService {
  readonly saving = signal(false);
  readonly error = signal('');
  readonly notice = signal('');

  /** Clears the messages before a new action. */
  reset() {
    this.error.set('');
    this.notice.set('');
  }
}
