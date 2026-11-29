import { Component, inject } from '@angular/core';

import { StockService } from '../../stock/stock.service';
import { HeaderToolbarComponent } from './header-toolbar';
import { ItemTableComponent } from './item-table';
import { StockTableComponent } from './stock-table';

@Component({
  selector: 'app-home-page',
  imports: [HeaderToolbarComponent, ItemTableComponent, StockTableComponent],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
})
export class HomePageComponent {
  protected readonly stock = inject(StockService);

  constructor() {
    this.stock.load();
  }
}
