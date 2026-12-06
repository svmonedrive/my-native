import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { CdkMenuModule } from '@angular/cdk/menu';
import { Component, computed, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, min, required } from '@angular/forms/signals';

import { StockUnit } from '../../../../stock/stock-item';
import { StockService } from '../../../../stock/stock.service';
import { ItemDetailsService, StoredItem } from '../../../item-details-page/item-details-table/add-item-details-dialog';

/** What the dialog returns: the picked item (id + its English name, kept as a fallback) and the row's figures. */
export type NewItem = { itemId: string; name: string; quantity: number; unit: StockUnit; price: number; giAdded: boolean; gstAdded: boolean };

const UNITS: { value: StockUnit; label: string }[] = [
  { value: 'kg', label: 'Kgs' },
  { value: 'pc', label: 'Pcs' },
];

const emptyItem = (): NewItem => ({ itemId: '', name: '', quantity: 0, unit: 'kg', price: 0, giAdded: true, gstAdded: false });

@Component({
  selector: 'app-add-stock-item-dialog',
  imports: [CdkDrag, CdkDragHandle, CdkMenuModule, FormField, FormRoot],
  templateUrl: './add-stock-item-dialog.component.html',
  styleUrl: './add-stock-item-dialog.component.scss',
  host: { class: 'dialog-card large' },
})
export class AddStockItemDialogComponent {
  private readonly ref = inject<DialogRef<NewItem>>(DialogRef);

  private readonly data = inject<NewItem | null>(DIALOG_DATA, { optional: true });

  protected readonly details = inject(ItemDetailsService);
  private readonly stock = inject(StockService);
  /** Items already in this lot (the edited row's own item stays selectable). */
  protected readonly taken = computed(() => new Set(this.stock.items().map((i) => i.itemId).filter((id) => id && id !== this.data?.itemId)));
  /** Label of the picked item: its current English name, else the row's saved name (item not found). */
  protected readonly pickedName = computed(() => {
    const m = this.model();
    return this.details.find(m.itemId)?.name_en ?? m.name;
  });
  protected readonly units = UNITS;
  protected readonly yesNo = [
    { value: true, label: 'Yes' },
    { value: false, label: 'No' },
  ];
  protected readonly editing = !!this.data;
  protected readonly model = signal<NewItem>(this.data ? { ...this.data, unit: this.data.unit === 'kg' ? 'kg' : 'pc', giAdded: !!this.data.giAdded, gstAdded: !!this.data.gstAdded } : emptyItem());
  protected readonly f = form(
    this.model,
    (p) => {
      required(p.itemId, { message: 'Pick an item.' });
      min(p.quantity, 0, { message: 'Quantity cannot be negative.' });
      min(p.price, 0, { message: 'Price cannot be negative.' });
    },
    {
      submission: {
        action: async () => {
          this.ref.close(this.model());
        },
      },
    },
  );

  constructor() {
    this.details.ensureLoaded();
  }

  protected selectItem(item: StoredItem) {
    this.model.update((m) => ({ ...m, itemId: item.id, name: item.name_en }));
  }

  protected setUnit(unit: StockUnit) {
    this.model.update((m) => ({ ...m, unit }));
  }

  protected setGiAdded(giAdded: boolean) {
    this.model.update((m) => ({ ...m, giAdded }));
  }

  protected toggleGiAdded() {
    this.setGiAdded(!this.model().giAdded);
  }

  protected setGstAdded(gstAdded: boolean) {
    this.model.update((m) => ({ ...m, gstAdded }));
  }

  protected toggleGstAdded() {
    this.setGstAdded(!this.model().gstAdded);
  }

  protected toggleUnit() {
    this.setUnit(this.model().unit === 'kg' ? 'pc' : 'kg');
  }

  protected cancel() {
    this.ref.close();
  }
}
