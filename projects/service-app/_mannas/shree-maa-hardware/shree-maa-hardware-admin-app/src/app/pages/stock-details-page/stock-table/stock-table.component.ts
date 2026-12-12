import { Dialog } from '@angular/cdk/dialog';
import { CdkTableModule } from '@angular/cdk/table';
import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ConfirmDialogService, EventBroadcastService, ProgressBarComponent, toast } from 'a-common-lib';

import { UpdateTimelinePushDirective, UpdateTimelinePushPayload, UpdateTimelinePushResult } from '../../../directives';
import { SaveStatusService } from '../../../github-services';
import { openDialog } from '../../../dialog-config';
import { parseAppDate } from '../../../date-format';
import { AddStockItemDialogComponent, NewItem } from './add-stock-item-dialog';
import { StockItem } from '../../../stock/stock-item';
import { StockService } from '../../../stock/stock.service';
import { ItemDetailsService } from '../../item-details-page/item-details-table/add-item-details-dialog';
import { SellPriceBreakdownData, SellPriceBreakdownDialogComponent } from './sell-price-breakdown-dialog';
import { ItemCostBreakdown } from './sell-price';

/** The lot info costs behind the sell price: each item's share of them, as columns shown with Breakdown. */
type BreakdownKey = keyof Pick<
  ItemCostBreakdown,
  'transportCost' | 'loadingCost' | 'unloadCost' | 'additionalCost' | 'giCost' | 'gstCost'
>;
const BREAKDOWN_COLUMNS: { key: BreakdownKey; label: string }[] = [
  { key: 'transportCost', label: 'Transport' },
  { key: 'loadingCost', label: 'Loading' },
  { key: 'unloadCost', label: 'Unload' },
  { key: 'additionalCost', label: 'Additional' },
  { key: 'giCost', label: 'GI' },
  { key: 'gstCost', label: 'GST' },
];

@Component({
  selector: 'app-stock-table',
  imports: [CdkTableModule, DecimalPipe, ProgressBarComponent, UpdateTimelinePushDirective],
  templateUrl: './stock-table.component.html',
  styleUrl: './stock-table.component.scss',
  host: { '[class.fullscreen]': 'fullscreen()' },
})
export class StockTableComponent {
  protected readonly stock = inject(StockService);
  private readonly status = inject(SaveStatusService);
  /** An API call is running: loading the lot or saving it. */
  protected readonly busy = computed(() => this.stock.loading() || this.status.saving());

  private readonly dialog = inject(Dialog);
  private readonly confirmDialog = inject(ConfirmDialogService);
  protected readonly details = inject(ItemDetailsService);

  protected readonly breakdownColumns = BREAKDOWN_COLUMNS;
  /** The breakdown columns are shown (between Buy Price and Sell Price); toggled by the Breakdown button. */
  protected readonly showBreakdown = signal(false);
  /** Breakdown columns removed with their × button; all come back when the breakdown is shown again. */
  private readonly removedBreakdown = signal<ReadonlySet<BreakdownKey>>(new Set());
  /** The breakdown columns on screen. */
  private readonly visibleBreakdown = computed(() =>
    this.showBreakdown() ? BREAKDOWN_COLUMNS.filter((c) => !this.removedBreakdown().has(c.key)).map((c) => c.key) : [],
  );
  protected readonly columns = computed(() => [
    'index',
    'name',
    'giAdded',
    'gstAdded',
    'quantity',
    'price',
    ...this.visibleBreakdown(),
    'sellPrice',
    'actions',
  ]);
  /** Quantities are summed per unit (kg and pc cannot be added together). */
  protected readonly totals = computed(() => {
    const byUnit = new Map<string, number>();
    let price = 0;
    for (const i of this.stock.items()) {
      byUnit.set(i.unit, (byUnit.get(i.unit) ?? 0) + i.quantity);
      price += i.quantity * i.price;
    }
    return { quantities: [...byUnit].map(([unit, quantity]) => ({ unit, quantity })), price };
  });
  /** Live sell prices by itemId (recalculated on every change to the items or the lot info). */
  protected readonly sellPrices = this.stock.sellPrices;
  /** Sums of the final sell amounts and of the neutral costs; derived on the fly, never stored. Null without items. */
  protected readonly sellTotals = computed(() => {
    const all = Object.values(this.sellPrices());
    if (!all.length) return null;
    return {
      sell: all.reduce((sum, b) => sum + b.sellTotal, 0),
      neutral: all.reduce((sum, b) => sum + b.totalCost, 0),
    };
  });
  /** Sum of each breakdown column over the items. */
  protected readonly breakdownTotals = computed(() => {
    const all = Object.values(this.sellPrices());
    return Object.fromEntries(BREAKDOWN_COLUMNS.map((c) => [c.key, all.reduce((sum, b) => sum + b[c.key], 0)]));
  });
  protected readonly trackByItemId = (_: number, item: StockItem) => item.itemId;

