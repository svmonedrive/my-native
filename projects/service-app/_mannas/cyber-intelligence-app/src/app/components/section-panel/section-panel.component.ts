import { Component, inject, input } from '@angular/core';
import { SectionViewService } from './section-view.service';

/** Numbered list of the page's sections; a chip row on phones, a sticky panel on the left from 760px. */
@Component({
  selector: 'app-section-panel',
  templateUrl: './section-panel.component.html',
  styleUrl: './section-panel.component.scss',
  host: { class: 'glass', role: 'navigation', '[attr.aria-label]': 'label()' },
})
export class SectionPanelComponent {
  readonly label = input('Topics');
  /** Scrolled back into view when a section is picked from far down a long one. */
  readonly content = input<HTMLElement>();

  protected readonly view = inject(SectionViewService);

  protected pick(id: string): void {
    this.view.selectedId.set(id);
    const box = this.content();
    if (box && box.getBoundingClientRect().top < 0) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
