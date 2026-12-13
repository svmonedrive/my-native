import { Dialog } from '@angular/cdk/dialog';
import { CdkConnectedOverlay, ConnectedPosition } from '@angular/cdk/overlay';
import { Component, computed, inject, signal } from '@angular/core';

import { openDialog } from '../../dialog-config';
import { MONTH_NAMES } from '../../date-format';
import { ItemDetailsService, StoredItem } from '../item-details-page/item-details-table/add-item-details-dialog';
import { BusinessFdDialogComponent, BusinessFdDialogData } from './business-fd-dialog';
import { ItemFileService } from './item-file.service';
import { LotPopupComponent } from './lot-popup';
import { SellStoryDialogComponent, SellStoryDialogData } from './sell-story-dialog';
import { TimelineEntry, TimelineSpan, timelineSpans } from './timeline';

/** The span under the mouse, its item, and its <rect> to place the lot popup against. */
type HoveredSpan = { origin: Element; span: TimelineSpan; item: StoredItem };

/** One row's item file: loading, its timeline and the lots to draw (none when the file is missing), or failed. */
type RowState =
  | { status: 'loading' }
  | { status: 'ready'; timeline: TimelineEntry[]; spans: TimelineSpan[] }
  | { status: 'failed' };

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
  imports: [CdkConnectedOverlay, LotPopupComponent],
})
export class DashboardPageComponent {
  protected readonly details = inject(ItemDetailsService);
  private readonly files = inject(ItemFileService);
  private readonly dialog = inject(Dialog);

  private readonly today = new Date();
  protected readonly year = this.today.getFullYear();
  protected readonly months = MONTH_NAMES;
  /** Where one month ends and the next starts on the timeline: x = 1 to 11. */
  protected readonly monthEdges = Array.from({ length: 11 }, (_, i) => i + 1);
  /** Each item's file state, by item id. */
  protected readonly rows = signal<Record<string, RowState>>({});
  protected readonly hovered = signal<HoveredSpan | null>(null);
  /** Business vs FD needs every item file read first (failed ones are named in the dialog). */
  protected readonly anyRowLoading = computed(() => Object.values(this.rows()).some((r) => r.status === 'loading'));
  /** Above the span, or below it when there is no room above. */
  protected readonly popupPositions: ConnectedPosition[] = [
    { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -8 },
    { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: 8 },
  ];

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
      const timeline = file?.timeline ?? [];
      this.setRow(id, { status: 'ready', timeline, spans: timelineSpans(timeline, this.year, this.today) });
    } catch {
      this.setRow(id, { status: 'failed' });
    }
  }

  private setRow(id: string, state: RowState) {
    this.rows.update((rows) => ({ ...rows, [id]: state }));
  }

  protected showLot(event: MouseEvent, span: TimelineSpan, item: StoredItem) {
    this.hovered.set({ origin: event.target as Element, span, item });
  }

  protected openBusinessFd() {
    const data: BusinessFdDialogData = { items: [], notLoaded: [] };
    for (const item of this.details.items()) {
      const row = this.rows()[item.id];
      if (row?.status === 'ready') data.items.push({ item, timeline: row.timeline });
      else data.notLoaded.push(item.name_en);
    }
    openDialog(this.dialog, BusinessFdDialogComponent, '90vw', data);
  }

  protected openSellStory(span: TimelineSpan, item: StoredItem) {
    this.hovered.set(null);
    const data: SellStoryDialogData = { item, entry: span.entry };
    openDialog(this.dialog, SellStoryDialogComponent, '90vw', data);
  }
}
