import { Injectable } from '@angular/core';

/** One localStorage key holds everything this app keeps on the device. */
const SPACE_KEY = 'shree_maa_hardware_space';

export interface SavedContact {
  name: string;
  mobile: string;
}

/** Shape of `localStorage["shree_maa_hardware_space"]`. Add new sections here. */
export interface LocalSpace {
  contact?: SavedContact;
}

/**
 * The app's namespace in localStorage: `{ "contact": { "name": "", "mobile": "" } }`.
 * Storage can be missing or blocked (private mode), so every read and write is guarded and failures are ignored.
 */
@Injectable({ providedIn: 'root' })
export class LocalStoreService {
  getContact(): SavedContact | null {
    const c = this.read().contact;
    return c && typeof c.name === 'string' && typeof c.mobile === 'string' ? c : null;
  }

  setContact(contact: SavedContact) {
    this.write({ ...this.read(), contact });
  }

  private read(): LocalSpace {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(SPACE_KEY) ?? '{}');
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as LocalSpace) : {};
    } catch {
      return {};
    }
  }

  private write(space: LocalSpace) {
    try {
      localStorage.setItem(SPACE_KEY, JSON.stringify(space));
    } catch {
      /* storage unavailable: the customer just types the details again next time */
    }
  }
}
