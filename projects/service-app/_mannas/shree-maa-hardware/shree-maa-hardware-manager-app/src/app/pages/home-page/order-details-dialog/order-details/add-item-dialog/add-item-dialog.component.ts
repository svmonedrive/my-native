import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { AddItemDialogData, AddItemStep } from '../../../home-page';
import { openFullScreenDialog } from '../../../full-screen-dialog';
import { OrderPlaceComponent, SelectItemComponent } from '../../../_order-step-components';
import { OrderCartService } from '../../../../../services/order-cart';
import { OrdersService } from '../../../../../services/orders';

/**
 * Full-screen dialog for adding items to an order, opened from the order's "+" button on top of the order
 * dialog. The create-order steps without the contact details, swapped in place: select-item (the order's
 * items shown picked in a deeper colour, locked) -> order-place (amounts for the new picks only, "Add to
 * order" saves them into the order and closes this dialog). Header ← closes it at once, nothing saved.
 * Open it with `openAddItemDialog()`: the phone's Back button closes it too.
 */
@Component({
  selector: 'app-add-item-dialog',
  host: { class: 'full-screen-dialog-page' },
  imports: [OrderPlaceComponent, SelectItemComponent],
  providers: [OrderCartService],
  templateUrl: './add-item-dialog.component.html',
  styleUrl: './add-item-dialog.component.scss',
})
export class AddItemDialogComponent {
  protected readonly dialogRef = inject(DialogRef);
  private readonly order = inject<AddItemDialogData>(DIALOG_DATA).order;
  private readonly orders = inject(OrdersService);
  private readonly cart = inject(OrderCartService);

  protected readonly step = signal<AddItemStep>('select-item');
  /** Already in the order: locked in the item chips. */
  protected readonly inOrder: ReadonlySet<string> = new Set(this.order.items.map((i) => i.id));

  /** order-place's submit: the new picks go into the order. */
  protected readonly save = () => this.orders.addItems(this.order.id, this.cart.toOrderItems());
}

/** Opens the dialog full screen, over the order dialog; the phone's Back button closes it too. */
export function openAddItemDialog(dialog: Dialog, data: AddItemDialogData): DialogRef<unknown, AddItemDialogComponent> {
  return openFullScreenDialog(dialog, AddItemDialogComponent, 'add-item-dialog-title', data);
}
