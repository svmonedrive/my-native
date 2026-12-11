import { Dialog } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';

import { openDialog } from '../../dialog-config';
import { ItemDetailsService, StoredItem } from '../item-details-page/item-details-table/add-item-details-dialog';
import { ItemFileDialogComponent, ItemFileService } from './item-file-dialog';
import { TimelineSpan, timelineSpans } from './timeline';

/** One row's item file: loading, its lots to draw (none when the file is missing), or failed. */
type RowState = { status: 'loading' } | { status: 'ready'; spans: TimelineSpan[] } | { status: 'failed' };

/**
 * A table with one row per item, from items/0_item-index.json: the item's name, then Jan to Dec as one timeline bar
 * (an SVG 12 units wide, one unit per month, spanning the 12 month columns). The rows show as soon as the index is
 * read; then every item's own file (items/<id>.json) is read at once, in parallel, and each bar draws its lots when
 * its file arrives. Everything is read fresh on each visit. See NOTES.md.
 */
@Component({
  selector: 'app-dashboard-page',
  templateUrl: './dashboard-page.component.html',
  styleUrl: './dashboard-page.component.scss',
})
export class DashboardPageComponent {
  protected readonly details = inject(ItemDetailsService);
  private readonly files = inject(ItemFileService);
  private readonly dialog = inject(Dialog);

  private readonly today = new Date();
  protected readonly year = this.today.getFullYear();
  protected readonly months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  /** Where one month ends and the next starts on the timeline: x = 1 to 11. */
  protected readonly monthEdges = Array.from({ length: 11 }, (_, i) => i + 1);
  /** Each item's file state, by item id. */
  protected readonly rows = signal<Record<string, RowState>>({});

  constructor() {
    this.loadAll();
  }

  private async loadAll() {
    await this.details.load();
    const items = this.details.items();
    this.rows.set(Object.fromEntries(items.map((i) => [i.id, { status: 'loading' } as RowState])));
    await Promise.all(items.map((i) => this.loadRow(i.id)));
  }

  /** Reads one item's file and works out its spans; a failure only marks that row. */
  protected async loadRow(id: string) {
    this.setRow(id, { status: 'loading' });
    try {
      const file = await this.files.get(id);
      this.setRow(id, { status: 'ready', spans: timelineSpans(file?.timeline ?? [], this.year, this.today) });
    } catch {
      this.setRow(id, { status: 'failed' });
    }
  }

  private setRow(id: string, state: RowState) {
    this.rows.update((rows) => ({ ...rows, [id]: state }));
  }

  /** Tooltip of a lot's span. */
  protected spanTitle(span: TimelineSpan, item: StoredItem): string {
    const unit = item.unit || 'unit';
    const e = span.entry;
    return `Bought ${e.buyDate}: ${e.amount} ${unit} at Rs. ${e.price}/${unit}, sell Rs. ${e.sellPrice}/${unit}` +
      (e.oldStockAmount ? `; old stock ${e.oldStockAmount}` : '');
  }

  protected open(item: StoredItem) {
    openDialog(this.dialog, ItemFileDialogComponent, '32rem', item);
  }
}
