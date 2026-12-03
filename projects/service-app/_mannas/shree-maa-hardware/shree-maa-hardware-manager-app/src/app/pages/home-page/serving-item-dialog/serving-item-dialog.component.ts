import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, Signal } from '@angular/core';
import { Order, ORDER_STATUS_LABEL } from '../../../services/orders';
import { ServingItemComponent } from '../serving-item';

export interface ServingItemDialogData {
  /** Live order (follows status changes while the dialog is open). */
  order: Signal<Order | null>;
}

/** Marks our extra history entry, so Back closes the dialog instead of leaving the page. */
const HISTORY_FLAG = 'servingItemDialog';

/**
 * Full-screen dialog with one order (stack layout, phone/tablet): header with name, status and the
 * top-right X, then serving-item (call, items, Mark as done).
 * Open it with `openServingItemDialog()`: the phone's Back button closes it too.
 */
@Component({
  selector: 'app-serving-item-dialog',
  imports: [ServingItemComponent],
  templateUrl: './serving-item-dialog.component.html',
  styleUrl: './serving-item-dialog.component.scss',
})
export class ServingItemDialogComponent {
  protected readonly order = inject<ServingItemDialogData>(DIALOG_DATA).order;
  protected readonly dialogRef = inject(DialogRef);
  protected readonly statusLabel = ORDER_STATUS_LABEL;
}

/**
 * Opens the dialog full screen. Adds a history entry first: Back pops it, the CDK dialog closes on that
 * navigation (closeOnNavigation, default on). Closing with X removes the entry again.
 */
export function openServingItemDialog(dialog: Dialog, data: ServingItemDialogData): DialogRef<unknown, ServingItemDialogComponent> {
  history.pushState({ ...history.state, [HISTORY_FLAG]: true }, '');

  const ref = dialog.open<unknown, ServingItemDialogData, ServingItemDialogComponent>(ServingItemDialogComponent, {
    data,
    panelClass: 'full-screen-dialog',
    width: '100vw',
    height: '100dvh',
    maxWidth: '100vw',
    maxHeight: '100dvh',
    ariaLabelledBy: 'serving-item-dialog-title',
    autoFocus: 'dialog',
  });

  ref.closed.subscribe(() => {
    // Closed with X / Escape: our entry is still on top, drop it. Closed by Back: it is already gone.
    if (history.state?.[HISTORY_FLAG]) history.back();
  });
  return ref;
}
