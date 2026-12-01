import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';

import { ToastKind, ToastMessage } from './toast';

interface ActiveToast {
  readonly id: number;
  readonly kind: ToastKind;
  readonly text: string;
}

const DEFAULT_DURATION = 4000;
const ERROR_DURATION = 8000;
/** Older toasts are dropped beyond this many. */
const MAX_TOASTS = 4;

/**
 * Stack of toast messages in the bottom-right corner (bottom, full width on phones).
 * Place it once (e.g. in the app component) and call `show()`; usually fed from
 * `EventBroadcastService.on(TOAST_EVENT)`.
 */
@Component({
  selector: 'lib-toaster',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './toaster.component.html',
  styleUrl: './toaster.component.scss',
})
export class ToasterComponent {
  protected readonly toasts = signal<ActiveToast[]>([]);

  private nextId = 0;
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach((timer) => clearTimeout(timer)));
  }

  show({ kind, text, duration }: ToastMessage): void {
    const id = this.nextId++;
    this.toasts.update((list) => {
      const next = [...list, { id, kind, text }];
      next.slice(0, Math.max(0, next.length - MAX_TOASTS)).forEach((old) => this.clearTimer(old.id));
      return next.slice(-MAX_TOASTS);
    });
    const ms = duration ?? (kind === 'error' ? ERROR_DURATION : DEFAULT_DURATION);
    if (ms > 0) this.timers.set(id, setTimeout(() => this.dismiss(id), ms));
  }

  dismiss(id: number): void {
    this.clearTimer(id);
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private clearTimer(id: number): void {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
  }
}
