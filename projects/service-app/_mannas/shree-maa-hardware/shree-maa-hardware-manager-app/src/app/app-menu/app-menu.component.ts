import { Component, Injector, computed, inject, output, signal } from '@angular/core';
import { AuthService, PreferencesComponent } from 'a-common-lib';
import { GithubTokenService } from '../services/github-token';
import { ItemsService } from '../services/items';
import { UploadModeService } from '../services/upload-mode';

/**
 * The app has no header bar: a round 44px button floats at the top-right of the screen showing the signed-in
 * Google user's photo (their name's first letter if there is no photo or it fails to load, ⋮ if there is no
 * name either). Tapping it opens a little menu: the user's name and email, the GitHub API calls left this hour
 * (item list / prices), the light/dark + language picker with an Upload icon button beside it, Token (GitHub token dialog) and Sign out. Tapping outside, the button again or Escape closes it.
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
  private readonly items = inject(ItemsService);
  private readonly injector = inject(Injector);
  /** Token button: green with a saved token, red without. */
  protected readonly github = inject(GithubTokenService);

  protected readonly open = signal(false);
  /** The Upload toggle: off (transparent) or on (green); while on, completed orders show an upload button. */
  protected readonly uploadMode = inject(UploadModeService);
  /** The photo did not load (e.g. offline): fall back to the initial. */
  protected readonly photoFailed = signal(false);

  protected readonly name = computed(() => this.auth.user()?.displayName ?? '');
  protected readonly email = computed(() => this.auth.user()?.email ?? '');
  protected readonly photo = computed(() => (this.photoFailed() ? null : (this.auth.user()?.photoURL ?? null)));
  protected readonly initial = computed(() => this.name().trim().charAt(0).toUpperCase());

  /**
   * "58/60, reset at 12:30 PM": calls left as the last load said; once that hour is over, the full count.
   * "Not checked yet" until GitHub answered once. Read when the menu opens, so the clock is checked then.
   */
  protected apiLimitText(): string {
    const l = this.items.apiLimit();
    if (!l) return 'Not checked yet';
    if (Date.now() >= l.resetAt.getTime()) return `${l.limit}/${l.limit}`;
    const time = l.resetAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return `${l.remaining}/${l.limit}, reset at ${time}`;
  }

  /**
   * Token: the menu closes, the token dialog opens; a saved or removed token loads the item list again with it.
   * The dialog (and the CDK dialog and form code it needs) is fetched on the first tap, so it is not in the
   * app's first download.
   */
  protected async onToken() {
    this.open.set(false);
    const { openTokenDialog } = await import('./token-dialog');
    openTokenDialog(this.injector).closed.subscribe((changed) => {
      if (changed) this.items.load(true);
    });
  }

  protected onSignOut() {
    this.open.set(false);
    this.signOut.emit();
  }
}
