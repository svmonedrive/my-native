import { Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import { Location } from '@angular/common';

export interface PageSection {
  id: string;
  title: string;
}

/**
 * Sections of a one-scroll page with a section panel (a week's topics, a library topic's chapters). Provided by the
 * shell that owns the panel. The page shows every section, each marked with appPageSection; this service follows
 * the scroll to know which one is being read (`active`) and scrolls to a section picked in the panel.
 */
@Injectable()
export class SectionViewService implements OnDestroy {
  readonly sections = signal<PageSection[]>([]);
  readonly active = computed(() => {
    const sections = this.sections();
    return sections.find((s) => s.id === this.activeId()) ?? sections[0];
  });

  private readonly location = inject(Location);
  private readonly activeId = signal<string | null>(null);
  private readonly elements = new Map<string, HTMLElement>();
  private following = true;

  // The section crossing a thin band at 25-35% of the screen height is the one being read.
  private readonly observer =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(
          (entries) => {
            if (!this.following) return;
            for (const entry of entries) if (entry.isIntersecting) this.activeId.set(entry.target.id);
          },
          { rootMargin: '-25% 0px -65% 0px' },
        );

  // Short last sections never reach the band: at the very bottom of the page the last one is active.
  private readonly onScroll = () => {
    if (!this.following || this.elements.size === 0) return;
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      const last = this.sections().at(-1);
      if (last) this.activeId.set(last.id);
    }
  };

  constructor() {
    window.addEventListener('scroll', this.onScroll, { passive: true });
  }

  register(id: string, element: HTMLElement): void {
    this.elements.set(id, element);
    this.observer?.observe(element);
  }

  unregister(id: string): void {
    const element = this.elements.get(id);
    if (element) this.observer?.unobserve(element);
    this.elements.delete(id);
  }

  /** Smooth-scrolls to the section and puts its id in the URL as #fragment, without following the scroll on the way. */
  scrollTo(id: string): void {
    const element = this.elements.get(id);
    if (!element) return;
    this.activeId.set(id);
    this.following = false;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    element.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    this.location.replaceState(`${this.location.path()}#${id}`);
    const resume = () => (this.following = true);
    window.addEventListener('scrollend', resume, { once: true });
    setTimeout(resume, 1200);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    window.removeEventListener('scroll', this.onScroll);
  }
}
