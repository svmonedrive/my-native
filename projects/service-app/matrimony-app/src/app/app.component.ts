import { Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppShellComponent, AuthService } from 'a-common-lib';
import { UserMenuComponent } from './components/user-menu';

@Component({
  imports: [RouterOutlet, AppShellComponent, UserMenuComponent],
  selector: 'app-root',
  styleUrl: './app.component.scss',
  templateUrl: './app.component.html',
})
export class AppComponent {
  private readonly auth = inject(AuthService);

  protected readonly titleKey = 'service.matrimony.name';
  /** Signed in: the language / light-dark picker moves from the header into the user menu. */
  protected readonly signedIn = computed(() => !!this.auth.user());
}
