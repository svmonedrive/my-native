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
    // The router's #anchor jump ignores scroll-margin: the same room for the fixed pills (and on phones the sticky
    // section chip row) as .page-section's scroll-margin-top in styles.scss.
    inject(ViewportScroller).setOffset(() => [0, window.innerWidth >= 760 ? 72 : 136]);
  }
}
