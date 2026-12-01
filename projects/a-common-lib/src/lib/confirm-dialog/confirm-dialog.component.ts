import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ConfirmDialogData } from './confirm-dialog';

/**
 * Confirmation dialog: title + close (X) header (drag handle), message, Cancel / Confirm.
 * Closes with `true` only on Confirm; Cancel, X, Esc and backdrop close with `false`.
 * Open it with ConfirmDialogService.confirm().
 */
@Component({
  selector: 'lib-confirm-dialog',
  imports: [CdkDrag, CdkDragHandle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.scss',
})
export class ConfirmDialogComponent {
  protected readonly data = inject<ConfirmDialogData>(DIALOG_DATA);
  private readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected close(confirmed: boolean): void {
    this.ref.close(confirmed);
  }
}
