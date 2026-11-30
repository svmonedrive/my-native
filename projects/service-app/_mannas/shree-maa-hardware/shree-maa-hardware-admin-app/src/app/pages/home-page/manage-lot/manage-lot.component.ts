import { Dialog } from '@angular/cdk/dialog';
import { CdkMenuModule } from '@angular/cdk/menu';
import { Component, inject } from '@angular/core';

import { openDialog } from '../../../dialog-config';
import { GithubApiService } from '../../../github/github-api.service';
import { SaveStatusService } from '../../../github/save-status.service';
import { NewLot } from '../../../stock/new-lot';
import { StockService } from '../../../stock/stock.service';
import { AddLotFileDialogComponent, LotFileService } from './add-lot-file-dialog';

@Component({
  selector: 'app-manage-lot',
  imports: [CdkMenuModule],
  templateUrl: './manage-lot.component.html',
  styleUrl: './manage-lot.component.scss',
})
export class ManageLotComponent {
  protected readonly stock = inject(StockService);
  protected readonly github = inject(GithubApiService);
  protected readonly status = inject(SaveStatusService);
  private readonly lotFiles = inject(LotFileService);
  private readonly dialog = inject(Dialog);

  protected selectLot(lot: string) {
    if (lot === this.stock.selectedLot()) return;
    if (this.stock.dirty() && !confirm('Discard unsaved changes and switch lot?')) return;
    this.stock.selectLot(lot);
  }

  protected openLotDialog() {
    const ref = openDialog<NewLot>(this.dialog, AddLotFileDialogComponent, '34rem');
    ref.closed.subscribe((lot) => {
      if (lot) this.lotFiles.create(lot);
    });
  }
}
