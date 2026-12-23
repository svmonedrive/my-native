import { DestroyRef, Directive, computed, effect, input, output, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Tokens, lexer } from 'marked';

import { BookChapter, BookIndexPayload } from './book-index';
import { BookIndexService } from './book-index.service';

@Directive({
  selector: '[appBookIndex]',
  exportAs: 'bookIndex'
})
export class BookIndexDirective {
  readonly payload = input<BookIndexPayload | null>(null);

  readonly successEvent = output<BookChapter[]>();
  readonly errorEvent = output<unknown>();

  readonly apiProgress = computed(() => this._apiProgress());
  readonly chapters = computed(() => this._chapters());
  readonly error = computed(() => this._error());

  private readonly _apiProgress = signal(false);
  private readonly _chapters = signal<BookChapter[]>([]);
  private readonly _error = signal(false);

  constructor(
    private readonly api: BookIndexService,
    private readonly destroyRef: DestroyRef,
  ) {
    effect(() => {
      const p = this.payload();
      untracked(() => (p ? this.fetch(p.path) : this.reset()));
    });
  }

  private fetch(path: string) {
    this._apiProgress.set(true);
    this._error.set(false);
    this.api.getBookIndex(path).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (markdown) => {
        const chapters = this.toChapters(markdown);
        this._chapters.set(chapters);
        this._apiProgress.set(false);
        this.successEvent.emit(chapters);
      },
      error: (e) => {
        this._chapters.set([]);
        this._error.set(true);
        this._apiProgress.set(false);
        this.errorEvent.emit(e);
      },
    });
  }

  private reset() {
    this._chapters.set([]);
    this._error.set(false);
  }

  /** Every table row whose first cell is a number is a chapter: | number | name | page |. */
  private toChapters(markdown: string): BookChapter[] {
    return lexer(markdown)
      .filter((token): token is Tokens.Table => token.type === 'table')
      .flatMap((table) => table.rows)
      .filter((row) => /^\d+$/.test(row[0]?.text.trim() ?? ''))
      .map((row) => ({
        number: Number(row[0].text.trim()),
        name: row[1]?.text.trim() ?? '',
        page: Number(row[2]?.text.trim()),
      }));
  }
}
