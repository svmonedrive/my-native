import { Component, computed, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, pattern, required } from '@angular/forms/signals';
import { I18nService } from 'a-common-lib';
import { CatalogItem } from '../../models/item';
import { ItemsService } from '../../services/items';
import { OrdersService } from '../../services/orders';

@Component({
  selector: 'app-home-page',
  imports: [FormField, FormRoot],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
})
export class HomePageComponent {
  private readonly orders = inject(OrdersService);
  private readonly i18n = inject(I18nService);
  protected readonly itemsService = inject(ItemsService);

  /** Ids of the chips the customer has picked. */
  protected readonly selected = signal<ReadonlySet<string>>(new Set());
  protected readonly selectedItems = computed(() =>
    this.itemsService.items().filter((i) => this.selected().has(i.id)),
  );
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
          const items = this.selectedItems().map((i) => ({ id: i.id, name: i.name_en }));
          if (!items.length) {
            this.result.set({ ok: false, text: 'Please pick at least one item.' });
            return;
          }
          const m = this.model();
          try {
            const id = await this.orders.submit({ name: m.name.trim(), phone: m.phone.trim() }, items);
            this.result.set({ ok: true, text: `Order sent (id ${id})` });
            this.selected.set(new Set());
          } catch (e) {
            this.result.set({ ok: false, text: `Failed: ${(e as Error).message}` });
          }
        },
      },
    },
  );

  constructor() {
    this.itemsService.load();
  }

  /** Bengali name when the app is in Bengali, English otherwise. */
  protected nameOf(item: CatalogItem): string {
    return (this.i18n.lang() === 'bn' && item.name_bn) || item.name_en;
  }

  protected toggle(id: string) {
    this.selected.update((s) => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }
}
