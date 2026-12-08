import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';
import { PriceType, PriceTypeDialogData } from '../home-page';

/**
 * Small dialog between tapping a new order and its order dialog: "Wholesale" or "Retail". Closes with the tapped
 * type (the order is then served at it); ✕, Escape or a tap outside close it with nothing (no order dialog opens).
 * Not asked for a paused (Draft) order: its type is kept with its draft. Opens with the order's current type focused.
 */
@Component({
  selector: 'app-price-type-dialog',
  host: { class: 'small-dialog' },
  templateUrl: './price-type-dialog.component.html',
  styleUrl: './price-type-dialog.component.scss',
})
export class PriceTypeDialogComponent {
  protected readonly data = inject<PriceTypeDialogData>(DIALOG_DATA);
  private readonly ref = inject<DialogRef<PriceType>>(DialogRef);

  protected pick(type?: PriceType) {
    this.ref.close(type);
  }
}

/** Opens the dialog, centred; closes with the picked type, or undefined when closed without one. */
export function openPriceTypeDialog(dialog: Dialog, data: PriceTypeDialogData): DialogRef<PriceType, PriceTypeDialogComponent> {
  return dialog.open<PriceType, PriceTypeDialogData, PriceTypeDialogComponent>(PriceTypeDialogComponent, {
    data,
    width: '22rem',
    maxWidth: '95vw',
    ariaLabelledBy: 'price-type-dialog-title',
    autoFocus: '[data-current]',
  });
}
