import { DatePipe, formatDate } from '@angular/common';
import { Component, LOCALE_ID, computed, inject, output } from '@angular/core';
import { DATE_FORMATS, DayGroup, Order, ORDER_STATUS_LABEL } from '../home-page';
import { OrdersService } from '../../../services/orders';
import { PriceDraftsService } from '../../../services/price-drafts';
import { MenuTogglesService } from '../../../services/menu-toggles';

/**
 * Every order, pending and completed, as one timeline by the time it was
 * placed, newest on top, grouped by day. new = blue (blue label), done = grey (green label),
 * cancelled = grey (red label). A new order paused with the order dialog's Draft button also gets an amber
 * "Draft" label and a light yellow card. A backdated order (the manager entered it later, with a past date) shows an
 * "Added <day>" pill in place of its time.
 * While upload mode is on (the ⋮ menu's Upload toggle), each completed order also shows a round upload button.
 * Tapping an order emits `picked` (the home page opens it in the full-screen order dialog).
 */
@Component({
  selector: 'app-order-timeline',
  imports: [DatePipe],
  templateUrl: './order-timeline.component.html',
  styleUrl: './order-timeline.component.scss',
})
export class OrderTimelineComponent {
  protected readonly formats = DATE_FORMATS;
  private readonly ordersService = inject(OrdersService);
  private readonly locale = inject(LOCALE_ID);

  readonly picked = output<Order>();
  /** Which orders are paused (Draft). */
  protected readonly drafts = inject(PriceDraftsService);
  /** While on, completed orders show an upload button. */
  protected readonly toggles = inject(MenuTogglesService);

  protected readonly statusLabel = ORDER_STATUS_LABEL;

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
    return formatDate(date, DATE_FORMATS.day, this.locale);
  }
}
