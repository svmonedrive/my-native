import { computed, Injectable, signal } from '@angular/core';
import {
  STORAGE_KEY,
  TABLE_FONT_DEFAULT_PX,
  TABLE_FONT_MAX_PX,
  TABLE_FONT_MIN_PX,
  TABLE_FONT_STEP_PX,
} from '../../pages/home-page/home-page';

/**
 * Text size of the order table (order-details), changed with the A− / A+ buttons in the order dialog's
 * header and kept on the device. Only the table's rows follow it; the column headings keep their size.
 */
@Injectable({ providedIn: 'root' })
export class TableFontService {
  readonly sizePx = signal(readSize() ?? TABLE_FONT_DEFAULT_PX);
  readonly canDecrease = computed(() => this.sizePx() > TABLE_FONT_MIN_PX);
  readonly canIncrease = computed(() => this.sizePx() < TABLE_FONT_MAX_PX);

  decrease() {
    this.set(this.sizePx() - TABLE_FONT_STEP_PX);
  }

  increase() {
    this.set(this.sizePx() + TABLE_FONT_STEP_PX);
  }

  private set(px: number) {
    this.sizePx.set(Math.min(TABLE_FONT_MAX_PX, Math.max(TABLE_FONT_MIN_PX, px)));
    saveSize(this.sizePx());
  }
}

function readSize(): number | null {
  try {
    const px = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')?.tableFontPx;
    return typeof px === 'number' && px >= TABLE_FONT_MIN_PX && px <= TABLE_FONT_MAX_PX ? px : null;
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
