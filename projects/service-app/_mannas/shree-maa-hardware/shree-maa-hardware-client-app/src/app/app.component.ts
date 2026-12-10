import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppShellComponent } from 'a-common-lib';
import { ItemLayoutToggleComponent } from './item-layout-toggle';

@Component({
  imports: [RouterOutlet, AppShellComponent, ItemLayoutToggleComponent],
  selector: 'app-root',
  styleUrl: './app.component.scss',
  templateUrl: './app.component.html',
})
export class AppComponent {
  protected readonly titleKey = 'service.shree-maa-hardware-client.name';
}
