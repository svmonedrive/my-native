import { Dialog } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';

import { openDialog } from '../../dialog-config';
import { ItemDetailsService, StoredItem, imageSrc } from '../item-details-page/item-details-table/add-item-details-dialog';
import { ItemFileDialogComponent } from './item-file-dialog';

/**
 * One card per item, from items/0_item-index.json (one API call, shared with the Item details tab).
 * A card's own file, items/<id>.json, is read only when the card is opened.
 */
@Component({
  selector: 'app-dashboard-page',
  templateUrl: './dashboard-page.component.html',
  styleUrl: './dashboard-page.component.scss',
})
export class DashboardPageComponent {
  protected readonly details = inject(ItemDetailsService);
  private readonly dialog = inject(Dialog);
  protected readonly imageSrc = imageSrc;

  constructor() {
    this.details.ensureLoaded();
  }

  protected open(item: StoredItem) {
    openDialog(this.dialog, ItemFileDialogComponent, '32rem', item);
  }
}
