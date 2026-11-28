import { Dialog } from '@angular/cdk/dialog';
import { CdkTableModule } from '@angular/cdk/table';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';

import { openDialog } from '../../dialogs/dialog-config';
import { AddItemDialogComponent, NewItem } from '../../dialogs/add-item-dialog';
import { LotFileDialogComponent } from '../../dialogs/lot-file-dialog';
import { TokenDialogComponent } from '../../dialogs/token-dialog';
import { StockItem } from '../../stock/stock-item';
import { StockService } from '../../stock/stock.service';

@Component({
  selector: 'app-home-page',
  imports: [CdkTableModule, CurrencyPipe, DatePipe],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
})
export class HomePageComponent {
  protected readonly stock = inject(StockService);

  private readonly dialog = inject(Dialog);

  protected readonly columns = ['index', 'name', 'category', 'quantity', 'unit', 'price', 'value', 'actions'];
  protected readonly trackById = (_: number, item: StockItem) => item.id;

  constructor() {
    this.stock.load();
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

  protected selectLot(event: Event) {
    const select = event.target as HTMLSelectElement;
    if (this.stock.dirty() && !confirm('Discard unsaved changes and switch lot?')) {
      select.value = this.stock.selectedLot();
      return;
    }
    this.stock.selectLot(select.value);
  }

  protected openLotDialog() {
    const ref = openDialog<string>(this.dialog, LotFileDialogComponent, '28rem');
    ref.closed.subscribe((name) => {
      if (name) this.stock.createLotFile(name);
    });
  }

  protected openTokenDialog() {
    const ref = openDialog<boolean>(this.dialog, TokenDialogComponent, '28rem');
    ref.closed.subscribe((saved) => {
      if (saved) this.stock.load();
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
