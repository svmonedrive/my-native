import { Component } from '@angular/core';
import { serviceAppUrl } from 'a-common-lib';

import { DEFAULT_CARD, MANNAS_SERVICES, SERVICE_CARDS } from './app.content';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly cards = MANNAS_SERVICES.map((app) => {
    const card = { ...DEFAULT_CARD, ...SERVICE_CARDS[app.path] };
    const content = { ...card, title: card.title || app.path };
    return { app, content, url: serviceAppUrl(app) };
  });
  protected readonly year = new Date().getFullYear();
}
