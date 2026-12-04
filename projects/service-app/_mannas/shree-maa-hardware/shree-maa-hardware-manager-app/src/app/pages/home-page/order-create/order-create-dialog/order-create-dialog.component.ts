import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { OrderCreateStep } from '../../home-page';
import { openFullScreenDialog } from '../../full-screen-dialog';
import { OrderCartService } from '../../../../services/order-cart';
import { ContactDetailsComponent } from './contact-details';
import { OrderPlaceComponent } from './order-place';
import { SelectItemComponent } from './select-item';

/**
 * Full-screen dialog for creating an order (phone/tablet), the client app's 3 pages as 3 steps swapped in
 * place (no URL change): select-item -> order-place -> contact-details; steps 2 and 3 have a "‹ Back to …" link
 * to the step before. Header ← closes the dialog at once. The picked items live in an `OrderCartService` of
 * this dialog, so amounts survive going back and closing forgets them.
 * Open it with `openOrderCreateDialog()`: the phone's Back button closes it.
 */
@Component({
  selector: 'app-order-create-dialog',
  host: { class: 'full-screen-dialog-page' },
  imports: [ContactDetailsComponent, OrderPlaceComponent, SelectItemComponent],
  providers: [OrderCartService],
  templateUrl: './order-create-dialog.component.html',
  styleUrl: './order-create-dialog.component.scss',
})
export class OrderCreateDialogComponent {
  protected readonly dialogRef = inject(DialogRef);

  protected readonly step = signal<OrderCreateStep>('select-item');
}

/** Opens the dialog full screen; the phone's Back button closes it too. */
export function openOrderCreateDialog(dialog: Dialog): DialogRef<unknown, OrderCreateDialogComponent> {
  return openFullScreenDialog(dialog, OrderCreateDialogComponent, 'order-create-dialog-title');
}
