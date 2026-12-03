import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, output } from '@angular/core';
import { Order, OrdersService } from '../../../services/orders';
import { DUMMY_COMPLETED_ORDERS } from './completed-items.dummy';

/** TESTING ONLY: true = fake orders from completed-items.dummy.ts are listed after the real ones. */
const SHOW_DUMMY_ORDERS = true;

/** Live list of done orders, newest first. Emits the order the manager picks (to view it again). */
@Component({
  selector: 'app-completed-items',
  imports: [DatePipe],
  templateUrl: './completed-items.component.html',
  styleUrl: './completed-items.component.scss',
})
export class CompletedItemsComponent {
  private readonly completed = inject(OrdersService).completed;

  /** `null` while loading. */
  protected readonly orders = computed<Order[] | null>(() => {
    const real = this.completed();
    if (!SHOW_DUMMY_ORDERS) return real;
    return [...(real ?? []), ...DUMMY_COMPLETED_ORDERS];
  });

  /** Id of the order shown in the serving panel, highlighted here. */
  readonly selectedId = input<string | null>(null);
  readonly picked = output<Order>();
}
