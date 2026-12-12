# Coding pattern: service → directive → component

The user's chosen structure for data work (2026-12-12). **Use it for all new code.** Existing code stays as it
is: do not convert it on your own, and never in a big sweep. The user will ask for small parts to be converted,
one at a time; convert only what they name.

## The three layers

### 1. Service: the API calls only

- Holds the logic of the API call (url, headers, request body) and **returns an Observable**.
- No state, no signals, no reshaping of the data for a screen, no toasts.
- One method per call: `getX(...)`, `createX(...)`, `updateX(...)`, `deleteX(...)`.

### 2. Directive: calls the service, shapes the data, exposes signals

- Calls the service method to GET / POST / PUT / DELETE.
- Transforms the response into the structure most convenient for the template.
- Has one input signal named **`payload`**. Most calls (GET, POST, PUT) run when `payload` arrives or
  changes: an `effect` (or a reactive helper) on `payload()` makes the call. A new payload object starts a
  new call, even with the same values.
- Exposes **only public signals** (read-only from outside), e.g. the data, `loading`, `error`. On success it
  sets the data signals.
- Emits **output signals** on success and on failure (e.g. `loaded`, `saved`, `failed`).
- Exported under a name (`exportAs`), so a template can read its signals.
- Selector is an attribute, used on an `<ng-container>`.

### 3. Component: template wiring only

- Uses the directives in its HTML, each on an `<ng-container>`:
  passes `[payload]`, binds the outputs, and reads the directive's public signals through a template
  reference (`#name="exportAsName"`).
- No API calls and no data shaping in the component class.

## Sketch

```ts
// item-file.api.service.ts: the API call, an Observable
@Injectable({ providedIn: 'root' })
export class ItemFileApiService {
  private readonly http = inject(HttpClient);
  getItemFile(id: string): Observable<ItemFile> { /* http.get(...) */ }
}
```

```ts
// item-file.directive.ts: call, shape, expose signals, emit outputs
@Directive({ selector: '[appItemFile]', exportAs: 'itemFile' })
export class ItemFileDirective {
  private readonly api = inject(ItemFileApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly payload = input<{ id: string } | null>(null);
  readonly loaded = output<TimelineSpan[]>();
  readonly failed = output<unknown>();

  private readonly _spans = signal<TimelineSpan[]>([]);
  private readonly _loading = signal(false);
  readonly spans = this._spans.asReadonly();
  readonly loading = this._loading.asReadonly();

  constructor() {
    effect(() => {
      const p = this.payload();
      if (!p) return;
      untracked(() => this.fetch(p.id));
    });
  }

  private fetch(id: string) {
    this._loading.set(true);
    this.api.getItemFile(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (file) => {
        const spans = /* transform file.timeline into spans */;
        this._spans.set(spans);
        this._loading.set(false);
        this.loaded.emit(spans);
      },
      error: (e) => {
        this._loading.set(false);
        this.failed.emit(e);
      },
    });
  }
}
```

```html
<!-- component.html: only wiring -->
<ng-container appItemFile #file="itemFile" [payload]="{ id: item.id }" (failed)="onFailed($event)" />
@if (file.loading()) { … } @else { @for (span of file.spans(); track $index) { … } }
```

The sketch shows the shape, not fixed names. A payload written as an object literal in the template is a new
object on each change detection only when its values change (Angular caches literal objects in templates), so
it does not loop.

## Notes

- Today's code mostly calls `GithubApiService` (Promise based) straight from services that also hold state
  (e.g. `ItemDetailsService`). That is the old style: leave it until the user asks for a part to be converted.
- The repo's other rules still apply: separate `.ts` / `.html` / `.scss` files for components, signal forms,
  always-fresh data in the Shree Maa apps (no caching of fetched data).
