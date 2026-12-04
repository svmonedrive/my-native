import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';

import { ItemCostBreakdown, PROFIT_RATE } from '../sell-price';

export interface SellPriceBreakdownData {
  name: string;
  unit: string;
  /** The item's actual buy price (per kg or per piece). */
  price: number;
  breakdown: ItemCostBreakdown;
}

/** Read-only popup: how the sell price of one stock item was built up, step by step. */
@Component({
  selector: 'app-sell-price-breakdown-dialog',
  imports: [CdkDrag, CdkDragHandle, DecimalPipe],
  templateUrl: './sell-price-breakdown-dialog.component.html',
  styleUrl: './sell-price-breakdown-dialog.component.scss',
  host: { class: 'dialog-card large' },
})
export class SellPriceBreakdownDialogComponent {
  private readonly ref = inject<DialogRef<void>>(DialogRef);
  protected readonly data = inject<SellPriceBreakdownData>(DIALOG_DATA);

  protected readonly profitPercent = PROFIT_RATE * 100;
  /** The cost steps, in the order they are added. */
  protected readonly costLines = [
    { label: 'Buy cost', value: this.data.breakdown.rawCost, calc: 'buy' },
    { label: 'Transport cost', value: this.data.breakdown.transportCost, calc: 'transport' },
    { label: 'Loading cost', value: this.data.breakdown.loadingCost, calc: 'loading' },
    { label: 'Unload cost', value: this.data.breakdown.unloadCost, calc: 'unload' },
    { label: 'Additional cost', value: this.data.breakdown.additionalCost, calc: 'additional' },
    { label: 'GI + GST of GI cost', value: this.data.breakdown.giCost, calc: null },
    { label: 'GST cost', value: this.data.breakdown.gstCost, calc: null },
  ];

  protected close() {
    this.ref.close();
  }
}
