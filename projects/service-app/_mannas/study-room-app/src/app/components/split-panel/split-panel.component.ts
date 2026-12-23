import { Component, ElementRef, computed, inject, input, signal } from '@angular/core';

const KEY_STEP_PX = 16;
/** The main area never gets narrower than this while dragging. */
const MIN_MAIN_PX = 120;

/**
 * Two areas side by side: `[panelStart]` on the left with a draggable edge, the rest on the right.
 * Until the user drags, the left width is `min(defaultWidth, 50%)`, so it also fits a phone.
 */
@Component({
  selector: 'app-split-panel',
  templateUrl: './split-panel.component.html',
  styleUrl: './split-panel.component.scss',
})
export class SplitPanelComponent {
  readonly defaultWidth = input(260);
  readonly minWidth = input(140);
  readonly label = input('Resize panel');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly width = signal<number | null>(null);
  private dragStartX = 0;
  private dragStartWidth = 0;

  protected readonly startWidth = computed(() => {
    const w = this.width();
    return w === null ? `min(${this.defaultWidth()}px, 50%)` : `${w}px`;
  });
  protected readonly dragging = signal(false);

  protected onPointerDown(event: PointerEvent, start: HTMLElement) {
    event.preventDefault();
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
    this.dragStartX = event.clientX;
    this.dragStartWidth = start.getBoundingClientRect().width;
    this.dragging.set(true);
  }

  protected onPointerMove(event: PointerEvent) {
    if (!this.dragging()) return;
    this.width.set(this.clamp(this.dragStartWidth + event.clientX - this.dragStartX));
  }

  protected onPointerUp() {
    this.dragging.set(false);
  }

  protected onKeyDown(event: KeyboardEvent, start: HTMLElement) {
    const step = event.key === 'ArrowLeft' ? -KEY_STEP_PX : event.key === 'ArrowRight' ? KEY_STEP_PX : 0;
    if (!step) return;
    event.preventDefault();
    this.width.set(this.clamp(start.getBoundingClientRect().width + step));
  }

  private clamp(px: number) {
    const max = this.host.nativeElement.getBoundingClientRect().width - MIN_MAIN_PX;
    return Math.round(Math.max(this.minWidth(), Math.min(px, max)));
  }
}
