import { Injectable } from '@angular/core';
import { Observable, Subject, filter, map } from 'rxjs';

/** One message on the app-wide event bus: a `type` to filter on and an optional payload. */
export interface BroadcastEvent<T = unknown> {
  readonly type: string;
  readonly payload?: T;
}

/**
 * App-wide event bus: any component or service sends with `next()`, anyone listens with `on()`.
 *
 * ```ts
 * // sender (e.g. after a save)
 * inject(EventBroadcastService).next(toast('success', 'Saved.'));
 * // listener (e.g. the app component)
 * inject(EventBroadcastService).on<ToastMessage>(TOAST_EVENT)
 *   .pipe(takeUntilDestroyed())
 *   .subscribe((t) => toaster.show(t));
 * ```
 * Events are not replayed: a listener only gets what is sent after it subscribed.
 */
@Injectable({ providedIn: 'root' })
export class EventBroadcastService {
  private readonly subject = new Subject<BroadcastEvent>();

  /** Every event, of any type. */
  readonly events$: Observable<BroadcastEvent> = this.subject.asObservable();

  next<T>(event: BroadcastEvent<T>): void {
    this.subject.next(event);
  }

  /** Payloads of the events with this `type`. */
  on<T>(type: string): Observable<T> {
    return this.events$.pipe(
      filter((event) => event.type === type),
      map((event) => event.payload as T),
    );
  }
}
