import { DatePipe } from '@angular/common';
import { Component, inject, input, output } from '@angular/core';
import { Order, OrdersService } from '../../../services/orders';
import { DATE_FORMATS } from '../../../date-formats';

/** Live list of done orders, newest first. Emits the order the manager picks (to view it again). */
@Component({
  selector: 'app-completed-items',
  imports: [DatePipe],
  templateUrl: './completed-items.component.html',
  styleUrl: './completed-items.component.scss',
})
export class CompletedItemsComponent {
  protected readonly formats = DATE_FORMATS;
  protected readonly orders = inject(OrdersService).completed;

  /** Id of the order shown in the serving panel, highlighted here. */
  readonly selectedId = input<string | null>(null);
  readonly picked = output<Order>();
}
