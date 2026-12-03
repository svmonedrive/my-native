import { Component, DestroyRef, ElementRef, inject, signal } from '@angular/core';

/** start = left or top panel, end = right or bottom panel. */
type Side = 'start' | 'end';
type Orientation = 'horizontal' | 'vertical';

interface PanelSizes {
  start: number;
  end: number;
}

interface Limits {
  side: number;
  main: number;
}

/** Device storage for the manager app: one key, add sections to this type (never new keys). */
const STORAGE_KEY = 'shree_maa_hardware_manager_space';
const DEFAULT_SIZES: Record<Orientation, PanelSizes> = {
  horizontal: { start: 260, end: 320 },
  vertical: { start: 140, end: 180 },
};
const LIMITS: Record<Orientation, Limits> = {
  horizontal: { side: 160, main: 280 },
  vertical: { side: 80, main: 200 },
};
/** Must match the gutter tracks in the .scss; 16px so a finger can grab it. */
const GUTTER = 16;
const KEY_STEP = 16;

/**
 * Three resizable panels that follow the shape of the space they get:
 * wider than tall (laptop, desktop) -> left | main | right;
 * taller than wide (phone, tablet upright) -> top / main / bottom.
 * Drag a gutter (or focus it and use the arrow keys, Shift = bigger steps) to resize;
 * double-click a gutter to reset that side. The main panel takes what is left.
 * Each orientation keeps its own sizes on the device.
 *
 * Usage: <app-panel-layout>
 *          <div panelStart>...</div> <div panelMain>...</div> <div panelEnd>...</div>
 *        </app-panel-layout>
 */
@Component({
  selector: 'app-panel-layout',
  templateUrl: './panel-layout.component.html',
  styleUrl: './panel-layout.component.scss',
  host: {
    '[class.vertical]': "orientation() === 'vertical'",
    '[class.dragging]': 'dragging() !== null',
    '[style.--start-size]': "sizes().start + 'px'",
    '[style.--end-size]': "sizes().end + 'px'",
  },
})
export class PanelLayoutComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly orientation = signal<Orientation>('horizontal');
  protected readonly sizes = signal<PanelSizes>(DEFAULT_SIZES.horizontal);
  protected readonly dragging = signal<Side | null>(null);

  /** Sizes per orientation, so flipping a tablet back restores what the user set. */
  private saved = readSizes();
  private startPos = 0;
  private startSize = 0;

  constructor() {
    this.sizes.set(this.saved.horizontal ?? DEFAULT_SIZES.horizontal);
    const observer = new ResizeObserver(() => this.onHostResize());
    observer.observe(this.host.nativeElement);
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  protected get vertical() {
    return this.orientation() === 'vertical';
  }

  protected startDrag(event: PointerEvent, side: Side) {
    if (event.button !== 0) return;
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
    this.startPos = this.pointerPos(event);
    this.startSize = this.sizes()[side];
    this.dragging.set(side);
    event.preventDefault();
  }

  protected drag(event: PointerEvent) {
    const side = this.dragging();
    if (!side) return;
    const delta = this.pointerPos(event) - this.startPos;
    this.setSize(side, this.startSize + (side === 'start' ? delta : -delta));
  }

  protected endDrag(event: PointerEvent) {
    if (!this.dragging()) return;
    (event.target as HTMLElement).releasePointerCapture(event.pointerId);
    this.dragging.set(null);
    this.save();
  }

  /** Arrow keys move the focused gutter, like dragging it (left/right or up/down). */
  protected nudge(event: KeyboardEvent, side: Side) {
    const [back, forward] = this.vertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
    const dir = event.key === back ? -1 : event.key === forward ? 1 : 0;
    if (!dir) return;
    event.preventDefault();
    const step = event.shiftKey ? KEY_STEP * 4 : KEY_STEP;
    this.setSize(side, this.sizes()[side] + (side === 'start' ? dir : -dir) * step);
    this.save();
  }

  protected reset(side: Side) {
    this.setSize(side, DEFAULT_SIZES[this.orientation()][side]);
    this.save();
  }

  protected min(): number {
    return LIMITS[this.orientation()].side;
  }

  protected max(side: Side): number {
    const { side: minSide, main: minMain } = LIMITS[this.orientation()];
    const other = this.sizes()[side === 'start' ? 'end' : 'start'];
    return Math.max(minSide, this.hostLength() - other - minMain - 2 * GUTTER);
  }

  /** Picks the orientation from the host's shape, then keeps the main panel at its minimum. */
  private onHostResize() {
    const { clientWidth, clientHeight } = this.host.nativeElement;
    if (!clientWidth || !clientHeight) return;
    const next: Orientation = clientHeight > clientWidth ? 'vertical' : 'horizontal';
    if (next !== this.orientation()) {
      this.dragging.set(null);
      this.orientation.set(next);
      this.sizes.set(this.saved[next] ?? DEFAULT_SIZES[next]);
    }
    this.setSize('start', this.sizes().start);
    this.setSize('end', this.sizes().end);
  }

  private pointerPos(event: PointerEvent) {
    return this.vertical ? event.clientY : event.clientX;
  }

  private hostLength() {
    const el = this.host.nativeElement;
    return this.vertical ? el.clientHeight : el.clientWidth;
  }

  private setSize(side: Side, px: number) {
    const size = Math.round(Math.min(Math.max(px, this.min()), this.max(side)));
    this.sizes.update((s) => ({ ...s, [side]: size }));
  }

  private save() {
    this.saved = { ...this.saved, [this.orientation()]: this.sizes() };
    try {
      const space = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
      space.layout = this.saved;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(space));
    } catch {
      // Storage full or blocked: the sizes just are not remembered.
    }
  }
}

function readSizes(): Partial<Record<Orientation, PanelSizes>> {
  try {
    const layout = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')?.layout ?? {};
    const pick = (s: unknown): PanelSizes | undefined => {
      const v = s as PanelSizes | undefined;
      return typeof v?.start === 'number' && typeof v?.end === 'number' ? v : undefined;
    };
    return { horizontal: pick(layout.horizontal), vertical: pick(layout.vertical) };
  } catch {
    return {};
  }
}
