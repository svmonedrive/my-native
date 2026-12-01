import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { TABS_HOST } from '../tabs.token';

/**
 * One tab / step inside `lib-tabs`. Its content stays alive while hidden,
 * so form values typed in an earlier step are kept.
 */
@Component({
  selector: 'lib-tab',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tab.component.html',
  styleUrl: './tab.component.scss',
  host: {
    role: 'tabpanel',
    '[id]': 'panelId()',
    '[attr.aria-labelledby]': 'labelId()',
    '[hidden]': '!active()',
  },
})
export class TabComponent {
  readonly label = input.required<string>();
  readonly disabled = input<boolean>(false);
  /** Stepper only: marks the step as done. Steps before the current one count as done too. */
  readonly completed = input<boolean>(false);
  /** Stepper only: small text under the label, e.g. "Optional". */
  readonly hint = input<string>('');

  private readonly host = inject(TABS_HOST);

  readonly index = computed(() => this.host.indexOf(this));
  readonly active = computed(() => this.index() === this.host.selectedIndex());
  protected readonly panelId = computed(() => `${this.host.idPrefix}-panel-${this.index()}`);
  protected readonly labelId = computed(() => `${this.host.idPrefix}-tab-${this.index()}`);
}
