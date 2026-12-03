import { DatePipe, formatDate } from '@angular/common';
import { Component, LOCALE_ID, computed, inject, input, output } from '@angular/core';
import { OrderStatus } from '../../../models/order';
import { Order, OrdersService } from '../../../services/orders';
import { ServingItemComponent } from '../serving-item';

interface DayGroup {
  key: string;
  label: string;
  orders: Order[];
}

/**
 * Stack layout (phone/tablet): every order, pending and completed, as one timeline by the time it was
 * placed, newest on top, grouped by day. new = blue, seen = plain, done = grey.
 * Tapping an order emits `picked`; the order whose id is `selectedId` is opened in place (serving-item).
 */
@Component({
  selector: 'app-order-timeline',
  imports: [DatePipe, ServingItemComponent],
  templateUrl: './order-timeline.component.html',
  styleUrl: './order-timeline.component.scss',
})
export class OrderTimelineComponent {
  private readonly ordersService = inject(OrdersService);
  private readonly locale = inject(LOCALE_ID);

  readonly selectedId = input<string | null>(null);
  readonly picked = output<Order>();

  protected readonly statusLabel: Record<OrderStatus, string> = {
    new: 'New',
    seen: 'Opened',
    done: 'Completed',
  };

  /** `null` until both lists have loaded once. */
  protected readonly groups = computed<DayGroup[] | null>(() => {
    const pending = this.ordersService.pending();
    const completed = this.ordersService.completed();
    if (!pending || !completed) return null;

    const all = [...pending, ...completed].sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
    const groups: DayGroup[] = [];
    for (const order of all) {
      const date = order.createdAt.toDate();
      const key = date.toDateString();
      let group = groups.at(-1);
      if (group?.key !== key) {
        group = { key, label: this.dayLabel(date), orders: [] };
        groups.push(group);
      }
      group.orders.push(order);
    }
    return groups;
  });

  private dayLabel(date: Date): string {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return formatDate(date, 'EEE, d MMM yyyy', this.locale);
  }
}
