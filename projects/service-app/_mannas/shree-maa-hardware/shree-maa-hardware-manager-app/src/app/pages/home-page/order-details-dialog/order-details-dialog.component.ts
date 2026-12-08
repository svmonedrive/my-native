import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { DATE_FORMATS, Order, ORDER_STATUS_LABEL, OrderDetailsDialogData } from '../home-page';
import { isOpenOrder, OrdersService } from '../../../services/orders';
import { ItemsService } from '../../../services/items';
import { PriceDraftsService } from '../../../services/price-drafts';
import { TableFontService } from '../../../services/table-font';
import { openFullScreenDialog } from '../full-screen-dialog';
import { OrderDetailsComponent } from './order-details';
import { buildBill } from './order-details/order-table/order-bill';

/**
 * Full-screen dialog with one order (phone/tablet): header with ← (back, closes it) on the left,
 * name and status with the order's date-time under them, and the A− / A+ buttons (table text size, kept on
 * the device) on the right; then order-details (call, items), then a footer with Draft and Mark as done (always in reach).
 * Draft pauses the order part-way (another customer is served first): the dialog closes, the timeline marks the
 * order "Draft", and what is entered stays on the device until the order is opened again.
 * Mark as done saves the status and the order table as it is (`bill`: rows, prices charged, labour, total, Paid,
 * balance) in one write; once saved, the dialog closes and the order's draft is cleared (a failed save keeps the
 * dialog open with the error, nothing lost). A weighed row without a price stops it: the bill must be complete.
 * Open it with `openOrderDetailsDialog()`: the phone's Back button closes it too.
 */
@Component({
  selector: 'app-order-details-dialog',
  host: { class: 'full-screen-dialog-page' },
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
  private readonly items = inject(ItemsService);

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

  /** Draft: the order is paused (marked in the timeline) and the dialog closes; what is entered is kept. */
  protected pause(order: Order) {
    this.drafts.pause(order.id);
    this.dialogRef.close();
  }

  protected async markDone(order: Order) {
    const type = this.drafts.priceType(order.id);
    const listPrices = order.items.map((item) => this.items.priceOf(item.id, type));
    const bill = buildBill(order, this.drafts.get(order), listPrices, type);
    const unpriced = bill.rows.filter((r) => r.actWeight !== null && r.price === null).map((r) => r.name);
    if (unpriced.length) {
      this.saveError.set(`No price for ${unpriced.join(', ')}: the prices did not load or are not set.`);
      return;
    }

    this.saving.set(true);
    this.saveError.set(null);
    try {
      await this.ordersService.markDone(order.id, bill);
      // The dialog closes first, so the order table cannot write its values back after the clear.
      this.dialogRef.close();
      this.drafts.clear(order.id);
    } catch (e) {
      this.saveError.set(e instanceof Error ? e.message : String(e));
    } finally {
      this.saving.set(false);
    }
  }
}

/** Opens the dialog full screen; the phone's Back button closes it too. */
export function openOrderDetailsDialog(dialog: Dialog, data: OrderDetailsDialogData): DialogRef<unknown, OrderDetailsDialogComponent> {
  return openFullScreenDialog(dialog, OrderDetailsDialogComponent, 'order-details-dialog-title', data);
}
