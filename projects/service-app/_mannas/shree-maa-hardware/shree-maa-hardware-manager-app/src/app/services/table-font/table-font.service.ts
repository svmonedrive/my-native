import { computed, Injectable, signal } from '@angular/core';

/** Device storage for the manager app: one key, add sections to its object (never new keys). */
const STORAGE_KEY = 'shree_maa_hardware_manager_space';

/** Text size of the order table's rows, in px: default, limits, and how much one tap changes it. */
const DEFAULT_PX = 18;
const MIN_PX = 14;
const MAX_PX = 28;
const STEP_PX = 2;

/**
 * Text size of the order table (serving-item), changed with the A− / A+ buttons in the order dialog's
 * header and kept on the device. Only the table's rows follow it; the column headings keep their size.
 */
@Injectable({ providedIn: 'root' })
export class TableFontService {
  readonly sizePx = signal(readSize() ?? DEFAULT_PX);
  readonly canDecrease = computed(() => this.sizePx() > MIN_PX);
  readonly canIncrease = computed(() => this.sizePx() < MAX_PX);

  decrease() {
    this.set(this.sizePx() - STEP_PX);
  }

  increase() {
    this.set(this.sizePx() + STEP_PX);
  }

  private set(px: number) {
    this.sizePx.set(Math.min(MAX_PX, Math.max(MIN_PX, px)));
    saveSize(this.sizePx());
  }
}

function readSize(): number | null {
  try {
    const px = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')?.tableFontPx;
    return typeof px === 'number' && px >= MIN_PX && px <= MAX_PX ? px : null;
  } catch {
    return null;
  }
}

function saveSize(px: number) {
  try {
    const space = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    space.tableFontPx = px;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(space));
  } catch {
    // Storage full or blocked: the size lasts until the page is reloaded.
  }
}
