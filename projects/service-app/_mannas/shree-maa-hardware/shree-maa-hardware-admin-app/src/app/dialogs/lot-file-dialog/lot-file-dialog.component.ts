import { DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, required } from '@angular/forms/signals';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Today as "28-Nov-2026". */
export function todayLotName(): string {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}-${MONTHS[d.getMonth()]}-${d.getFullYear()}`;
}

@Component({
  selector: 'app-lot-file-dialog',
  imports: [CdkDrag, CdkDragHandle, FormField, FormRoot],
  templateUrl: './lot-file-dialog.component.html',
  styleUrl: './lot-file-dialog.component.scss',
})
export class LotFileDialogComponent {
  private readonly ref = inject<DialogRef<string>>(DialogRef);

  protected readonly model = signal({ name: todayLotName() });
  protected readonly f = form(
    this.model,
    (p) => {
      required(p.name, { message: 'File name is required.' });
    },
    {
      submission: {
        action: async () => {
          this.ref.close(this.model().name.trim());
        },
      },
    },
  );

  protected cancel() {
    this.ref.close();
  }
}
