export type StockUnit = 'pc' | 'kg';

export interface StockItem {
  id: string;
  name: string;
  category?: string;
  quantity: number;
  unit: StockUnit;
  price: number;
  /** Whether the GI has been added for this item (older lot files do not have it). */
  giAdded?: boolean;
  /** Final sell price per kg / per piece, stored once the sell price is calculated (profit included). */
  sellPrice?: number;
  /** Neutral cost per kg / per piece (no profit), stored together with sellPrice. */
  neutralPrice?: number;
}
