import { Component, computed, signal } from '@angular/core';
import { TranslatePipe } from 'a-common-lib';
import { SplitPanelComponent } from '../../components/split-panel';

type MathClass = 'IX' | 'X' | 'XI' | 'XII';

const MATH_CLASSES: readonly MathClass[] = ['IX', 'X', 'XI', 'XII'];

/** Placeholder chapter names until the real list is given. */
const PLACEHOLDER_CHAPTERS: readonly string[] = [
  'Real Numbers',
  'Polynomials',
  'Pair of Linear Equations',
  'Quadratic Equations',
  'Arithmetic Progressions',
  'Triangles',
  'Coordinate Geometry',
  'Trigonometry',
  'Circles',
  'Areas Related to Circles',
  'Surface Areas and Volumes',
  'Statistics',
  'Probability',
  // TEST ONLY: extra rows to try the scrollbar; remove with the real chapter lists.
  ...Array.from({ length: 27 }, (_, i) => `Test chapter ${i + 14}`),
];

/** Every class still shows the placeholder list until its real chapters are given. */
const MATH_CHAPTERS: Record<MathClass, readonly string[]> = {
  IX: PLACEHOLDER_CHAPTERS,
  X: PLACEHOLDER_CHAPTERS,
  XI: PLACEHOLDER_CHAPTERS,
  XII: PLACEHOLDER_CHAPTERS,
};

@Component({
  selector: 'app-math-page',
  imports: [TranslatePipe, SplitPanelComponent],
  host: { class: 'page page-fill' },
  templateUrl: './math-page.component.html',
  styleUrl: './math-page.component.scss',
})
export class MathPageComponent {
  protected readonly classes = MATH_CLASSES;
  protected readonly mathClass = signal<MathClass>(MATH_CLASSES[0]);
  protected readonly chapters = computed(() => MATH_CHAPTERS[this.mathClass()]);
  protected readonly selected = signal(0);

  protected pickClass(value: string) {
    this.mathClass.set(value as MathClass);
    this.selected.set(0);
  }
}
