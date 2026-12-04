import { Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService } from 'a-common-lib';
import { AppMenuComponent } from './app-menu';

@Component({
  imports: [RouterOutlet, AppMenuComponent],
  selector: 'app-root',
  styleUrl: './app.component.scss',
  templateUrl: './app.component.html',
})
export class AppComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected async logout() {
    await this.auth.signOut();
    this.router.navigate(['/login-page']);
  }
}
