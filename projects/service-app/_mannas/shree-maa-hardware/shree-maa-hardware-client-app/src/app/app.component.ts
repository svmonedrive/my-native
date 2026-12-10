import { Component, DestroyRef, ElementRef, afterNextRender, inject, viewChild } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** How fast the header moves compared with the page: 0.15 = very slowly (the page covers it almost in place). */
const PARALLAX_SPEED = 0.15;

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.component.scss',
  templateUrl: './app.component.html',
})
export class AppComponent {
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly header = viewChild.required<ElementRef<HTMLElement>>('header');

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // Phones set to reduce motion keep a plain header that scrolls away with the page.
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const main = this.scroller().nativeElement;
      const header = this.header().nativeElement;
      let frame = 0;
      // Straight on the element, once per frame, outside change detection: scrolling changes no app state.
      const update = () => {
        frame = 0;
        const height = header.offsetHeight;
        const y = Math.min(main.scrollTop, height);
        // The header scrolls up y with the page; pushing it back down by the rest leaves PARALLAX_SPEED of the move.
        header.style.transform = y ? `translateY(${y * (1 - PARALLAX_SPEED)}px)` : '';
        header.style.opacity = y ? String(1 - y / height) : '';
      };
      const onScroll = () => (frame ||= requestAnimationFrame(update));
      main.addEventListener('scroll', onScroll, { passive: true });
      destroyRef.onDestroy(() => {
        main.removeEventListener('scroll', onScroll);
        cancelAnimationFrame(frame);
      });
    });
  }
}
