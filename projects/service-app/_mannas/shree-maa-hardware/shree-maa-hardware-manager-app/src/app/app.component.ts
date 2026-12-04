import { Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AppShellComponent, AuthService } from 'a-common-lib';

@Component({
  imports: [RouterOutlet, AppShellComponent],
  selector: 'app-root',
  styleUrl: './app.component.scss',
  templateUrl: './app.component.html',
})
export class AppComponent {
  protected readonly titleKey = 'service.shree-maa-hardware-manager.name';
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected async logout() {
    await this.auth.signOut();
    this.router.navigate(['/login-page']);
  }
}
