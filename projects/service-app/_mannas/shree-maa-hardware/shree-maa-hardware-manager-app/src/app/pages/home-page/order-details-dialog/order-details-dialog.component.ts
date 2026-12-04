import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { DATE_FORMATS, HISTORY_FLAG, Order, ORDER_STATUS_LABEL, OrderDetailsDialogData } from '../home-page';
import { isOpenOrder, OrdersService } from '../../../services/orders';
import { PriceDraftsService } from '../../../services/price-drafts';
import { TableFontService } from '../../../services/table-font';
import { OrderDetailsComponent } from '../order-details';

/**
 * Full-screen dialog with one order (phone/tablet): header with ← (back, closes it) on the left,
 * name and status with the order's date-time under them, and the A− / A+ buttons (table text size, kept on
 * the device) on the right; then order-details (call, items), then a footer with Mark as done (always in reach).
 * Open it with `openOrderDetailsDialog()`: the phone's Back button closes it too.
 */
@Component({
  selector: 'app-order-details-dialog',
  imports: [DatePipe, OrderDetailsComponent],
  templateUrl: './order-details-dialog.component.html',
  styleUrl: './order-details-dialog.component.scss',
})
export class OrderDetailsDialogComponent {
  protected readonly order = inject<OrderDetailsDialogData>(DIALOG_DATA).order;
  protected readonly dialogRef = inject(DialogRef);
  protected readonly statusLabel = ORDER_STATUS_LABEL;
  /** Footer (Mark as done) only while the order is new. */
  protected readonly isOpen = isOpenOrder;
  protected readonly formats = DATE_FORMATS;
  protected readonly tableFont = inject(TableFontService);
  private readonly ordersService = inject(OrdersService);
  private readonly drafts = inject(PriceDraftsService);

  /** "Mark as done" waits for the Paid amount typed in the table (order-details keeps it in the drafts). */
  protected readonly paidEntered = computed(() => {
    const id = this.order()?.id;
    return id ? this.drafts.hasPaid(id) : false;
  });

  protected readonly saving = signal(false);
  /** Cleared whenever another order is shown. */
  protected readonly saveError = linkedSignal<string | null, string | null>({
    source: () => this.order()?.id ?? null,
    computation: () => null,
  });

  protected async markDone(order: Order) {
    this.saving.set(true);
    this.saveError.set(null);
    try {
      await this.ordersService.setStatus(order.id, 'done');
    } catch (e) {
      this.saveError.set(e instanceof Error ? e.message : String(e));
    } finally {
      this.saving.set(false);
    }
  }
}

/**
 * Opens the dialog full screen. Adds a history entry first: Back pops it, the CDK dialog closes on that
 * navigation (closeOnNavigation, default on). Closing with X removes the entry again.
 */
export function openOrderDetailsDialog(dialog: Dialog, data: OrderDetailsDialogData): DialogRef<unknown, OrderDetailsDialogComponent> {
  history.pushState({ ...history.state, [HISTORY_FLAG]: true }, '');

  const ref = dialog.open<unknown, OrderDetailsDialogData, OrderDetailsDialogComponent>(OrderDetailsDialogComponent, {
    data,
    panelClass: 'full-screen-dialog',
    width: '100vw',
    height: '100dvh',
    maxWidth: '100vw',
    maxHeight: '100dvh',
    ariaLabelledBy: 'order-details-dialog-title',
    autoFocus: 'dialog',
  });

  ref.closed.subscribe(() => {
    // Closed with X / Escape: our entry is still on top, drop it. Closed by Back: it is already gone.
    if (history.state?.[HISTORY_FLAG]) history.back();
  });
  return ref;
}
