import { Dialog } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { Component, computed, inject, signal } from '@angular/core';
import { ConfirmDialogService, ProgressBarComponent } from 'a-common-lib';

import { openDialog } from '../../dialog-config';
import { SaveStatusService } from '../../github/save-status.service';
import { ItemDetailsService, StoredItem } from '../item-details-page/item-details-table/add-item-details-dialog';
import { ItemGroupDialogComponent, ItemGroupDialogData } from './item-group-dialog';
import { ItemGroup, ItemGroupService, rowCountLabel } from './item-group.service';

/**
 * The client's item groups (items/0_item-group.json): one card per group with its items, and the items that are
 * in no group. Groups are added, edited (name and items) and deleted here; each change is one commit.
 * Reorder mode: the cards are dragged by their handle and the item chips inside a card by themselves; the tick
 * saves both orders in one commit.
 */
@Component({
  selector: 'app-item-group-page',
  imports: [ProgressBarComponent, CdkDropList, CdkDrag, CdkDragHandle],
  templateUrl: './item-group-page.component.html',
  styleUrl: './item-group-page.component.scss',
})
export class ItemGroupPageComponent {
  protected readonly groups = inject(ItemGroupService);
  /** The item list (items/0_item-index.json), shared with the Item details tab: names and colours of the ids. */
  protected readonly details = inject(ItemDetailsService);
  private readonly status = inject(SaveStatusService);
  private readonly dialog = inject(Dialog);
  private readonly confirmDialog = inject(ConfirmDialogService);

  protected readonly busy = computed(() => this.groups.loading() || this.details.loading() || this.status.saving());
  protected readonly busyLabel = computed(() =>
    this.groups.loading() ? 'Loading item groups' : this.details.loading() ? 'Loading item details' : 'Saving item groups',
  );

  protected readonly rowCountLabel = rowCountLabel;

  private readonly itemById = computed(() => new Map(this.details.items().map((i) => [i.id, i])));

  /** Reorder mode: the groups as dragged so far (not saved yet), or null when not reordering. */
  private readonly draft = signal<ItemGroup[] | null>(null);
  protected readonly reordering = computed(() => this.draft() !== null);
  /** The cards show the unsaved order while reordering. */
  protected readonly shown = computed(() => this.draft() ?? this.groups.groups());

  /** Items of the list that are in no group, in list order. */
  protected readonly ungrouped = computed(() => {
    const grouped = new Set(this.groups.groups().flatMap((g) => g.group));
    return this.details.items().filter((i) => !grouped.has(i.id));
  });

  constructor() {
    this.groups.load();
    this.details.ensureLoaded();
  }

  /** The item with this id, or undefined when it is no longer in the item list. */
  protected item(id: string): StoredItem | undefined {
    return this.itemById().get(id);
  }

  /** Starts reorder mode, or saves the new order (one commit, only when it changed) and leaves it. */
  protected toggleReorder() {
    const draft = this.draft();
    if (!draft) {
      this.draft.set(this.groups.groups().map((g) => ({ ...g, group: [...g.group] })));
      return;
    }
    this.draft.set(null);
    if (JSON.stringify(draft) !== JSON.stringify(this.groups.groups())) this.groups.reorder(draft);
  }

  /** Moves a group card in the unsaved order. */
  protected dropGroup(event: CdkDragDrop<ItemGroup[]>) {
    if (event.previousIndex === event.currentIndex) return;
    this.draft.update((groups) => {
      if (!groups) return groups;
      const next = [...groups];
      moveItemInArray(next, event.previousIndex, event.currentIndex);
      return next;
    });
  }

  /** Moves an item inside its group in the unsaved order (items never move to another group). */
  protected dropItem(groupIndex: number, event: CdkDragDrop<string[]>) {
    if (event.previousIndex === event.currentIndex) return;
    this.draft.update(
      (groups) =>
        groups?.map((g, i) => {
          if (i !== groupIndex) return g;
          const ids = [...g.group];
          moveItemInArray(ids, event.previousIndex, event.currentIndex);
          return { ...g, group: ids };
        }) ?? null,
    );
  }

  protected openAddDialog() {
    this.openGroupDialog(null).closed.subscribe((group) => {
      if (group) this.groups.add(group);
    });
  }

  protected openEditDialog(group: ItemGroup) {
    this.openGroupDialog(group).closed.subscribe((changed) => {
      if (changed) this.groups.update(group.groupName, changed);
    });
  }

  protected async remove(group: ItemGroup) {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete item group',
      message: `Delete item group "${group.groupName}"? Its items stay in the item list. It is removed from GitHub straight away and cannot be undone.`,
      confirmText: 'Delete',
      danger: true,
    });
    if (confirmed) this.groups.remove(group.groupName);
  }

  private openGroupDialog(group: ItemGroup | null) {
    const data: ItemGroupDialogData = {
      group,
      items: this.details.items(),
      otherNames: this.groups.groups().filter((g) => g !== group).map((g) => g.groupName),
    };
    return openDialog<ItemGroup>(this.dialog, ItemGroupDialogComponent, '40rem', data);
  }
}
