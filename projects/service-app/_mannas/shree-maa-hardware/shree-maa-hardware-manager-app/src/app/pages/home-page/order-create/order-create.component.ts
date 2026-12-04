import { Dialog } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';
import { openOrderCreateDialog } from './order-create-dialog';

/**
 * The "Create order" button: a blue pill floating at the top-right of the screen, just left of the round menu
 * button. Part of the home page (signed-in only, via its route guard). Tapping it opens the full-screen
 * create-order dialog.
 */
@Component({
  selector: 'app-order-create',
  templateUrl: './order-create.component.html',
  styleUrl: './order-create.component.scss',
})
export class OrderCreateComponent {
  private readonly dialog = inject(Dialog);

  protected open() {
    openOrderCreateDialog(this.dialog);
  }
}
