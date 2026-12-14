import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  ElementRef,
  input,
  model,
  viewChildren,
} from '@angular/core';

import { TabComponent } from './tab/tab.component';
import { TABS_HOST, TabsHost } from './tabs.token';

export type TabsVariant = 'tabs' | 'stepper';

let nextId = 0;

/**
 * Tab bar or stepper over projected `lib-tab` children.
 *
 * ```html
 * <lib-tabs variant="stepper" [linear]="true" [(selectedIndex)]="step" #steps>
 *   <lib-tab label="Details" [completed]="detailsValid()">...</lib-tab>
 *   <lib-tab label="Price">...</lib-tab>
 * </lib-tabs>
 * <button (click)="steps.previous()" [disabled]="steps.isFirst()">Back</button>
 * <button (click)="steps.next()" [disabled]="!steps.canGoNext()">Next</button>
 * ```
 *
 * In a `linear` stepper the user can always go back, but only forward
 * once the current step is `completed`.
 */
@Component({
  selector: 'lib-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tabs.component.html',
  styleUrl: './tabs.component.scss',
  providers: [{ provide: TABS_HOST, useExisting: TabsComponent }],
  host: { '[class.fill]': 'fill()', '[class.stretch]': 'stretch()' },
})
export class TabsComponent implements TabsHost {
  readonly variant = input<TabsVariant>('tabs');
  /** `true`: take the parent's full height; the header stays put and only the body scrolls. */
  readonly fill = input<boolean>(false);
  readonly linear = input<boolean>(false);
  /** `true`: the tabs share the bar's full width equally (2 tabs = 50% each). */
  readonly stretch = input<boolean>(false);
  readonly selectedIndex = model<number>(0);

  readonly tabs = contentChildren(TabComponent);
  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('tabButton');

  readonly idPrefix = `lib-tabs-${nextId++}`;

  readonly isFirst = computed(() => this.selectedIndex() <= 0);
  readonly isLast = computed(() => this.selectedIndex() >= this.tabs().length - 1);
  readonly canGoNext = computed(() => !this.isLast() && this.canSelect(this.selectedIndex() + 1));

  indexOf(tab: unknown): number {
    return this.tabs().indexOf(tab as TabComponent);
  }

  /** Stepper: a step is done when flagged `completed` or already passed. */
  isDone(index: number): boolean {
    return !!this.tabs()[index]?.completed() || index < this.selectedIndex();
  }

  canSelect(index: number): boolean {
    const tabs = this.tabs();
    const tab = tabs[index];
    if (!tab || tab.disabled()) return false;
    const current = this.selectedIndex();
    if (this.variant() !== 'stepper' || !this.linear() || index <= current) return true;
    // Linear: every step from the current one up to the target must be completed.
    for (let i = current; i < index; i++) {
      if (!tabs[i].completed()) return false;
    }
    return true;
  }

  select(index: number): void {
    if (this.canSelect(index)) this.selectedIndex.set(index);
  }

  next(): void {
    this.select(this.selectedIndex() + 1);
  }

  previous(): void {
    this.select(this.selectedIndex() - 1);
  }

  /** Arrow / Home / End keys move between headers (WAI-ARIA tabs pattern). */
  protected onKeydown(event: KeyboardEvent, index: number): void {
    const count = this.tabs().length;
    const steps: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    const step = steps[event.key];
    let target = -1;
    if (step) {
      for (let i = 1; i < count; i++) {
        const candidate = (index + step * i + count) % count;
        if (this.canSelect(candidate)) {
          target = candidate;
          break;
        }
      }
    } else if (event.key === 'Home') {
      target = this.tabs().findIndex((_, i) => this.canSelect(i));
    } else if (event.key === 'End') {
      for (let i = count - 1; i >= 0 && target < 0; i--) {
        if (this.canSelect(i)) target = i;
      }
    }
    if (target < 0) return;
    event.preventDefault();
    this.select(target);
    this.buttons()[target]?.nativeElement.focus();
  }
}
