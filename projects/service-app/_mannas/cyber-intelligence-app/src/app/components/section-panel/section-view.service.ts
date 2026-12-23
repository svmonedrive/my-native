import { Injectable, computed, signal } from '@angular/core';

export interface PageSection {
  id: string;
  title: string;
}

/**
 * Sections of a page with a section panel (a week's topics, a library topic's chapters) and the picked one.
 * Provided by the shell that owns the panel; the page it loads injects it to show the picked section. Not saved.
 */
@Injectable()
export class SectionViewService {
  readonly sections = signal<PageSection[]>([]);
  readonly selectedId = signal<string | null>(null);
  readonly selected = computed(() => {
    const sections = this.sections();
    return sections.find((s) => s.id === this.selectedId()) ?? sections[0];
  });
  readonly selectedIndex = computed(() => this.sections().indexOf(this.selected()!));
}
