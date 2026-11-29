import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppShellComponent } from 'a-common-lib';

import { HeaderToolbarComponent } from './header-toolbar';

@Component({
  imports: [RouterOutlet, AppShellComponent, HeaderToolbarComponent],
  selector: 'app-root',
  styleUrl: './app.component.scss',
  templateUrl: './app.component.html',
})
export class AppComponent {
  protected readonly titleKey = 'service.shree-maa-hardware-admin.name';
}
