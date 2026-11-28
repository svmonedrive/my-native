import { DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, inject } from '@angular/core';

@Component({
  selector: 'app-add-category-dialog',
  imports: [CdkDrag, CdkDragHandle],
  templateUrl: './add-category-dialog.component.html',
  styleUrl: './add-category-dialog.component.scss',
})
export class AddCategoryDialogComponent {
  private readonly ref = inject<DialogRef<string>>(DialogRef);

  protected cancel() {
    this.ref.close();
  }
}
