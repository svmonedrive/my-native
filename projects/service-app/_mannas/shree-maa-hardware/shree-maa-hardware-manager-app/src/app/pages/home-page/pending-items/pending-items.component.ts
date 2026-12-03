import { DatePipe } from '@angular/common';
import { Component, inject, input, output } from '@angular/core';
import { Order, OrdersService } from '../../../services/orders';
import { DATE_FORMATS } from '../../../date-formats';

/** Live list of orders not done yet (new + seen), oldest first. Emits the order the manager picks. */
@Component({
  selector: 'app-pending-items',
  imports: [DatePipe],
  templateUrl: './pending-items.component.html',
  styleUrl: './pending-items.component.scss',
})
export class PendingItemsComponent {
  protected readonly formats = DATE_FORMATS;
  protected readonly orders = inject(OrdersService).pending;

  /** Id of the order shown in the serving panel, highlighted here. */
  readonly selectedId = input<string | null>(null);
  readonly picked = output<Order>();
}
