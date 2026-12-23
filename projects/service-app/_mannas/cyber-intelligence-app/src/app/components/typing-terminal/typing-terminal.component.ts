import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';

/** A `>` prompt line that types the given phrases one after another, every `intervalMs`. */
@Component({
  selector: 'app-typing-terminal',
  templateUrl: './typing-terminal.component.html',
  styleUrl: './typing-terminal.component.scss',
  host: { class: 'glass' },
})
export class TypingTerminalComponent {
  readonly phrases = input.required<readonly string[]>();
  readonly intervalMs = input(3500);

  private readonly tick = signal(0);
  protected readonly phrase = computed(() => {
    const list = this.phrases();
    return list.length ? list[this.tick() % list.length] : '';
  });

  constructor() {
    // Read once at start: the interval does not change while the component lives.
    const timer = setInterval(() => this.tick.update((i) => i + 1), this.intervalMs());
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
