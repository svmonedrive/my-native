import { Component, input } from '@angular/core';

import { StoredItem } from '../../item-details-page/item-details-table/add-item-details-dialog';
import { TimelineEntry } from '../timeline';

/** The card shown over a timeline span on hover: the lot's buy date, amount and prices. */
@Component({
  selector: 'app-lot-popup',
  templateUrl: './lot-popup.component.html',
  styleUrl: './lot-popup.component.scss',
  host: { '[style.--item-color]': 'item().color_code || null' },
})
export class LotPopupComponent {
  readonly item = input.required<StoredItem>();
  readonly entry = input.required<TimelineEntry>();
}
