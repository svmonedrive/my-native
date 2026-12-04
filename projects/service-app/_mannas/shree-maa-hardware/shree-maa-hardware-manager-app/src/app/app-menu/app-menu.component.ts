import { Component, computed, inject, output, signal } from '@angular/core';
import { AuthService, PreferencesComponent } from 'a-common-lib';

/**
 * The app has no header bar: a round 44px button floats at the top-right of the screen showing the signed-in
 * Google user's photo (their name's first letter if there is no photo or it fails to load, ⋮ if there is no
 * name either). Tapping it opens a little menu: the user's name and email, the light/dark + language picker and
 * Sign out. Tapping outside, the button again or Escape closes it.
 */
@Component({
  selector: 'app-menu',
  imports: [PreferencesComponent],
  host: { '(document:keydown.escape)': 'open.set(false)' },
  templateUrl: './app-menu.component.html',
  styleUrl: './app-menu.component.scss',
})
export class AppMenuComponent {
  /** Sign out tapped (the menu closes first). */
  readonly signOut = output<void>();

  private readonly auth = inject(AuthService);

  protected readonly open = signal(false);
  /** The photo did not load (e.g. offline): fall back to the initial. */
  protected readonly photoFailed = signal(false);

  protected readonly name = computed(() => this.auth.user()?.displayName ?? '');
  protected readonly email = computed(() => this.auth.user()?.email ?? '');
  protected readonly photo = computed(() => (this.photoFailed() ? null : (this.auth.user()?.photoURL ?? null)));
  protected readonly initial = computed(() => this.name().trim().charAt(0).toUpperCase());

  protected onSignOut() {
    this.open.set(false);
    this.signOut.emit();
  }
}
