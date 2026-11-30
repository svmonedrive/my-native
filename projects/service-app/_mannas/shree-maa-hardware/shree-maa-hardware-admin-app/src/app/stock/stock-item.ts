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
}
