import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, inject } from '@angular/core';

import { StoredItem } from '../../item-details-page/item-details-table/add-item-details-dialog';
import { TimelineEntry } from '../timeline';

export interface SellStoryDialogData {
  item: StoredItem;
  entry: TimelineEntry;
}

/** One lot's sell story, opened by clicking its span on the dashboard timeline. */
@Component({
  selector: 'app-sell-story-dialog',
  imports: [CdkDrag, CdkDragHandle],
  templateUrl: './sell-story-dialog.component.html',
  styleUrl: './sell-story-dialog.component.scss',
  host: { class: 'dialog-card large' },
})
export class SellStoryDialogComponent {
  private readonly ref = inject(DialogRef);

  protected readonly data = inject<SellStoryDialogData>(DIALOG_DATA);

  protected close() {
    this.ref.close();
  }
}
