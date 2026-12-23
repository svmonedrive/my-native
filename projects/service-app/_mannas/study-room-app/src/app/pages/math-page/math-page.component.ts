import { Component, computed, signal } from '@angular/core';
import { ProgressBarComponent, TranslatePipe } from 'a-common-lib';
import { SplitPanelComponent } from '../../components/split-panel';
import { BookIndexDirective, BookIndexPayload } from '../../directives/book-index';
import { MarkdownDocDirective } from '../../directives/markdown-doc';

type MathClass = 'IX' | 'X' | 'XI' | 'XII';

const MATH_CLASSES: readonly MathClass[] = ['IX', 'X', 'XI', 'XII'];

/** Each class's book index in the public folder; null = no book yet. */
const BOOK_INDEX_PATH: Record<MathClass, string | null> = {
  IX: 'index.md',
  X: null,
  XI: null,
  XII: null,
};

@Component({
  selector: 'app-math-page',
  imports: [TranslatePipe, SplitPanelComponent, BookIndexDirective, MarkdownDocDirective, ProgressBarComponent],
  host: { class: 'page page-fill' },
  templateUrl: './math-page.component.html',
  styleUrl: './math-page.component.scss',
})
export class MathPageComponent {
  protected readonly classes = MATH_CLASSES;
  protected readonly mathClass = signal<MathClass>(MATH_CLASSES[0]);
  protected readonly selected = signal(0);
  protected readonly bookIndex = computed<BookIndexPayload | null>(() => {
    const path = BOOK_INDEX_PATH[this.mathClass()];
    return path ? { path } : null;
  });

  protected pickClass(value: string) {
    this.mathClass.set(value as MathClass);
    this.selected.set(0);
  }
}
