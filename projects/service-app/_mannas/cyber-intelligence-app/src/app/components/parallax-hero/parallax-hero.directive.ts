import { DestroyRef, Directive, ElementRef, afterNextRender, inject } from '@angular/core';

/**
 * Full-screen hero with a slow-scroll parallax under a `.sheet` (styles: `.hero-parallax` and `.sheet` in styles.scss).
 * Both animations run over the hero's own height, which CSS cannot read: it is put on the parent as `--hero-h`, so the
 * hero and the sheet beside it both see it.
 */
@Directive({
  selector: '[appParallaxHero]',
  host: { class: 'hero-parallax' },
})
export class ParallaxHeroDirective {
  constructor() {
    const hero = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const parent = hero.parentElement;
      if (!parent) return;
      const observer = new ResizeObserver(([entry]) =>
        parent.style.setProperty('--hero-h', `${entry.borderBoxSize[0].blockSize}px`),
      );
      observer.observe(hero);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }
}