  private readonly broadcast = inject(EventBroadcastService);
  protected readonly pushPayload = signal<UpdateTimelinePushPayload | null>(null);
  /** The lot's name is its buy date ("01-Dec-2026"), used as it is; null when the name is not such a date. */
  private readonly buyDate = computed(() => {
    const name = this.stock.selectedLot().trim();
    return parseAppDate(name) ? name : null;
  });

  /**
   * Why the row's lot cannot be pushed to its item's timeline yet, or null when it can: the timeline must get
   * what is saved in the lot file, with sell prices that match the lot, and a buy date from the lot's name.
   */
  protected pushBlock(item: StockItem): string | null {
    if (!this.buyDate()) return 'The lot name is not a date like 01-Dec-2026, so it has no buy date.';
    if (this.stock.dirty() || this.stock.outdatedPrices()) return 'Save the lot first.';
    if (this.stock.warnings().length) return 'The sell prices do not match the lot yet.';
    if (!this.sellPrices()[item.itemId]) return 'This item has no sell price yet.';
    return null;
  }

  protected pushToTimeline(item: StockItem) {
    const sell = this.sellPrices()[item.itemId];
    const buyDate = this.buyDate();
    if (!sell || !buyDate) return;
    this.pushPayload.set({
      itemId: item.itemId,
      entry: {
        buyDate,
        amount: item.quantity,
        neutralPrice: sell.costPerUnit,
        sellPrice: Math.round(sell.sellPerUnit * 100) / 100,
        oldStockAmount: '',
        sellStory: [],
      },
    });
  }

  protected onPushed(result: UpdateTimelinePushResult) {
    const name = this.details.find(result.itemId)?.name_en ?? result.itemId;
    this.broadcast.next(toast('success', `Lot ${result.entry.buyDate} added to the timeline of ${name}.`));
  }

  protected onPushError(message: string) {
    this.broadcast.next(toast('error', message));
  }

  /** The item's current English name from item details; the row's saved name when the item is not there. */
  protected nameOf(item: StockItem): string {
    return this.details.find(item.itemId)?.name_en ?? item.name;
  }

  /** The row's item is no longer in item details (deleted there). */
  protected unlinked(item: StockItem): boolean {
    return !this.details.find(item.itemId);
  }

  /** Full screen is a fixed overlay (not the Fullscreen API) so the add/edit/confirm dialogs still show on top. */
  protected readonly fullscreen = signal(false);

  protected toggleFullscreen() {
    this.fullscreen.update((v) => !v);
  }

  protected openBreakdown(item: StockItem) {
    const breakdown = this.sellPrices()[item.itemId];
    if (!breakdown) return;
    const data: SellPriceBreakdownData = { name: this.nameOf(item), unit: item.unit, price: item.price, breakdown };
    openDialog(this.dialog, SellPriceBreakdownDialogComponent, '50rem', data);
  }

  protected toggleBreakdown() {
    this.removedBreakdown.set(new Set());
    this.showBreakdown.update((v) => !v);
  }

  /** Takes one breakdown column off the table; removing the last one turns the breakdown off. */
  protected removeBreakdownColumn(key: BreakdownKey) {
    this.removedBreakdown.update((s) => new Set(s).add(key));
    if (!this.visibleBreakdown().length) this.toggleBreakdown();
  }

  protected openAddDialog() {
    const ref = openDialog<NewItem>(this.dialog, AddStockItemDialogComponent, '34rem');
    ref.closed.subscribe((item) => {
      if (item) this.stock.update((items) => [...items, item]);
    });
  }

  protected openEditDialog(item: StockItem) {
    const ref = openDialog<NewItem>(this.dialog, AddStockItemDialogComponent, '34rem', item);
    ref.closed.subscribe((changed) => {
      if (changed) this.stock.update((items) => items.map((i) => (i.itemId === item.itemId ? changed : i)));
    });
  }

  protected async remove(item: StockItem) {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete stock item',
      message: `Delete "${this.nameOf(item)}" from this lot?`,
      confirmText: 'Delete',
      danger: true,
    });
    if (confirmed) this.stock.update((items) => items.filter((i) => i.itemId !== item.itemId));
  }
}
