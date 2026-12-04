import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';
import { openFullScreenDialog } from '../../full-screen-dialog';

/**
 * Full-screen dialog for creating an order (phone/tablet): header with ← (back, closes it) and the title, then
 * the body. Open it with `openOrderCreateDialog()`: the phone's Back button closes it too.
 */
@Component({
  selector: 'app-order-create-dialog',
  host: { class: 'full-screen-dialog-page' },
  templateUrl: './order-create-dialog.component.html',
  styleUrl: './order-create-dialog.component.scss',
})
export class OrderCreateDialogComponent {
  protected readonly dialogRef = inject(DialogRef);
}

/** Opens the dialog full screen; the phone's Back button closes it too. */
export function openOrderCreateDialog(dialog: Dialog): DialogRef<unknown, OrderCreateDialogComponent> {
  return openFullScreenDialog(dialog, OrderCreateDialogComponent, 'order-create-dialog-title');
}
