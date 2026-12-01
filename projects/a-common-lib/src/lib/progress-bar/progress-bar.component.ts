import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Thin indeterminate progress bar (Material-like) for a running request.
 *
 * It is absolutely positioned on the bottom edge of its nearest positioned ancestor and
 * takes no space, so it can sit on a border, e.g. a sticky table header:
 *
 * ```html
 * <th>#<lib-progress-bar [active]="loading()" /></th>
 * ```
 * ```scss
 * tr[cdk-header-row] { position: sticky; top: 0; z-index: 1; }  // anchor: the bar spans the whole header
 * ```
 * Make the header row sticky, not the `thead`: with CDK table the `<thead>` comes from CDK's own
 * template, so a component's scoped styles never reach it and the bar would anchor to the page.
 */
@Component({
  selector: 'lib-progress-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './progress-bar.component.html',
  styleUrl: './progress-bar.component.scss',
  host: {
    '[class.active]': 'active()',
    '[attr.role]': "active() ? 'progressbar' : null",
    '[attr.aria-label]': 'active() ? label() : null',
    '[attr.aria-hidden]': '!active()',
  },
})
export class ProgressBarComponent {
  /** Shows and animates the bar while true; fades out when false. */
  readonly active = input<boolean>(false);
  /** Accessible name announced while active. */
  readonly label = input<string>('Loading');
}
