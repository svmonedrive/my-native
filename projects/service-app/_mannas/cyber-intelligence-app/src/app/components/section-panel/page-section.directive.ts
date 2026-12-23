import { DestroyRef, Directive, ElementRef, afterNextRender, inject, input } from '@angular/core';
import { SectionViewService } from './section-view.service';

/** Marks one section of a one-scroll page: gives it its id and lets the section panel follow and reach it. */
@Directive({
  selector: '[appPageSection]',
  host: { class: 'page-section', '[id]': 'appPageSection()' },
})
export class PageSectionDirective {
  readonly appPageSection = input.required<string>();

  constructor() {
    const view = inject(SectionViewService);
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => view.register(this.appPageSection(), element));
    inject(DestroyRef).onDestroy(() => view.unregister(this.appPageSection()));
  }
}
