import { Component, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, pattern, required } from '@angular/forms/signals';
import { OrderItem } from '../../models/order';
import { OrdersService } from '../../services/orders';

/** Static test order until the real item picker exists. */
const DUMMY_ITEMS: OrderItem[] = [
  { name: 'Cement (OPC 53)', qty: 10, unit: 'bag', price: 380 },
  { name: 'TMT Bar 12mm', qty: 50, unit: 'kg', price: 68 },
  { name: 'Wall Putty', qty: 2, unit: 'bag', price: 750 },
];

@Component({
  selector: 'app-home-page',
  imports: [FormField, FormRoot],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
})
export class HomePageComponent {
  private readonly orders = inject(OrdersService);

  protected readonly items = DUMMY_ITEMS;
  protected readonly result = signal<{ ok: boolean; text: string } | null>(null);

  protected readonly model = signal({ name: '', phone: '' });
  protected readonly f = form(
    this.model,
    (p) => {
      required(p.name, { message: 'Please enter your name.' });
      required(p.phone, { message: 'Please enter your mobile number.' });
      pattern(p.phone, /^[6-9]\d{9}$/, { message: 'Enter a 10-digit mobile number.' });
    },
    {
      submission: {
        action: async () => {
          this.result.set(null);
          const m = this.model();
          try {
            const id = await this.orders.submit({ name: m.name.trim(), phone: m.phone.trim() }, this.items);
            this.result.set({ ok: true, text: `Order sent (id ${id})` });
          } catch (e) {
            this.result.set({ ok: false, text: `Failed: ${(e as Error).message}` });
          }
        },
      },
    },
  );
}
