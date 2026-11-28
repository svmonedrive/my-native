import { Component } from '@angular/core';
import { resolveServiceApps, TranslatePipe } from 'a-common-lib';

import { DEFAULT_ACCENT, SERVICE_CARDS } from './app.content';

@Component({
  selector: 'app-root',
  imports: [TranslatePipe],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  /** Only this host's own services, no shared ones. */
  protected readonly cards = resolveServiceApps({ host: 'mannas-one', includeShared: false }).map((app) => ({
    app,
    content: SERVICE_CARDS[app.path],
    accent: SERVICE_CARDS[app.path]?.accent ?? DEFAULT_ACCENT,
  }));
  protected readonly year = new Date().getFullYear();
}
