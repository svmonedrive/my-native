import { Dialog } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { CdkTableModule } from '@angular/cdk/table';
import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ConfirmDialogService, ProgressBarComponent } from 'a-common-lib';

import { openDialog } from '../../../dialog-config';
import { SaveStatusService } from '../../../github/save-status.service';
import { ItemDetails, AddItemDetailsDialogComponent, ItemDetailsService, StoredItem, imageSrc } from './add-item-details-dialog';

@Component({
  selector: 'app-item-details-table',
  imports: [CdkTableModule, CdkDropList, CdkDrag, CdkDragHandle, ProgressBarComponent, DecimalPipe],
  templateUrl: './item-details-table.component.html',
  styleUrl: './item-details-table.component.scss',
})
export class ItemDetailsTableComponent {
  protected readonly details = inject(ItemDetailsService);
  private readonly status = inject(SaveStatusService);

  /** An API call is running: loading the list or saving a change. */
  protected readonly busy = computed(() => this.details.loading() || this.status.saving());

  private readonly dialog = inject(Dialog);
  private readonly confirmDialog = inject(ConfirmDialogService);

  protected readonly columns = ['index', 'id', 'name_en', 'tags', 'image', 'price', 'actions'];
  protected readonly imageSrc = imageSrc;
  protected readonly trackById = (_: number, item: StoredItem) => item.id;

  /**
   * Reorder mode: the rows as dragged so far (not saved yet), or null when not reordering. Each row shows a
   * drag handle on its left; the header button turns into a tick that saves the order.
   */
  private readonly draft = signal<StoredItem[] | null>(null);
  protected readonly reordering = computed(() => this.draft() !== null);
  /** The table shows the unsaved order while reordering. */
  protected readonly rows = computed(() => this.draft() ?? this.details.items());

  constructor() {
    this.details.load();
  }

  /** Starts reorder mode, or saves the new order (one commit, only when it changed) and leaves it. */
  protected toggleReorder() {
    const draft = this.draft();
    if (!draft) {
      this.draft.set([...this.details.items()]);
      return;
    }
    this.draft.set(null);
    const ids = draft.map((i) => i.id);
    const changed = ids.some((id, i) => id !== this.details.items()[i]?.id);
    if (changed) this.details.reorder(ids);
  }

  /**
   * On pressing a drag handle: fixes each cell's width inline. The drag preview is a copy of the row taken out
   * of the table layout, so without this its cells shrink to their content.
   */
  protected freezeCellWidths(event: PointerEvent) {
    if (!this.reordering() || !(event.target as HTMLElement).closest('.drag-handle')) return;
    for (const cell of Array.from((event.currentTarget as HTMLElement).children) as HTMLElement[]) {
      cell.style.width = `${cell.getBoundingClientRect().width}px`;
    }
  }

  protected unfreezeCellWidths(row: HTMLElement) {
    for (const cell of Array.from(row.children) as HTMLElement[]) cell.style.width = '';
  }

  /** Moves the row in the unsaved order; it is saved with the tick button. */
  protected drop(event: CdkDragDrop<StoredItem[]>) {
    const draft = this.draft();
    if (!draft || event.previousIndex === event.currentIndex) return;
    const items = [...draft];
    moveItemInArray(items, event.previousIndex, event.currentIndex);
    this.draft.set(items);
  }

  protected openAddDialog() {
    const ref = openDialog<ItemDetails>(this.dialog, AddItemDetailsDialogComponent, '34rem');
    ref.closed.subscribe((item) => {
      if (item) this.details.add(item);
    });
  }

  protected openEditDialog(item: StoredItem) {
    const data: ItemDetails = {
      id: item.id,
      nameEn: item.name_en,
      nameBn: item.name_bn,
      tags: item.tags,
      colorCode: item.color_code,
      image: item.image,
    };
    const ref = openDialog<ItemDetails>(this.dialog, AddItemDetailsDialogComponent, '34rem', data);
    ref.closed.subscribe((changed) => {
      if (changed) this.details.update(changed);
    });
  }

  protected async remove(item: StoredItem) {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete item details',
      message: `Delete item details "${item.id}"? It is removed from GitHub straight away and cannot be undone.`,
      confirmText: 'Delete',
      danger: true,
    });
    if (confirmed) this.details.remove(item.id);
  }
}
