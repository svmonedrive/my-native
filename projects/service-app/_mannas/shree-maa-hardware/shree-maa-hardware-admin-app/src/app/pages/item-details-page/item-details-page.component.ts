import { Component } from '@angular/core';

import { ItemDetailsTableComponent } from './item-details-table';

@Component({
  selector: 'app-item-details-page',
  imports: [ItemDetailsTableComponent],
  templateUrl: './item-details-page.component.html',
  styleUrl: './item-details-page.component.scss',
})
export class ItemDetailsPageComponent {}
