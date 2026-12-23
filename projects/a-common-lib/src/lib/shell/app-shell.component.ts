import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, TemplateRef, contentChild, input } from '@angular/core';
import { TranslatePipe } from '../i18n/translate.pipe';
import { PreferencesComponent } from '../preferences/preferences.component';

/**
 * Common page frame for every app: coloured header (title + preferences) and a content slot.
 * `<lib-app-shell titleKey="app.title"> ...page... </lib-app-shell>`
 *
 * A host app can put a template named `#headerActions` inside it; it is shown at the right of the header,
 * before the preferences (hidden with `[showPreferences]="false"`): `<lib-app-shell ...><ng-template #headerActions>...</ng-template> ...page... </lib-app-shell>`.
 */
@Component({
  selector: 'lib-app-shell',
  imports: [NgTemplateOutlet, PreferencesComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss',
  host: { '[class.fill]': 'fill()', '[class.full-width]': 'fullWidth()' },
})
export class AppShellComponent {
  readonly titleKey = input.required<string>();
  /**
   * `true`: the content area does not scroll itself; it gives its child the full remaining height
   * (e.g. `<lib-tabs [fill]="true">`, whose body then scrolls). Default: the whole content area scrolls.
   */
  readonly fill = input<boolean>(false);
  /** `true`: the content area has no max width and no padding; each page sets its own (e.g. a panel flush with the screen edge). */
  readonly fullWidth = input<boolean>(false);
  /** `false`: no language / light-dark picker in the header (an app that shows it elsewhere, e.g. in a user menu). */
  readonly showPreferences = input<boolean>(true);
  /** Optional `<ng-template #headerActions>` from the host: rendered in the header, right side, before the preferences. */
  protected readonly headerTemplate = contentChild<TemplateRef<unknown>>('headerActions');
}
