import { Injectable, signal } from '@angular/core';

/** split = left | main | right (laptop/desktop); stack = one scrolling column (phone/tablet). */
export type PanelLayout = 'split' | 'stack';

/** Device storage for the manager app: one key, add sections to its object (never new keys). */
const STORAGE_KEY = 'shree_maa_hardware_manager_space';

/**
 * Which home page layout to show. Default from the device (touch screen = stack, mouse = split);
 * the header button (`toggle()`) lets the user pick the other one, and that pick is kept on the device.
 * It never switches by itself.
 */
@Injectable({ providedIn: 'root' })
export class LayoutService {
  readonly layout = signal<PanelLayout>(readChoice() ?? deviceDefault());

  toggle() {
    this.layout.update((l) => (l === 'split' ? 'stack' : 'split'));
    saveChoice(this.layout());
  }
}

function deviceDefault(): PanelLayout {
  return matchMedia('(pointer: coarse)').matches ? 'stack' : 'split';
}

function readChoice(): PanelLayout | null {
  try {
    const view = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')?.view;
    return view === 'split' || view === 'stack' ? view : null;
  } catch {
    return null;
  }
}

function saveChoice(view: PanelLayout) {
  try {
    const space = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    space.view = view;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(space));
  } catch {
    // Storage full or blocked: the choice lasts until the page is reloaded.
  }
}
