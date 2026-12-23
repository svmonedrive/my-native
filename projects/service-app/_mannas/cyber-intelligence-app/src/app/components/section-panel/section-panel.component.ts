import { Component, ElementRef, effect, inject, input, viewChild } from '@angular/core';
import { SectionViewService } from './section-view.service';

/**
 * Table of contents of a one-scroll page: a picked section is scrolled to, the one being read is highlighted.
 * A sticky bar of chips at the top; when they do not fit, the row scrolls sideways and the active chip slides into view.
 */
@Component({
  selector: 'app-section-panel',
  templateUrl: './section-panel.component.html',
  styleUrl: './section-panel.component.scss',
  host: { class: 'glass', role: 'navigation', '[attr.aria-label]': 'label()' },
})
export class SectionPanelComponent {
  readonly label = input('Topics');

  protected readonly view = inject(SectionViewService);
  private readonly list = viewChild.required<ElementRef<HTMLOListElement>>('list');

  constructor() {
    effect(() => {
      const id = this.view.active()?.id;
      const list = this.list().nativeElement;
      if (!id || list.scrollWidth <= list.clientWidth) return;
      const chip = list.querySelector<HTMLElement>(`[data-section="${id}"]`);
      if (!chip) return;
      const listBox = list.getBoundingClientRect();
      const chipBox = chip.getBoundingClientRect();
      // Only the row scrolls sideways; scrollIntoView would also move the page.
      list.scrollTo({ left: list.scrollLeft + chipBox.left - listBox.left - (listBox.width - chipBox.width) / 2, behavior: 'smooth' });
    });
  }
}
