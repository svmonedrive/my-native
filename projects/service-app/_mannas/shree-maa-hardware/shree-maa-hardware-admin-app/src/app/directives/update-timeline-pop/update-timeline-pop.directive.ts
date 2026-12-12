import { Directive, computed, effect, input, output, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, concatMap, map, of, switchMap, tap, throwError } from 'rxjs';

import { saveErrorMessage } from '../../github/github-api.service';
import { ItemFile } from '../../pages/dashboard-page/item-file-dialog';
import { TimelineEntry } from '../../pages/dashboard-page/timeline';
import { NothingToPopError, UpdateTimelinePopPayload, UpdateTimelinePopResult } from './update-timeline-pop';
import { UpdateTimelinePopService } from './update-timeline-pop.service';

/**
 * Removes a lot from an item's timeline (items/<id>.json) each time a `payload` arrives: every entry with the
 * payload's buyDate goes. Fails (nothing written) when the item file or the lot is not there.
 * The file is read fresh before every write. Payloads are written one after another, never at the same time.
 *
 * Use on an <ng-container>:
 * `<ng-container appUpdateTimelinePop #pop="updateTimelinePop" [payload]="..." (successEvent)="..." (errorEvent)="..." />`
 */
@Directive({
  selector: '[appUpdateTimelinePop]',
  exportAs: 'updateTimelinePop'
})
export class UpdateTimelinePopDirective {
  readonly payload = input<UpdateTimelinePopPayload | null>(null);

  readonly successEvent = output<UpdateTimelinePopResult>();
  readonly errorEvent = output<string>();

  readonly apiProgress = computed(() => this._apiProgress());
  readonly timeline = computed(() => this._timeline());
  readonly error = computed(() => this._error());

  private readonly _apiProgress = signal(false);
  private readonly _timeline = signal<TimelineEntry[] | null>(null);
  private readonly _error = signal('');
  private readonly queue = new Subject<UpdateTimelinePopPayload>();

  constructor(private readonly api: UpdateTimelinePopService) {
    this.queue
      .pipe(
        concatMap((p) => this.pop(p)),
        takeUntilDestroyed(),
      )
      .subscribe();

    effect(() => {
      const p = this.payload();
      if (p) untracked(() => this.queue.next(p));
    });
  }

  private pop(p: UpdateTimelinePopPayload) {
    this._apiProgress.set(true);
    this._error.set('');
    return this.api.getItemFile(p.itemId).pipe(
      switchMap((file) => {
        if (!file) return throwError(() => new NothingToPopError(`${p.itemId} has no item file.`));
        const timeline = file.data.timeline ?? [];
        const kept = timeline.filter((e) => e.buyDate !== p.buyDate);
        if (kept.length === timeline.length) return throwError(() => new NothingToPopError(`${p.itemId} has no lot ${p.buyDate}.`));
        const next: ItemFile = { id: p.itemId, timeline: kept };
        return this.api
          .putItemFile(next, `Pop lot ${p.buyDate} from ${p.itemId} timeline`, file.sha)
          .pipe(map((res) => ({ itemId: p.itemId, timeline: kept, commitUrl: res.commitUrl })));
      }),
      tap((result) => {
        this._timeline.set(result.timeline);
        this._apiProgress.set(false);
        this.successEvent.emit(result);
      }),
      catchError((e) => {
        const message =
          e instanceof NothingToPopError ? e.message : saveErrorMessage(e, `Could not pop the lot ${p.buyDate} from ${p.itemId}.`);
        this._error.set(message);
        this._apiProgress.set(false);
        this.errorEvent.emit(message);
        return of(null);
      }),
    );
  }
}
