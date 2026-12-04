import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, computed, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, min, readonly, required } from '@angular/forms/signals';
import { NewLot } from '../../../../stock/new-lot';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Today as "28-Nov-2026". */
export function todayLotName(): string {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}-${MONTHS[d.getMonth()]}-${d.getFullYear()}`;
}

/** In dialog order; the grid has two columns, so each pair below is one row. */
const COST_FIELDS = [
  { key: 'gstCost', label: 'GST cost', unit: 'INR' },
  { key: 'giCost', label: 'GI + GST of GI cost', unit: 'INR' },
  { key: 'loadingCost', label: 'Loading cost', unit: 'INR' },
  { key: 'unloadCost', label: 'Unload cost', unit: 'INR' },
  { key: 'transportCost', label: 'Transport cost', unit: 'INR' },
  { key: 'additionalCost', label: 'Additional cost', unit: 'INR' },
] as const;

/** Shown first in the dialog; the total cost is this plus all the costs above. */
const ITEM_COST_FIELD = { key: 'totalItemCost', label: 'Total item cost', unit: 'INR' } as const;
/** A weight, not a cost: it is not added into the total cost. */
const ITEM_WEIGHT_FIELD = { key: 'totalItemWeight', label: 'Total item weight', unit: 'kg' } as const;
const FORM_FIELDS = [ITEM_WEIGHT_FIELD, ITEM_COST_FIELD, ...COST_FIELDS] as const;

@Component({
  selector: 'app-add-lot-file-dialog',
  imports: [CdkDrag, CdkDragHandle, FormField, FormRoot],
  templateUrl: './add-lot-file-dialog.component.html',
  styleUrl: './add-lot-file-dialog.component.scss',
  host: { class: 'dialog-card' },
})
export class AddLotFileDialogComponent {
  private readonly ref = inject<DialogRef<NewLot>>(DialogRef);
  /** Set when editing an existing lot file. */
  private readonly data = inject<NewLot | null>(DIALOG_DATA, { optional: true });

  protected readonly editing = !!this.data;
  protected readonly costFields = FORM_FIELDS;
  protected readonly model = signal({
    name: this.data?.name ?? todayLotName(),
    totalItemCost: this.data?.totalItemCost ?? 0,
    totalItemWeight: this.data?.totalItemWeight ?? 0,
    giCost: this.data?.giCost ?? 0,
    transportCost: this.data?.transportCost ?? 0,
    loadingCost: this.data?.loadingCost ?? 0,
    unloadCost: this.data?.unloadCost ?? 0,
    gstCost: this.data?.gstCost ?? 0,
    additionalCost: this.data?.additionalCost ?? 0,
  });
  protected readonly totalCost = computed(() => {
    const m = this.model();
    return FORM_FIELDS.filter((c) => c.unit === 'INR').reduce((sum, c) => sum + (Number(m[c.key]) || 0), 0);
  });
  protected readonly f = form(
    this.model,
    (p) => {
      required(p.name, { message: 'File name is required.' });
      readonly(p.name, () => this.editing);
      for (const c of FORM_FIELDS) min(p[c.key], 0, { message: `${c.label} cannot be negative.` });
    },
    {
      submission: {
        action: async () => {
          const m = this.model();
          this.ref.close({
            name: m.name.trim(),
            totalItemCost: Number(m.totalItemCost) || 0,
            totalItemWeight: Number(m.totalItemWeight) || 0,
            giCost: Number(m.giCost) || 0,
            transportCost: Number(m.transportCost) || 0,
            loadingCost: Number(m.loadingCost) || 0,
            unloadCost: Number(m.unloadCost) || 0,
            gstCost: Number(m.gstCost) || 0,
            additionalCost: Number(m.additionalCost) || 0,
            totalCost: this.totalCost(),
          });
        },
      },
    },
  );

  protected cancel() {
    this.ref.close();
  }
}
