import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, min, required } from '@angular/forms/signals';
import { StockUnit } from '../../../../stock/stock-item';

export type NewItem = { name: string; category: string; quantity: number; unit: StockUnit; price: number };

const UNITS: { value: StockUnit; label: string }[] = [
  { value: 'kg', label: 'Kgs' },
  { value: 'pc', label: 'Pcs' },
];

const emptyItem = (): NewItem => ({ name: '', category: '', quantity: 0, unit: 'kg', price: 0 });

@Component({
  selector: 'app-add-stock-item-dialog',
  imports: [CdkDrag, CdkDragHandle, FormField, FormRoot],
  templateUrl: './add-stock-item-dialog.component.html',
  styleUrl: './add-stock-item-dialog.component.scss',
})
export class AddStockItemDialogComponent {
  private readonly ref = inject<DialogRef<NewItem>>(DialogRef);

  private readonly data = inject<NewItem | null>(DIALOG_DATA, { optional: true });

  protected readonly units = UNITS;
  protected readonly editing = !!this.data;
  protected readonly model = signal<NewItem>(this.data ? { ...this.data, unit: this.data.unit === 'kg' ? 'kg' : 'pc' } : emptyItem());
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

  protected setUnit(unit: StockUnit) {
    this.model.update((m) => ({ ...m, unit }));
  }

  protected toggleUnit() {
    this.setUnit(this.model().unit === 'kg' ? 'pc' : 'kg');
  }

  protected cancel() {
    this.ref.close();
  }
}
