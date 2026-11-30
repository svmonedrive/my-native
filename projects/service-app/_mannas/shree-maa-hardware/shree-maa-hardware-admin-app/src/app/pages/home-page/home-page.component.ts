import { Component, inject } from '@angular/core';
import { AccordionComponent } from 'a-common-lib';

import { SaveStatusService } from '../../github/save-status.service';
import { StockService } from '../../stock/stock.service';
import { ManageLotComponent } from './manage-lot';
import { ItemDetailsTableComponent } from './item-details-table';
import { StockTableComponent } from './stock-table';

@Component({
  selector: 'app-home-page',
  imports: [AccordionComponent, ManageLotComponent, ItemDetailsTableComponent, StockTableComponent],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
})
export class HomePageComponent {
  protected readonly stock = inject(StockService);
  protected readonly status = inject(SaveStatusService);

  constructor() {
    this.stock.load();
  }
}
