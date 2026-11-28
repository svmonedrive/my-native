import { Dialog } from '@angular/cdk/dialog';
import { CdkMenuModule } from '@angular/cdk/menu';
import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';

import { openDialog } from '../../../dialogs/dialog-config';
import { ItemDetails, ItemDetailsDialogComponent, ItemDetailsService } from '../../../dialogs/item-details-dialog';
import { LotFileDialogComponent, NewLot } from '../../../dialogs/lot-file-dialog';
import { TokenDialogComponent } from '../../../dialogs/token-dialog';
import { StockService } from '../../../stock/stock.service';

@Component({
  imports: [CdkMenuModule, DatePipe],
  selector: 'app-header-toolbar',
  templateUrl: './header-toolbar.component.html',
  styleUrl: './header-toolbar.component.scss',
})
export class HeaderToolbarComponent {
  protected readonly stock = inject(StockService);

  private readonly itemDetails = inject(ItemDetailsService);
  private readonly dialog = inject(Dialog);

  protected openLotDialog() {
    const ref = openDialog<NewLot>(this.dialog, LotFileDialogComponent, '34rem');
    ref.closed.subscribe((lot) => {
      if (lot) this.stock.createLotFile(lot);
    });
  }

  protected openItemDetailsDialog() {
    const ref = openDialog<ItemDetails>(this.dialog, ItemDetailsDialogComponent, '34rem');
    ref.closed.subscribe((details) => {
      if (details) this.itemDetails.add(details);
    });
  }

  protected openTokenDialog() {
    const ref = openDialog<boolean>(this.dialog, TokenDialogComponent, '28rem');
    ref.closed.subscribe((saved) => {
      if (saved) this.stock.load();
    });
  }
}
