import { Dialog } from '@angular/cdk/dialog';
import { CdkMenuModule } from '@angular/cdk/menu';
import { CdkTableModule } from '@angular/cdk/table';
import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';

import { openDialog } from '../../../dialog-config';
import { NewLot } from '../../../stock/new-lot';
import { GithubApiService } from '../../../github/github-api.service';
import { SaveStatusService } from '../../../github/save-status.service';
import { LotFileDialogComponent, LotFileService } from './lot-file-dialog';
import { AddItemDialogComponent, NewItem } from './add-item-dialog';
import { StockItem } from '../../../stock/stock-item';
import { StockService } from '../../../stock/stock.service';

@Component({
  selector: 'app-stock-table',
  imports: [CdkMenuModule, CdkTableModule, CurrencyPipe],
  templateUrl: './stock-table.component.html',
  styleUrl: './stock-table.component.scss',
})
export class StockTableComponent {
  protected readonly stock = inject(StockService);
  protected readonly github = inject(GithubApiService);
  protected readonly status = inject(SaveStatusService);
  private readonly lotFiles = inject(LotFileService);

  private readonly dialog = inject(Dialog);

  protected readonly columns = ['index', 'name', 'category', 'quantity', 'unit', 'price', 'value', 'actions'];
  protected readonly trackById = (_: number, item: StockItem) => item.id;

  protected selectLot(lot: string) {
    if (lot === this.stock.selectedLot()) return;
    if (this.stock.dirty() && !confirm('Discard unsaved changes and switch lot?')) return;
    this.stock.selectLot(lot);
  }

  protected openLotDialog() {
    const ref = openDialog<NewLot>(this.dialog, LotFileDialogComponent, '34rem');
    ref.closed.subscribe((lot) => {
      if (lot) this.lotFiles.create(lot);
    });
  }

  protected openAddDialog() {
    const ref = openDialog<NewItem>(this.dialog, AddItemDialogComponent, '34rem');
    ref.closed.subscribe((item) => {
      if (item) this.stock.update((items) => [...items, { id: crypto.randomUUID(), ...item }]);
    });
  }

  protected openEditDialog(item: StockItem) {
    const { id, ...data } = item;
    const ref = openDialog<NewItem>(this.dialog, AddItemDialogComponent, '34rem', data);
    ref.closed.subscribe((changed) => {
      if (changed) this.stock.update((items) => items.map((i) => (i.id === id ? { id, ...changed } : i)));
    });
  }

  protected setNumber(item: StockItem, key: 'quantity' | 'price', event: Event) {
    const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isFinite(value) || value < 0) return;
    this.stock.update((items) => items.map((i) => (i.id === item.id ? { ...i, [key]: value } : i)));
  }

  protected remove(item: StockItem) {
    if (confirm(`Delete "${item.name}"?`)) this.stock.update((items) => items.filter((i) => i.id !== item.id));
  }
}
