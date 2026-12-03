import { Component, DestroyRef, ElementRef, inject, input, signal } from '@angular/core';
import { PanelLayout } from '../../../services/layout';

/** start = left panel, end = right panel. */
type Side = 'start' | 'end';

interface PanelSizes {
  start: number;
  end: number;
}

/** Device storage for the manager app: one key, add sections to this type (never new keys). */
const STORAGE_KEY = 'shree_maa_hardware_manager_space';
const DEFAULT_SIZES: PanelSizes = { start: 260, end: 320 };
const MIN_SIDE = 160;
const MIN_MAIN = 280;
/** Must match the gutter tracks in the .scss; 16px so a finger can grab it. */
const GUTTER = 16;
const KEY_STEP = 16;

/**
 * Page layout of the manager home page; the caller picks it, it never switches by itself.
 *
 * split: left | main | right. Drag a gutter (or focus it and use the arrow keys, Shift = bigger steps)
 * to resize; double-click a gutter to reset that side. The main panel takes what is left.
 * Side widths are kept on the device.
 *   <app-panel-layout layout="split">
 *     <div panelStart>...</div> <div panelMain>...</div> <div panelEnd>...</div>
 *   </app-panel-layout>
 *
 * stack: one full-height scrolling column holding the default content.
 *   <app-panel-layout layout="stack"> ... </app-panel-layout>
 */
@Component({
  selector: 'app-panel-layout',
  templateUrl: './panel-layout.component.html',
  styleUrl: './panel-layout.component.scss',
  host: {
    '[class.stack]': "layout() === 'stack'",
    '[class.dragging]': 'dragging() !== null',
    '[style.--start-size]': "sizes().start + 'px'",
    '[style.--end-size]': "sizes().end + 'px'",
  },
})
export class PanelLayoutComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly layout = input<PanelLayout>('split');

  protected readonly sizes = signal<PanelSizes>(readSizes() ?? DEFAULT_SIZES);
  protected readonly dragging = signal<Side | null>(null);

  protected readonly minSide = MIN_SIDE;
  private startX = 0;
  private startSize = 0;

  constructor() {
    // Keeps the main panel at its minimum width when the window gets narrower.
    const observer = new ResizeObserver(() => {
      if (this.layout() !== 'split') return;
      this.setSize('start', this.sizes().start);
      this.setSize('end', this.sizes().end);
    });
    observer.observe(this.host.nativeElement);
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  protected startDrag(event: PointerEvent, side: Side) {
    if (event.button !== 0) return;
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
    this.startX = event.clientX;
    this.startSize = this.sizes()[side];
    this.dragging.set(side);
    event.preventDefault();
  }

  protected drag(event: PointerEvent) {
    const side = this.dragging();
    if (!side) return;
    const delta = event.clientX - this.startX;
    this.setSize(side, this.startSize + (side === 'start' ? delta : -delta));
  }

  protected endDrag(event: PointerEvent) {
    if (!this.dragging()) return;
    (event.target as HTMLElement).releasePointerCapture(event.pointerId);
    this.dragging.set(null);
    this.save();
  }

  /** Arrow keys move the focused gutter, like dragging it. */
  protected nudge(event: KeyboardEvent, side: Side) {
    const dir = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    if (!dir) return;
    event.preventDefault();
    const step = event.shiftKey ? KEY_STEP * 4 : KEY_STEP;
    this.setSize(side, this.sizes()[side] + (side === 'start' ? dir : -dir) * step);
    this.save();
  }

  protected reset(side: Side) {
    this.setSize(side, DEFAULT_SIZES[side]);
    this.save();
  }

  protected max(side: Side): number {
    const other = this.sizes()[side === 'start' ? 'end' : 'start'];
    return Math.max(MIN_SIDE, this.host.nativeElement.clientWidth - other - MIN_MAIN - 2 * GUTTER);
  }

  private setSize(side: Side, px: number) {
    const size = Math.round(Math.min(Math.max(px, MIN_SIDE), this.max(side)));
    this.sizes.update((s) => ({ ...s, [side]: size }));
  }

  private save() {
    try {
      const space = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
      space.layout = { split: this.sizes() };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(space));
    } catch {
      // Storage full or blocked: the sizes just are not remembered.
    }
  }
}

function readSizes(): PanelSizes | null {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')?.layout?.split;
    return typeof s?.start === 'number' && typeof s?.end === 'number' ? s : null;
  } catch {
    return null;
  }
}
