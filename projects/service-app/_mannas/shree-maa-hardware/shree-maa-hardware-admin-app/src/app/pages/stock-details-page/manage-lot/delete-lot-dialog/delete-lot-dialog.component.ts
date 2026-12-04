import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, required, validate } from '@angular/forms/signals';

export interface DeleteLotData {
  name: string;
  itemCount: number;
  /** The lot has changes that are not saved to GitHub. */
  unsaved: boolean;
}

/**
 * Confirms deleting a lot file. A reason has to be typed first, so a lot is never deleted by a stray
 * click or Enter; the reason goes into the GitHub commit message. Closes with the reason, or nothing.
 */
@Component({
  selector: 'app-delete-lot-dialog',
  imports: [CdkDrag, CdkDragHandle, FormField, FormRoot],
  templateUrl: './delete-lot-dialog.component.html',
  styleUrl: './delete-lot-dialog.component.scss',
  host: { class: 'dialog-card' },
})
export class DeleteLotDialogComponent {
  private readonly ref = inject<DialogRef<string>>(DialogRef);
  protected readonly data = inject<DeleteLotData>(DIALOG_DATA);

  protected readonly model = signal({ reason: '' });
  protected readonly f = form(
    this.model,
    (p) => {
      required(p.reason, { message: 'Type why the lot is deleted.' });
      validate(p.reason, ({ value }) => (value().trim() ? null : { kind: 'blank', message: 'Type why the lot is deleted.' }));
    },
    {
      submission: {
        action: async () => {
          this.ref.close(this.model().reason.trim());
        },
      },
    },
  );

  protected cancel() {
    this.ref.close();
  }
}
