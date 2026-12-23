import { ViewportScroller } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { ThemeService } from 'a-common-lib';

@Component({
  imports: [RouterLink, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.component.scss',
  templateUrl: './app.component.html',
})
export class AppComponent {
  protected readonly theme = inject(ThemeService);

  constructor() {
    // The router's #anchor jump ignores scroll-margin: the same room for the fixed pills and the sticky section bar
    // as .page-section's scroll-margin-top in styles.scss (13rem on phones, 8.5rem from 760px).
    inject(ViewportScroller).setOffset(() => [0, window.innerWidth >= 760 ? 136 : 208]);
  }
}
