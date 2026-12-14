import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService, PreferencesComponent } from 'a-common-lib';

@Component({
  selector: 'app-user-menu',
  imports: [PreferencesComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'open.set(false)' },
  templateUrl: './user-menu.component.html',
  styleUrl: './user-menu.component.scss',
})
export class UserMenuComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly open = signal(false);
  /** The photo did not load (e.g. offline): fall back to the initial. */
  protected readonly photoFailed = signal(false);

  protected readonly user = computed(() => this.auth.user() ?? null);
  protected readonly name = computed(() => this.user()?.displayName ?? '');
  protected readonly email = computed(() => this.user()?.email ?? '');
  protected readonly photo = computed(() => (this.photoFailed() ? null : (this.user()?.photoURL ?? null)));
  /** Email sign-in has no name: the email's first letter then. */
  protected readonly initial = computed(() => (this.name().trim() || this.email()).charAt(0).toUpperCase());

  protected async onSignOut() {
    this.open.set(false);
    await this.auth.signOut();
    this.photoFailed.set(false);
    this.router.navigate(['/login-page']);
  }
}
