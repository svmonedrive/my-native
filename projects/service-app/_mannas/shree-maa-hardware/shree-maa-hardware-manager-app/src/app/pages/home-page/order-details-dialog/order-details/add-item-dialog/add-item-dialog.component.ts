import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';
import { openFullScreenDialog } from '../../../full-screen-dialog';

/**
 * Full-screen dialog for adding a new item, opened from the order's "+" button on top of the order dialog:
 * header with ← (back, closes only this dialog) and the title "Add new item". Body still to come.
 * Open it with `openAddItemDialog()`: the phone's Back button closes it too.
 */
@Component({
  selector: 'app-add-item-dialog',
  host: { class: 'full-screen-dialog-page' },
  templateUrl: './add-item-dialog.component.html',
  styleUrl: './add-item-dialog.component.scss',
})
export class AddItemDialogComponent {
  protected readonly dialogRef = inject(DialogRef);
}

/** Opens the dialog full screen, over the order dialog; the phone's Back button closes it too. */
export function openAddItemDialog(dialog: Dialog): DialogRef<unknown, AddItemDialogComponent> {
  return openFullScreenDialog(dialog, AddItemDialogComponent, 'add-item-dialog-title');
}
