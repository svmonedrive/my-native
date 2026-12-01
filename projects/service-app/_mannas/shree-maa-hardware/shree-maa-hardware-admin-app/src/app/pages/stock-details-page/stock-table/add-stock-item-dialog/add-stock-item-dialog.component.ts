import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { CdkMenuModule } from '@angular/cdk/menu';
import { Component, computed, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, min, required } from '@angular/forms/signals';

import { StockUnit } from '../../../../stock/stock-item';
import { StockService } from '../../../../stock/stock.service';
import { ItemDetailsService } from '../../../item-details-page/item-details-table/add-item-details-dialog';

export type NewItem = { name: string; quantity: number; unit: StockUnit; price: number; giAdded: boolean };

const UNITS: { value: StockUnit; label: string }[] = [
  { value: 'kg', label: 'Kgs' },
  { value: 'pc', label: 'Pcs' },
];

const emptyItem = (): NewItem => ({ name: '', quantity: 0, unit: 'kg', price: 0, giAdded: true });

@Component({
  selector: 'app-add-stock-item-dialog',
  imports: [CdkDrag, CdkDragHandle, CdkMenuModule, FormField, FormRoot],
  templateUrl: './add-stock-item-dialog.component.html',
  styleUrl: './add-stock-item-dialog.component.scss',
})
export class AddStockItemDialogComponent {
  private readonly ref = inject<DialogRef<NewItem>>(DialogRef);

  private readonly data = inject<NewItem | null>(DIALOG_DATA, { optional: true });

  protected readonly details = inject(ItemDetailsService);
  private readonly stock = inject(StockService);
  protected readonly taken = computed(() => new Set(this.stock.items().map((i) => i.name).filter((n) => n !== this.data?.name)));
  protected readonly units = UNITS;
  protected readonly yesNo = [
    { value: true, label: 'Yes' },
    { value: false, label: 'No' },
  ];
  protected readonly editing = !!this.data;
  protected readonly model = signal<NewItem>(this.data ? { ...this.data, unit: this.data.unit === 'kg' ? 'kg' : 'pc', giAdded: !!this.data.giAdded } : emptyItem());
  protected readonly f = form(
    this.model,
    (p) => {
      required(p.name, { message: 'Name is required.' });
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
    if (!this.details.items().length && !this.details.loading()) this.details.load();
  }

  protected selectName(name: string) {
    this.model.update((m) => ({ ...m, name }));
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

  protected toggleUnit() {
    this.setUnit(this.model().unit === 'kg' ? 'pc' : 'kg');
  }

  protected cancel() {
    this.ref.close();
  }
}
