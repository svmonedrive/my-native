import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, computed, inject, signal } from '@angular/core';

import { STOCK_UNITS } from '../../../stock/stock-item';
import { StoredItem, imageSrc } from '../../item-details-page/item-details-table/add-item-details-dialog';
import { parseAppDate } from '../../../date-format';
import { TimelineEntry } from '../timeline';
import { ItemFileService } from './item-file.service';

/**
 * One item, opened from its dashboard row: its details from items/0_item-index.json (the row's entry, shown at
 * once), then its lots from its own file, items/<id>.json, read fresh when the dialog opens.
 */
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

  protected readonly item = inject<StoredItem>(DIALOG_DATA);
  protected readonly unitLabel = STOCK_UNITS.find((u) => u.value === this.item.unit)?.label ?? '—';
  /** The item's lots, newest first; null until the file is read. */
  protected readonly lots = signal<TimelineEntry[] | null>(null);
  protected readonly state = signal<'loading' | 'ready' | 'missing' | 'failed'>('loading');
  protected readonly lotCount = computed(() => this.lots()?.length ?? 0);
  protected readonly imageSrc = imageSrc;

  constructor() {
    this.load();
  }

  protected async load() {
    this.state.set('loading');
    try {
      const file = await this.files.get(this.item.id);
      const time = (e: TimelineEntry) => parseAppDate(e.buyDate)?.getTime() ?? 0;
      this.lots.set([...(file?.timeline ?? [])].sort((a, b) => time(b) - time(a)));
      this.state.set(file ? 'ready' : 'missing');
    } catch {
      this.state.set('failed');
    }
  }

  protected close() {
    this.ref.close();
  }
}
