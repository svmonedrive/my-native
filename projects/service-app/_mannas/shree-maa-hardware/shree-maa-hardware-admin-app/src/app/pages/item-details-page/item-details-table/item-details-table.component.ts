import { Dialog } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { CdkTableModule } from '@angular/cdk/table';
import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ConfirmDialogService, EventBroadcastService, ProgressBarComponent, toast } from 'a-common-lib';

import { openDialog } from '../../../dialog-config';
import { SaveStatusService } from '../../../github/save-status.service';
import { LotPrice, LatestLotPriceService } from '../../../stock/latest-lot-price.service';
import { STOCK_UNITS } from '../../../stock/stock-item';
import { ItemDetails, AddItemDetailsDialogComponent, ItemDetailsService, StoredItem, imageSrc, samePrice } from './add-item-details-dialog';

@Component({
  selector: 'app-item-details-table',
  imports: [CdkTableModule, CdkDropList, CdkDrag, CdkDragHandle, ProgressBarComponent, DecimalPipe],
  templateUrl: './item-details-table.component.html',
  styleUrl: './item-details-table.component.scss',
})
export class ItemDetailsTableComponent {
  protected readonly details = inject(ItemDetailsService);
  private readonly status = inject(SaveStatusService);
  /** Sell prices from the latest lot file. */
  protected readonly lotPrice = inject(LatestLotPriceService);
  private readonly broadcast = inject(EventBroadcastService);

  /**
   * The pulled lot prices that differ from the item's new price, by item id: shown in green above it, and
   * saved by the upload button. An item whose new price already is the lot price is left out, so pulling
   * and uploading again changes nothing (it would otherwise overwrite the old price with the same price).
   * A saved price drops out by itself, as the item's new price then matches.
   */
  protected readonly lotChanges = computed(() => {
    const prices = this.lotPrice.prices() ?? {};
    const changes: Record<string, LotPrice> = {};
    for (const item of this.details.items()) {
      const p = prices[item.id];
      if (p && !samePrice(p.sellPrice, item.newPrice)) changes[item.id] = p;
    }
    return changes;
  });
  protected readonly lotChangeCount = computed(() => Object.keys(this.lotChanges()).length);

  /** An API call is running: loading the list, saving a change or pulling the latest lot prices. */
  protected readonly busy = computed(() => this.details.loading() || this.status.saving() || this.lotPrice.loading());
  protected readonly busyLabel = computed(() =>
    this.details.loading() ? 'Loading item details' : this.lotPrice.loading() ? 'Pulling the latest lot prices' : 'Saving item details',
  );

  private readonly dialog = inject(Dialog);
  private readonly confirmDialog = inject(ConfirmDialogService);

  protected readonly columns = ['index', 'id', 'name_en', 'unit', 'price', 'wholesalePrice', 'retailPrice', 'tags', 'image', 'actions'];
  protected readonly imageSrc = imageSrc;
  /** Kgs / Pcs, or a dash while the item has no unit yet. */
  protected readonly unitLabel = (unit: StoredItem['unit']) => STOCK_UNITS.find((u) => u.value === unit)?.label ?? '—';
  protected readonly trackById = (_: number, item: StoredItem) => item.id;

  /**
   * Reorder mode: the rows as dragged so far (not saved yet), or null when not reordering. Each row shows a
   * drag handle on its left; the header button turns into a tick that saves the order.
   */
  private readonly draft = signal<StoredItem[] | null>(null);
  protected readonly reordering = computed(() => this.draft() !== null);
  /** The table shows the unsaved order while reordering. */
  protected readonly rows = computed(() => this.draft() ?? this.details.items());

  constructor() {
    this.details.load();
  }

  /** Starts reorder mode, or saves the new order (one commit, only when it changed) and leaves it. */
  protected toggleReorder() {
    const draft = this.draft();
    if (!draft) {
      this.draft.set([...this.details.items()]);
      return;
    }
    this.draft.set(null);
    const ids = draft.map((i) => i.id);
    const changed = ids.some((id, i) => id !== this.details.items()[i]?.id);
    if (changed) this.details.reorder(ids);
  }

  /**
   * On pressing a drag handle: fixes each cell's width inline. The drag preview is a copy of the row taken out
   * of the table layout, so without this its cells shrink to their content.
   */
  protected freezeCellWidths(event: PointerEvent) {
    if (!this.reordering() || !(event.target as HTMLElement).closest('.drag-handle')) return;
    for (const cell of Array.from((event.currentTarget as HTMLElement).children) as HTMLElement[]) {
      cell.style.width = `${cell.getBoundingClientRect().width}px`;
    }
  }

  protected unfreezeCellWidths(row: HTMLElement) {
    for (const cell of Array.from(row.children) as HTMLElement[]) cell.style.width = '';
  }

  /** Moves the row in the unsaved order; it is saved with the tick button. */
  protected drop(event: CdkDragDrop<StoredItem[]>) {
    const draft = this.draft();
    if (!draft || event.previousIndex === event.currentIndex) return;
    const items = [...draft];
    moveItemInArray(items, event.previousIndex, event.currentIndex);
    this.draft.set(items);
  }

  protected openAddDialog() {
    const ref = openDialog<ItemDetails>(this.dialog, AddItemDetailsDialogComponent, '34rem');
    ref.closed.subscribe((item) => {
      if (item) this.details.add(item);
    });
  }

  protected openEditDialog(item: StoredItem) {
    const data: ItemDetails = {
      unit: item.unit || 'kg',
      id: item.id,
      nameEn: item.name_en,
      nameBn: item.name_bn,
      wholesalePrice: item.wholesalePrice,
      retailPrice: item.retailPrice,
      tags: item.tags,
      colorCode: item.color_code,
      image: item.image,
    };
    const ref = openDialog<ItemDetails>(this.dialog, AddItemDetailsDialogComponent, '34rem', data);
    ref.closed.subscribe((changed) => {
      if (changed) this.details.update(changed);
    });
  }

  /** Pulls the latest lot prices and says how many differ from the new prices. */
  protected async pullLotPrices() {
    if (!(await this.lotPrice.pull())) return;
    const count = this.lotChangeCount();
    const lot = this.lotPrice.lotName();
    this.broadcast.next(
      count
        ? toast('success', `${count} ${count === 1 ? 'price differs' : 'prices differ'} in lot "${lot}".`)
        : toast('info', `The new prices already match lot "${lot}".`),
    );
  }

  /** Saves the changed lot prices (one commit), after asking: each item's new price becomes its old one. */
  protected async acceptAllLotPrices() {
    const prices = Object.fromEntries(Object.entries(this.lotChanges()).map(([id, p]) => [id, p.sellPrice]));
    const count = Object.keys(prices).length;
    if (!count) return;
    const confirmed = await this.confirmDialog.confirm({
      title: 'Save lot prices',
      message: `Save ${count} green ${count === 1 ? 'price' : 'prices'} as the new ${count === 1 ? 'price' : 'prices'}? Each item's new price becomes its old price.`,
      confirmText: 'Save',
    });
    if (confirmed) await this.details.setCurrentPrices(prices);
  }

  protected async remove(item: StoredItem) {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete item details',
      message: `Delete item details "${item.id}"? It is removed from GitHub straight away and cannot be undone.`,
      confirmText: 'Delete',
      danger: true,
    });
    if (confirmed) this.details.remove(item.id);
  }
}
