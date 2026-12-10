import { Injectable } from '@angular/core';

/** One localStorage key holds everything this app keeps on the device. */
const SPACE_KEY = 'shree_maa_hardware_space';

export interface SavedContact {
  name: string;
  mobile: string;
}

/** How the select-item page shows a group's items: 2 rows scrolling sideways, or a wrapping list. */
export type ItemLayout = 'rows' | 'list';

/** Shape of `localStorage["shree_maa_hardware_space"]`. Add new sections here. */
export interface LocalSpace {
  contact?: SavedContact;
  itemLayout?: ItemLayout;
}

/**
 * The app's namespace in localStorage: `{ "contact": { "name": "", "mobile": "" }, "itemLayout": "rows" }`.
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

  getItemLayout(): ItemLayout | null {
    const l = this.read().itemLayout;
    return l === 'rows' || l === 'list' ? l : null;
  }

  setItemLayout(itemLayout: ItemLayout) {
    this.write({ ...this.read(), itemLayout });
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
      /* storage unavailable: the customer types the details again (and picks the layout again) next time */
    }
  }
}
