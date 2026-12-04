import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, inject, signal } from '@angular/core';

import { StoredItem, imageSrc } from '../../item-details-page/item-details-table/add-item-details-dialog';
import { ItemFile, ItemFileService } from './item-file.service';

/** Details of one item from its own file (items/<id>.json), opened from its dashboard card. */
@Component({
  selector: 'app-item-file-dialog',
  imports: [CdkDrag, CdkDragHandle],
  templateUrl: './item-file-dialog.component.html',
  styleUrl: './item-file-dialog.component.scss',
  host: { class: 'dialog-card large' },
})
export class ItemFileDialogComponent {
  private readonly ref = inject(DialogRef);
  private readonly files = inject(ItemFileService);

  /** The card's item-index entry: the title shows straight away while the file loads. */
  protected readonly item = inject<StoredItem>(DIALOG_DATA);
  protected readonly file = signal<ItemFile | null>(null);
  protected readonly state = signal<'loading' | 'ready' | 'missing' | 'failed'>('loading');
  protected readonly imageSrc = imageSrc;

  constructor() {
    this.load();
  }

  protected async load() {
    this.state.set('loading');
    try {
      const file = await this.files.get(this.item.id);
      this.file.set(file);
      this.state.set(file ? 'ready' : 'missing');
    } catch {
      this.state.set('failed');
    }
  }

  protected close() {
    this.ref.close();
  }
}
