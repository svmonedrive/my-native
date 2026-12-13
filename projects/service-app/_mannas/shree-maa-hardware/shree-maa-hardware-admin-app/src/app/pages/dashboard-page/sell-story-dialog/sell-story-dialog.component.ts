import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';

import { parseAppDate } from '../../../date-format';
import { StoredItem } from '../../item-details-page/item-details-table/add-item-details-dialog';
import { TimelineEntry } from '../timeline';
import { BANK_FD_PERCENT, DAY_MS, bankFdInterest, saleRows, sellStorySummary } from './sell-story';
import { SellStoryChartComponent } from './sell-story-chart';

export interface SellStoryDialogData {
  item: StoredItem;
  entry: TimelineEntry;
}

/**
 * One lot's sell story, opened by clicking its span on the dashboard timeline: totals, the sales chart (price per
 * unit against the neutral and sell price, then the profit so far) and the sales as a table. Profit is measured
 * against the lot's neutral price.
 */
@Component({
  selector: 'app-sell-story-dialog',
  imports: [CdkDrag, CdkDragHandle, DecimalPipe, SellStoryChartComponent],
  templateUrl: './sell-story-dialog.component.html',
  styleUrl: './sell-story-dialog.component.scss',
  host: { class: 'dialog-card large', '[style.--item-color]': 'data.item.color_code || null' },
})
export class SellStoryDialogComponent {
  private readonly ref = inject(DialogRef);

  protected readonly data = inject<SellStoryDialogData>(DIALOG_DATA);
  protected readonly Math = Math;
  protected readonly unit = this.data.item.unit || 'unit';
  protected readonly rows = saleRows(this.data.entry);
  protected readonly summary = sellStorySummary(this.data.entry, this.rows);
  /** The chart runs from the buy date to the end of today (or the last sale, if that is later). */
  protected readonly start = parseAppDate(this.data.entry.buyDate) ?? this.rows[0]?.date ?? new Date();
  protected readonly end = new Date(
    Math.max(new Date().setHours(24, 0, 0, 0), (this.rows.at(-1)?.date.getTime() ?? 0) + DAY_MS),
  );

  protected readonly invested = this.data.entry.amount * this.data.entry.neutralPrice;
  protected readonly fdPercent = BANK_FD_PERCENT;
  protected readonly fdInterest = bankFdInterest(this.invested, this.start, this.end);

  protected close() {
    this.ref.close();
  }
}
