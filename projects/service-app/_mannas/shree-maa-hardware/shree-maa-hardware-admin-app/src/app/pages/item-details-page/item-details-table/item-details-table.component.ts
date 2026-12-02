import { Dialog } from '@angular/cdk/dialog';
import { CdkTableModule } from '@angular/cdk/table';
import { Component, computed, inject } from '@angular/core';
import { ConfirmDialogService, ProgressBarComponent } from 'a-common-lib';

import { openDialog } from '../../../dialog-config';
import { SaveStatusService } from '../../../github/save-status.service';
import { ItemDetails, AddItemDetailsDialogComponent, ItemDetailsService, StoredItem, imageSrc } from './add-item-details-dialog';

@Component({
  selector: 'app-item-details-table',
  imports: [CdkTableModule, ProgressBarComponent],
  templateUrl: './item-details-table.component.html',
  styleUrl: './item-details-table.component.scss',
})
export class ItemDetailsTableComponent {
  protected readonly details = inject(ItemDetailsService);
  private readonly status = inject(SaveStatusService);

  /** An API call is running: loading the list or saving a change. */
  protected readonly busy = computed(() => this.details.loading() || this.status.saving());

  private readonly dialog = inject(Dialog);
  private readonly confirmDialog = inject(ConfirmDialogService);

  protected readonly columns = ['index', 'id', 'name_en', 'name_bn', 'tags', 'color', 'image', 'actions'];
  protected readonly imageSrc = imageSrc;
  protected readonly trackById = (_: number, item: StoredItem) => item.id;

  constructor() {
    this.details.load();
  }

  protected openAddDialog() {
    const ref = openDialog<ItemDetails>(this.dialog, AddItemDetailsDialogComponent, '34rem');
    ref.closed.subscribe((item) => {
      if (item) this.details.add(item);
    });
  }

  protected openEditDialog(item: StoredItem) {
    const data: ItemDetails = {
      id: item.id,
      nameEn: item.name_en,
      nameBn: item.name_bn,
      tags: item.tags,
      colorCode: item.color_code,
      image: item.image,
    };
    const ref = openDialog<ItemDetails>(this.dialog, AddItemDetailsDialogComponent, '34rem', data);
    ref.closed.subscribe((changed) => {
      if (changed) this.details.update(changed);
    });
  }

  protected async remove(item: StoredItem) {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete item details',
      message: `Delete item details "${item.id}"? It is removed from GitHub straight away and cannot be undone.`,
      confirmText: 'Delete',
      danger: true,
    });
    if (confirmed) this.details.remove(item.id);
  }
}
