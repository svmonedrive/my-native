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
- Exposes **only public signals** (read-only from outside), e.g. the data and `error`. On success it sets the
  data signals. It **always** has a public `apiProgress` signal (true while any of its API calls runs), so the
  host component can show a progress bar (user, 2026-12-12).
- Emits **output signals** on success and on failure, named `successEvent` and `errorEvent` (user,
  2026-12-12); use other names only for extra outputs beyond those two.
- Exported under a name (`exportAs`), so a template can read its signals.
- Selector is an attribute, used on an `<ng-container>`.

### 3. Component: template wiring only

- Uses the directives in its HTML, each on an `<ng-container>`:
  passes `[payload]`, binds the outputs, and reads the directive's public signals through a template
  reference (`#name="exportAsName"`).
- No API calls and no data shaping in the component class.

## Where the files go

One folder per directive under the app's `src/app/directives/`, named after the job, holding the directive and its
own service with the same name, plus an `index.ts`: e.g. Shree Maa admin
`directives/update-timeline-push/update-timeline-push.directive.ts` + `update-timeline-push.service.ts` (user,
2026-12-12). Each directive has its own service, even when two services make similar calls.
The folder also has a **meta file** named after the folder, `<folder-name>.ts` (e.g. `update-timeline-push.ts`),
holding the folder's interfaces, types and constants (payload / result types, url helpers, small pure helpers,
error classes); the directive and the service import them from it, and `index.ts` re-exports it (user,
2026-12-12).

## Directive file layout

The `@Directive` decorator has one property per line (user, 2026-12-12):

```ts
@Directive({
  selector: '[appUpdateTimelinePush]',
  exportAs: 'updateTimelinePush'
})
```

The class members always come in this order (user, 2026-12-12), groups separated by a blank line (no
heading comments):

1. **Input signal**: `payload` (and any other `input()`).
2. **Output signals**: `successEvent` and `errorEvent`.
3. **Public signals**: everything the host component reads through the template reference, always including
   `apiProgress`.
4. **Private properties**: the writable signals behind the public ones (`_name`), subjects, other state.
5. **Constructor**, injecting the service as a constructor parameter
   (`constructor(private readonly api: XService)`); its body holds the `effect`s (and the subscriptions they feed).
6. **Public methods**, if any.
7. **Private methods**.

Because the public signals come before the private ones they read, write them as
`readonly name = computed(() => this._name())`, not `this._name.asReadonly()`: class fields are set up top to
bottom, so `asReadonly()` there would read a field that does not exist yet; `computed` reads it only when used.
Reference: `directives/update-timeline-push/update-timeline-push.directive.ts` in the Shree Maa admin app.

## Comments

No small comments that only repeat a name: no group headings like `// Input signal` / `// Output signals`, no
`/** ... */` on a simple property such as `apiProgress` or `error`. Names must say what a thing is. Write a
comment only for a critical block: logic that is not obvious, a rule behind it, a trap (user, 2026-12-12).

## Sketch

```ts
// item-file.service.ts: the API call, an Observable
@Injectable({ providedIn: 'root' })
export class ItemFileService {
  private readonly http = inject(HttpClient);
  getItemFile(id: string): Observable<ItemFile> { /* http.get(...) */ }
}
```

```ts
// item-file.directive.ts: call, shape, expose signals, emit outputs
@Directive({
  selector: '[appItemFile]',
  exportAs: 'itemFile'
})
export class ItemFileDirective {
  readonly payload = input<{ id: string } | null>(null);

  readonly successEvent = output<TimelineSpan[]>();
  readonly errorEvent = output<unknown>();

  readonly apiProgress = computed(() => this._apiProgress());
  readonly spans = computed(() => this._spans());

  private readonly _apiProgress = signal(false);
  private readonly _spans = signal<TimelineSpan[]>([]);

  constructor(
    private readonly api: ItemFileService,
    private readonly destroyRef: DestroyRef,
  ) {
    effect(() => {
      const p = this.payload();
      if (!p) return;
      untracked(() => this.fetch(p.id));
    });
  }

  private fetch(id: string) {
    this._apiProgress.set(true);
    this.api.getItemFile(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (file) => {
        const spans = /* transform file.timeline into spans */;
        this._spans.set(spans);
        this._apiProgress.set(false);
        this.successEvent.emit(spans);
      },
      error: (e) => {
        this._apiProgress.set(false);
        this.errorEvent.emit(e);
      },
    });
  }
}
```

```html
<!-- component.html: only wiring -->
<ng-container appItemFile #file="itemFile" [payload]="{ id: item.id }" (errorEvent)="onError($event)" />
<lib-progress-bar [active]="file.apiProgress()" />
@if (file.apiProgress()) { … } @else { @for (span of file.spans(); track $index) { … } }
```

The sketch shows the shape, not fixed names. A payload written as an object literal in the template is a new
object on each change detection only when its values change (Angular caches literal objects in templates), so
it does not loop.

## Notes

- Today's code mostly calls `GithubApiService` (Promise based) straight from services that also hold state
  (e.g. `ItemDetailsService`). That is the old style: leave it until the user asks for a part to be converted.
- The repo's other rules still apply: separate `.ts` / `.html` / `.scss` files for components, signal forms,
  always-fresh data in the Shree Maa apps (no caching of fetched data).
