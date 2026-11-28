import { Dialog } from '@angular/cdk/dialog';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, min, required } from '@angular/forms/signals';

import { TokenDialogComponent } from '../../dialogs/token-dialog';
import { StockItem } from '../../stock/stock-item';
import { StockService } from '../../stock/stock.service';

type NewItem = { name: string; category: string; quantity: number; unit: string; price: number };

const emptyItem = (): NewItem => ({ name: '', category: '', quantity: 0, unit: 'pc', price: 0 });

@Component({
  selector: 'app-home-page',
  imports: [CurrencyPipe, DatePipe, FormField, FormRoot],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
})
export class HomePageComponent {
  protected readonly stock = inject(StockService);

  private readonly dialog = inject(Dialog);

  protected readonly model = signal<NewItem>(emptyItem());
  protected readonly f = form(
    this.model,
    (p) => {
      required(p.name, { message: 'Name is required.' });
      min(p.quantity, 0, { message: 'Quantity cannot be negative.' });
      min(p.price, 0, { message: 'Price cannot be negative.' });
    },
    {
      submission: {
        action: async () => {
          const m = this.model();
          this.stock.update((items) => [...items, { id: crypto.randomUUID(), ...m }]);
          this.model.set(emptyItem());
        },
      },
    },
  );

  constructor() {
    this.stock.load();
  }

  protected openTokenDialog() {
    const ref = this.dialog.open<boolean>(TokenDialogComponent, { panelClass: 'token-dialog-panel' });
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
