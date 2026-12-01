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
      this.sellPrice.calculateSellPrices(this.stock.items(), this.stock.info(), this.sellPrice.options()).map((b) => [b.id, b]),
    );
  });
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
  protected readonly trackById = (_: number, item: StockItem) => item.id;

  /** Full screen is a fixed overlay (not the Fullscreen API) so the add/edit/confirm dialogs still show on top. */
  protected readonly fullscreen = signal(false);

  protected toggleFullscreen() {
    this.fullscreen.update((v) => !v);
  }

  protected openBreakdown(item: StockItem) {
    const breakdown = this.sellPrices()[item.id];
    if (!breakdown) return;
    const data: SellPriceBreakdownData = { name: item.name, unit: item.unit, price: item.price, breakdown };
    openDialog(this.dialog, SellPriceBreakdownDialogComponent, '50rem', data);
  }

  protected calculate() {
    this.calculated.set(true);
  }

  protected openAddDialog() {
    const ref = openDialog<NewItem>(this.dialog, AddStockItemDialogComponent, '34rem');
    ref.closed.subscribe((item) => {
      if (item) this.stock.update((items) => [...items, { id: crypto.randomUUID(), ...item }]);
    });
  }

  protected openEditDialog(item: StockItem) {
    const { id, ...data } = item;
    const ref = openDialog<NewItem>(this.dialog, AddStockItemDialogComponent, '34rem', data);
    ref.closed.subscribe((changed) => {
      if (changed) this.stock.update((items) => items.map((i) => (i.id === id ? { id, ...changed } : i)));
    });
  }

  protected async remove(item: StockItem) {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete stock item',
      message: `Delete "${item.name}" from this lot?`,
      confirmText: 'Delete',
      danger: true,
    });
    if (confirmed) this.stock.update((items) => items.filter((i) => i.id !== item.id));
  }
}
