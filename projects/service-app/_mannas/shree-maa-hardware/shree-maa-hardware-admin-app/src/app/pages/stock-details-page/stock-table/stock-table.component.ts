import { Dialog } from '@angular/cdk/dialog';
import { CdkTableModule } from '@angular/cdk/table';
import { DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { ConfirmDialogService, ProgressBarComponent } from 'a-common-lib';

import { SaveStatusService } from '../../../github/save-status.service';
import { openDialog } from '../../../dialog-config';
import { AddStockItemDialogComponent, NewItem } from './add-stock-item-dialog';
import { StockItem } from '../../../stock/stock-item';
import { StockService } from '../../../stock/stock.service';
import { SellPriceService } from './sell-price';
import { ItemDetailsService } from '../../item-details-page/item-details-table/add-item-details-dialog';
import { SellPriceBreakdownData, SellPriceBreakdownDialogComponent } from './sell-price-breakdown-dialog';

@Component({
  selector: 'app-stock-table',
  imports: [CdkTableModule, DecimalPipe, ProgressBarComponent],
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
  private readonly sellPrice = inject(SellPriceService);
  protected readonly details = inject(ItemDetailsService);

  protected readonly columns = ['index', 'giAdded', 'name', 'quantity', 'price', 'sellPrice', 'actions'];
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
  /** Set once the Sell Price button is pressed; the results then follow the items live. */
  private readonly calculated = signal(false);
  protected readonly sellPrices = computed(() => {
    if (!this.calculated()) return {};
    return Object.fromEntries(
      this.sellPrice.calculateSellPrices(this.stock.items(), this.stock.info(), this.sellPrice.options()).map((b) => [b.itemId, b]),
    );
  });
  /** Why the sell prices may be wrong (see SellPriceService.lotWarnings); shown once Sell Price is pressed. */
  protected readonly warnings = computed(() =>
    this.calculated() ? this.sellPrice.lotWarnings(this.stock.items(), this.stock.info(), this.sellPrice.options()) : [],
  );
  /** Sums of the final sell amounts and of the neutral costs; derived on the fly, never stored. Null until Sell Price is calculated. */
  protected readonly sellTotals = computed(() => {
    if (!this.calculated()) return null;
    const all = Object.values(this.sellPrices());
    return {
      sell: all.reduce((sum, b) => sum + b.sellTotal, 0),
      neutral: all.reduce((sum, b) => sum + b.totalCost, 0),
    };
  });
  /** Once the sell price is on screen, its per unit prices are written onto the items (enables the Git save). */
  private readonly storePrices = effect(() => {
    if (!this.calculated()) return;
    const prices = this.sellPrices();
    untracked(() => this.stock.applyPrices(prices));
  });
  protected readonly trackByItemId = (_: number, item: StockItem) => item.itemId;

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

  protected calculate() {
    this.calculated.set(true);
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
