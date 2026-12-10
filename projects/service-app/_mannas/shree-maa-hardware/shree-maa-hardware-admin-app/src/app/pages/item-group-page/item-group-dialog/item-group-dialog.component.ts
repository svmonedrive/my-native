import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, computed, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, required, validate } from '@angular/forms/signals';

import { StoredItem } from '../../item-details-page/item-details-table/add-item-details-dialog';
import { ItemGroup, MAX_ROW_COUNT, sameGroupName } from '../item-group.service';

export interface ItemGroupDialogData {
  /** The group to edit; null for a new one. */
  group: ItemGroup | null;
  /** Items of items/0_item-index.json, offered as chips in this order. */
  items: StoredItem[];
  /** Names of the other groups: the name must differ from each. */
  otherNames: string[];
}

/** A chip of the dialog: an item of the list, or an id of this group that is no longer in the list. */
interface ItemChip {
  id: string;
  name: string;
  nameBn: string;
  missing: boolean;
}

/**
 * Adds or edits an item group: its name, its row count (how the client shows it) and its items picked as
 * chips. Closes with the group, or nothing.
 * The group keeps its own item order (set on the page by dragging); a newly picked item goes at the end.
 */
@Component({
  selector: 'app-item-group-dialog',
  imports: [CdkDrag, CdkDragHandle, FormField, FormRoot],
  templateUrl: './item-group-dialog.component.html',
  styleUrl: './item-group-dialog.component.scss',
  host: { class: 'dialog-card large' },
})
export class ItemGroupDialogComponent {
  private readonly ref = inject<DialogRef<ItemGroup>>(DialogRef);
  protected readonly data = inject<ItemGroupDialogData>(DIALOG_DATA);

  protected readonly editing = !!this.data.group;
  protected readonly maxRowCount = MAX_ROW_COUNT;
  /** The select's choices, 0 to MAX_ROW_COUNT: nothing else can be picked, so the row count needs no validation. */
  protected readonly rowCounts = Array.from({ length: MAX_ROW_COUNT + 1 }, (_, n) => n);
  /** A new group starts as the full vertical list (0). */
  protected readonly model = signal<ItemGroup>({
    groupName: this.data.group?.groupName ?? '',
    rowCount: this.data.group?.rowCount ?? 0,
    group: [...(this.data.group?.group ?? [])],
  });

  /** Every item of the list, then this group's ids that are no longer in it (so they can be taken out). */
  protected readonly chips: ItemChip[] = [
    ...this.data.items.map((i) => ({ id: i.id, name: i.name_en, nameBn: i.name_bn, missing: false })),
    ...(this.data.group?.group ?? [])
      .filter((id) => !this.data.items.some((i) => i.id === id))
      .map((id) => ({ id, name: id, nameBn: '', missing: true })),
  ];

  protected readonly picked = computed(() => new Set(this.model().group));

  protected readonly f = form(
    this.model,
    (p) => {
      required(p.groupName, { message: 'Group name is required.' });
      validate(p.groupName, ({ value }) => {
        const name = value().trim();
        if (!name) return { kind: 'blank', message: 'Group name is required.' };
        return this.data.otherNames.some((n) => sameGroupName(n, name))
          ? { kind: 'taken', message: `A group named "${name}" already exists.` }
          : null;
      });
    },
    {
      submission: {
        action: async () => {
          const m = this.model();
          this.ref.close({ groupName: m.groupName.trim(), rowCount: m.rowCount, group: m.group });
        },
      },
    },
  );

  /** A select's value is text: stored as the number it shows. */
  protected setRowCount(event: Event) {
    const rowCount = Number((event.target as HTMLSelectElement).value);
    this.model.update((m) => ({ ...m, rowCount }));
  }

  protected toggle(id: string) {
    this.model.update((m) => ({ ...m, group: m.group.includes(id) ? m.group.filter((g) => g !== id) : [...m.group, id] }));
  }

  protected cancel() {
    this.ref.close();
  }
}
