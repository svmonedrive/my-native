export type StockUnit = 'pc' | 'kg';

/** The units in the order the Kgs | Pcs switches show them. */
export const STOCK_UNITS: { value: StockUnit; label: string }[] = [
  { value: 'kg', label: 'Kgs' },
  { value: 'pc', label: 'Pcs' },
];

export interface StockItem {
  /**
   * Id of the item in items/0_item-index.json (fixed for life); its names, tags and picture are looked up from there.
   * Also the row's key: an item is in a lot at most once (the add dialog does not offer items already in it).
   */
  itemId: string;
  /** English name at the time of the last save, only shown when the item is no longer in item details. */
  name: string;
  quantity: number;
  unit: StockUnit;
  price: number;
  /** Whether the GI has been added for this item (older lot files do not have it). */
  giAdded?: boolean;
  /** Whether GST applies to this item (older lot files do not have it). */
  gstAdded?: boolean;
  /** Final sell price per kg / per piece, stored once the sell price is calculated (profit included). */
  sellPrice?: number;
  /** Neutral cost per kg / per piece (no profit), stored together with sellPrice. */
  neutralPrice?: number;
}
