import { Directive, computed, effect, input, output, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, concatMap, map, of, switchMap, tap } from 'rxjs';

import { saveErrorMessage } from '../../github/github-api.service';
import { ItemFile } from '../../pages/dashboard-page/item-file-dialog';
import { TimelineEntry } from '../../pages/dashboard-page/timeline';
import { UpdateTimelinePushPayload, UpdateTimelinePushResult, byBuyDate } from './update-timeline-push';
import { UpdateTimelinePushService } from './update-timeline-push.service';

/**
 * Adds a lot to an item's timeline (items/<id>.json) each time a `payload` arrives. The buyDate identifies the
 * lot: a timeline entry with the same buyDate is replaced (pushing a lot again updates it, keeping its sellStory
 * and, unless the new entry has one, its oldStockAmount), else the entry is added; the timeline is kept oldest first. A missing item file is created as `{ id, timeline }`.
 * The file is read fresh before every write. Payloads are written one after another, never at the same time.
 *
 * Use on an <ng-container>:
 * `<ng-container appUpdateTimelinePush #push="updateTimelinePush" [payload]="..." (successEvent)="..." (errorEvent)="..." />`
 */
@Directive({
  selector: '[appUpdateTimelinePush]',
  exportAs: 'updateTimelinePush'
})
export class UpdateTimelinePushDirective {
  readonly payload = input<UpdateTimelinePushPayload | null>(null);

  readonly successEvent = output<UpdateTimelinePushResult>();
  readonly errorEvent = output<string>();

  readonly apiProgress = computed(() => this._apiProgress());
  readonly timeline = computed(() => this._timeline());
  readonly error = computed(() => this._error());

  private readonly _apiProgress = signal(false);
  private readonly _timeline = signal<TimelineEntry[] | null>(null);
  private readonly _error = signal('');
  private readonly queue = new Subject<UpdateTimelinePushPayload>();

  constructor(private readonly api: UpdateTimelinePushService) {
    this.queue
      .pipe(
        concatMap((p) => this.push(p)),
        takeUntilDestroyed(),
      )
      .subscribe();

    effect(() => {
      const p = this.payload();
      if (p) untracked(() => this.queue.next(p));
    });
  }

  private push(p: UpdateTimelinePushPayload) {
    this._apiProgress.set(true);
    this._error.set('');
    return this.api.getItemFile(p.itemId).pipe(
      map((file) => {
        const timeline = file?.data.timeline ?? [];
        // Pushing a lot again must not lose what was added to it since: its sales, and an old stock typed in.
        const old = timeline.find((e) => e.buyDate === p.entry.buyDate);
        const entry: TimelineEntry = old
          ? { ...p.entry, oldStockAmount: p.entry.oldStockAmount || old.oldStockAmount, sellStory: old.sellStory ?? [] }
          : p.entry;
        const others = timeline.filter((e) => e.buyDate !== p.entry.buyDate);
        const next: ItemFile = { id: p.itemId, timeline: [...others, entry].sort(byBuyDate) };
        return { entry, next, sha: file?.sha ?? null };
      }),
      switchMap(({ entry, next, sha }) =>
        this.api
          .putItemFile(next, `Push lot ${p.entry.buyDate} to ${p.itemId} timeline`, sha)
          .pipe(map((res) => ({ itemId: p.itemId, entry, timeline: next.timeline, commitUrl: res.commitUrl }))),
      ),
      tap((result) => {
        this._timeline.set(result.timeline);
        this._apiProgress.set(false);
        this.successEvent.emit(result);
      }),
      catchError((e) => {
        const message = saveErrorMessage(e, `Could not push the lot ${p.entry.buyDate} to ${p.itemId}.`);
        this._error.set(message);
        this._apiProgress.set(false);
        this.errorEvent.emit(message);
        return of(null);
      }),
    );
  }
}
