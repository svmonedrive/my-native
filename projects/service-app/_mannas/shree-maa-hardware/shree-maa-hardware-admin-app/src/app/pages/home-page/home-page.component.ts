import { Component, inject } from '@angular/core';

import { StockService } from '../../stock/stock.service';
import { ItemTableComponent } from './item-table';
import { StockTableComponent } from './stock-table';

@Component({
  selector: 'app-home-page',
  imports: [ItemTableComponent, StockTableComponent],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
})
export class HomePageComponent {
  protected readonly stock = inject(StockService);

  constructor() {
    this.stock.load();
  }
}
