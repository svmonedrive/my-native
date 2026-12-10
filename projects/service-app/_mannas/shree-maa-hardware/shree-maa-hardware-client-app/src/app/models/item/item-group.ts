/**
 * One entry of `shree-maa-hardware/items/0_item-group.json` in the public data repo (maintained by the admin app's
 * "Item group for Client" tab). The file is a list of groups in display order; `group` holds item ids from
 * 0_item-index.json in the group's own order.
 */
export interface ItemGroup {
  groupName: string;
  /** 0 = the group's items as a full vertical (wrapping) list; 1 to MAX_ROW_COUNT = that many rows scrolling sideways. */
  rowCount: number;
  group: string[];
}

/** Most rows a group scrolls sideways in (the admin app allows 0 to this). */
export const MAX_ROW_COUNT = 4;
