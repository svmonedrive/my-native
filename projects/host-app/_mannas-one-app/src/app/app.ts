import { Component } from '@angular/core';
import { resolveServiceApps, TranslatePipe } from 'a-common-lib';

@Component({
  selector: 'app-root',
  imports: [TranslatePipe],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly apps = resolveServiceApps({ host: 'mannas-one', includeShared: false });
}
