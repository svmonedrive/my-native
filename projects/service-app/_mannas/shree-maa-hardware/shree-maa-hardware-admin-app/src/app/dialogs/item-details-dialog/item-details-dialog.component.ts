import { DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, inject } from '@angular/core';

@Component({
  selector: 'app-item-details-dialog',
  imports: [CdkDrag, CdkDragHandle],
  templateUrl: './item-details-dialog.component.html',
  styleUrl: './item-details-dialog.component.scss',
})
export class ItemDetailsDialogComponent {
  private readonly ref = inject<DialogRef<unknown>>(DialogRef);

  protected cancel() {
    this.ref.close();
  }
}
