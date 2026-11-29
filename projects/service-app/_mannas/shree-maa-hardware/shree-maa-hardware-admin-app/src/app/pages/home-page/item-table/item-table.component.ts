import { Dialog } from '@angular/cdk/dialog';
import { CdkTableModule } from '@angular/cdk/table';
import { Component, inject } from '@angular/core';

import { openDialog } from '../../../dialogs/dialog-config';
import { ItemDetails, ItemDetailsDialogComponent, ItemDetailsService, StoredItem } from './item-details-dialog';

@Component({
  selector: 'app-item-table',
  imports: [CdkTableModule],
  templateUrl: './item-table.component.html',
  styleUrl: './item-table.component.scss',
})
export class ItemTableComponent {
  protected readonly details = inject(ItemDetailsService);

  private readonly dialog = inject(Dialog);

  protected readonly columns = ['index', 'id', 'name_en', 'name_bn', 'category', 'color', 'image', 'actions'];
  protected readonly trackById = (_: number, item: StoredItem) => item.id;

  constructor() {
    this.details.load();
  }

  protected openAddDialog() {
    const ref = openDialog<ItemDetails>(this.dialog, ItemDetailsDialogComponent, '34rem');
    ref.closed.subscribe((item) => {
      if (item) this.details.add(item);
    });
  }

  protected openEditDialog(item: StoredItem) {
    const data: ItemDetails = {
      id: item.id,
      nameEn: item.name_en,
      nameBn: item.name_bn,
      category: item.category,
      colorCode: item.color_code,
      image: item.image,
    };
    const ref = openDialog<ItemDetails>(this.dialog, ItemDetailsDialogComponent, '34rem', data);
    ref.closed.subscribe((changed) => {
      if (changed) this.details.update(changed);
    });
  }

  protected remove(item: StoredItem) {
    if (confirm(`Delete item details "${item.id}"?`)) this.details.remove(item.id);
  }
}
