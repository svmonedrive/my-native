import { Dialog } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';
import { MenuTogglesService } from '../../../services/menu-toggles';
import { openOrderCreateDialog } from './order-create-dialog';

/**
 * The "Create order" button: a blue floating action button at the bottom-right of the screen.
 * Part of the home page (signed-in only, via its route guard). Tapping it opens the full-screen
 * create-order dialog. Hidden while the ⋮ menu's Create order toggle is off.
 */
@Component({
  selector: 'app-order-create',
  templateUrl: './order-create.component.html',
  styleUrl: './order-create.component.scss',
})
export class OrderCreateComponent {
  private readonly dialog = inject(Dialog);
  protected readonly toggles = inject(MenuTogglesService);

  protected open() {
    openOrderCreateDialog(this.dialog);
  }
}
