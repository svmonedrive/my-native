import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

let nextId = 0;

/**
 * Collapsible panel with an animated expand/collapse.
 * Header text via `title`, or project custom header content with `<span accordion-header>`.
 * Two-way bind the state with `[(expanded)]`.
 */
@Component({
  selector: 'lib-accordion',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './accordion.component.html',
  styleUrl: './accordion.component.scss',
})
export class AccordionComponent {
  readonly title = input<string>('');
  readonly expanded = model<boolean>(false);
  readonly disabled = input<boolean>(false);

  protected readonly panelId = `lib-accordion-panel-${nextId++}`;

  protected toggle(): void {
    if (!this.disabled()) {
      this.expanded.update((v) => !v);
    }
  }
}
