export type StockUnit = 'pc' | 'kg';

export interface StockItem {
  id: string;
  name: string;
  category?: string;
  quantity: number;
  unit: StockUnit;
  price: number;
}
