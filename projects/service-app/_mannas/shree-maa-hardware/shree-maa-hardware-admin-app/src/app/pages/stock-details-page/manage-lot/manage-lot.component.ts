import { Dialog } from '@angular/cdk/dialog';
import { CdkMenuModule } from '@angular/cdk/menu';
import { DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { AccordionComponent, ConfirmDialogService } from 'a-common-lib';

import { openDialog } from '../../../dialog-config';
import { GithubApiService } from '../../../github/github-api.service';
import { SaveStatusService } from '../../../github/save-status.service';
import { NewLot } from '../../../stock/new-lot';
import { StockService } from '../../../stock/stock.service';
import { SellPriceService } from '../stock-table/sell-price';
import { AddLotFileDialogComponent, LotFileService } from './add-lot-file-dialog';
import { DeleteLotData, DeleteLotDialogComponent } from './delete-lot-dialog';

const COST_FIELDS = [
  { key: 'totalItemCost', label: 'Total item cost' },
  { key: 'giCost', label: 'GI + GST of GI cost' },
  { key: 'transportCost', label: 'Transport cost' },
  { key: 'loadingCost', label: 'Loading cost' },
  { key: 'unloadCost', label: 'Unload cost' },
  { key: 'gstCost', label: 'GST cost' },
  { key: 'additionalCost', label: 'Additional cost' },
];

@Component({
  selector: 'app-manage-lot',
  imports: [AccordionComponent, CdkMenuModule, DecimalPipe],
  templateUrl: './manage-lot.component.html',
  styleUrl: './manage-lot.component.scss',
})
export class ManageLotComponent {
  protected readonly stock = inject(StockService);
  protected readonly github = inject(GithubApiService);
  protected readonly status = inject(SaveStatusService);
  protected readonly sellPrice = inject(SellPriceService);
  private readonly lotFiles = inject(LotFileService);
  private readonly dialog = inject(Dialog);
  private readonly confirmDialog = inject(ConfirmDialogService);

  /** Cost figures of the loaded lot file, empty when the lot has none. */
  protected readonly infoRows = computed(() => {
    const info = this.stock.info();
    return COST_FIELDS.map((f) => ({ label: f.label, value: typeof info[f.key] === 'number' ? (info[f.key] as number) : 0 }));
  });

  protected readonly totalCost = computed(() => {
    const total = this.stock.info()['totalCost'];
    return typeof total === 'number' ? total : 0;
  });

  protected readonly totalWeight = computed(() => {
    const weight = this.stock.info()['totalItemWeight'];
    return typeof weight === 'number' ? weight : 0;
  });

  protected async selectLot(lot: string) {
    if (lot === this.stock.selectedLot()) return;
    if (this.stock.dirty()) {
      const confirmed = await this.confirmDialog.confirm({
        title: 'Discard unsaved changes?',
        message: `Lot "${this.stock.selectedLot()}" has changes that are not saved to GitHub. Switching to "${lot}" discards them.`,
        confirmText: 'Discard and switch',
        cancelText: 'Keep editing',
        danger: true,
      });
      if (!confirmed) return;
    }
    this.stock.selectLot(lot);
  }

  protected openEditDialog() {
    const info = this.stock.info();
    const num = (key: string) => (typeof info[key] === 'number' ? (info[key] as number) : 0);
    const data: NewLot = {
      name: this.stock.selectedLot(),
      totalItemCost: num('totalItemCost'),
      totalItemWeight: num('totalItemWeight'),
      giCost: num('giCost'),
      transportCost: num('transportCost'),
      loadingCost: num('loadingCost'),
      unloadCost: num('unloadCost'),
      gstCost: num('gstCost'),
      additionalCost: num('additionalCost'),
      totalCost: num('totalCost'),
    };
    const ref = openDialog<NewLot>(this.dialog, AddLotFileDialogComponent, '34rem', data);
    ref.closed.subscribe((lot) => {
      if (!lot) return;
      const { name, ...costs } = lot;
      this.stock.updateInfo({ ...info, ...costs });
    });
  }

  /** Asks for a reason first (see DeleteLotDialogComponent), then deletes the selected lot file. */
  protected deleteLot() {
    const name = this.stock.selectedLot();
    const data: DeleteLotData = { name, itemCount: this.stock.items().length, unsaved: this.stock.dirty() };
    const ref = openDialog<string>(this.dialog, DeleteLotDialogComponent, '28rem', data);
    ref.closed.subscribe((reason) => {
      if (reason) this.lotFiles.remove(name, reason);
    });
  }

  protected openLotDialog() {
    const ref = openDialog<NewLot>(this.dialog, AddLotFileDialogComponent, '34rem');
    ref.closed.subscribe((lot) => {
      if (lot) this.lotFiles.create(lot);
    });
  }
}
