import { Component, inject } from '@angular/core';

import { StockService } from '../../stock/stock.service';
import { ManageLotComponent } from './manage-lot';
import { StockTableComponent } from './stock-table';

@Component({
  selector: 'app-stock-details-page',
  imports: [ManageLotComponent, StockTableComponent],
  templateUrl: './stock-details-page.component.html',
  styleUrl: './stock-details-page.component.scss',
})
export class StockDetailsPageComponent {
  protected readonly stock = inject(StockService);

  constructor() {
    // Load once: coming back to this tab must not drop unsaved edits.
    if (!this.stock.lots().length && !this.stock.loading()) {
      this.stock.load();
    }
  }
}
