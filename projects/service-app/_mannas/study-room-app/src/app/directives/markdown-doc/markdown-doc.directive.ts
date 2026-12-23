import { DestroyRef, Directive, computed, effect, input, output, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { marked } from 'marked';

import { MarkdownDocPayload } from './markdown-doc';
import { MarkdownDocService } from './markdown-doc.service';

@Directive({
  selector: '[appMarkdownDoc]',
  exportAs: 'markdownDoc'
})
export class MarkdownDocDirective {
  readonly payload = input<MarkdownDocPayload | null>(null);

  readonly successEvent = output<string>();
  readonly errorEvent = output<unknown>();

  readonly apiProgress = computed(() => this._apiProgress());
  readonly html = computed(() => this._html());
  readonly error = computed(() => this._error());

  private readonly _apiProgress = signal(false);
  private readonly _html = signal('');
  private readonly _error = signal(false);

  constructor(
    private readonly api: MarkdownDocService,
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
    this.api.getMarkdown(path).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (markdown) => {
        // breaks: a single line break in the .md file is a line break on screen, as the notes are written.
        const html = marked.parse(markdown, { async: false, breaks: true });
        this._html.set(html);
        this._apiProgress.set(false);
        this.successEvent.emit(html);
      },
      error: (e) => {
        this._html.set('');
        this._error.set(true);
        this._apiProgress.set(false);
        this.errorEvent.emit(e);
      },
    });
  }

  private reset() {
    this._html.set('');
    this._error.set(false);
  }
}
