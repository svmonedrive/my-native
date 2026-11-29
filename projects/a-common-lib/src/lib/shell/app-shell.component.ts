import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, TemplateRef, contentChild, input } from '@angular/core';
import { TranslatePipe } from '../i18n/translate.pipe';
import { PreferencesComponent } from '../preferences/preferences.component';

/**
 * Common page frame for every app: coloured header (title + preferences) and a content slot.
 * `<lib-app-shell titleKey="app.title"> ...page... </lib-app-shell>`
 *
 * A host app can put a template named `#headerActions` inside it; it is shown at the right of the header,
 * before the preferences: `<lib-app-shell ...><ng-template #headerActions>...</ng-template> ...page... </lib-app-shell>`.
 */
@Component({
  selector: 'lib-app-shell',
  imports: [NgTemplateOutlet, PreferencesComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss',
})
export class AppShellComponent {
  readonly titleKey = input.required<string>();
  /** Optional `<ng-template #headerActions>` from the host: rendered in the header, right side, before the preferences. */
  protected readonly headerTemplate = contentChild<TemplateRef<unknown>>('headerActions');
}
