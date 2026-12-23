import { Component, computed, signal, viewChild } from '@angular/core';
import { ProgressBarComponent, TranslatePipe } from 'a-common-lib';
import { SplitPanelComponent } from '../../components/split-panel';
import { BookIndexDirective, BookIndexPayload } from '../../directives/book-index';
import { MarkdownDocDirective, MarkdownDocPayload } from '../../directives/markdown-doc';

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
  /** The picked chapter's number; null = the book's contents. */
  protected readonly selected = signal<number | null>(null);
  protected readonly bookIndex = computed<BookIndexPayload | null>(() => {
    const path = BOOK_INDEX_PATH[this.mathClass()];
    return path ? { path } : null;
  });
  protected readonly selectedChapter = computed(() => {
    const number = this.selected();
    return number === null ? null : this.index().chapters().find((c) => c.number === number) ?? null;
  });
  /** What the right side shows: the contents, the picked chapter's file, or nothing for a chapter without one. */
  protected readonly docPayload = computed<MarkdownDocPayload | null>(() => {
    if (this.selected() === null) return this.bookIndex();
    const file = this.selectedChapter()?.file;
    return file ? { path: file } : null;
  });

  private readonly index = viewChild.required(BookIndexDirective);

  protected pickClass(value: string) {
    this.mathClass.set(value as MathClass);
    this.selected.set(null);
  }

  /** A chapter link inside the rendered contents opens that chapter here instead of the raw .md file. */
  protected onDocClick(event: MouseEvent) {
    const href = (event.target as HTMLElement).closest('a')?.getAttribute('href');
    const chapter = href ? this.index().chapters().find((c) => c.file === href) : undefined;
    if (!chapter) return;
    event.preventDefault();
    this.selected.set(chapter.number);
  }
}
