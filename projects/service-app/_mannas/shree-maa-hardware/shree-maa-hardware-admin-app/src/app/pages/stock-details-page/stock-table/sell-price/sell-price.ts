/** Amount per item id. */
export type AmountById = Record<string, number>;

/** `info` of the lot file (cost figures). */
export type LotInfo = Record<string, unknown>;

/** Switches of the calculation. */
export interface SellPriceOptions {
  /** Add the lot's GST cost into the item cost (step 6). */
  includeGst: boolean;
}

/** How the cost of one item was built up. Grows by one field for each step added. */
export interface ItemCostBreakdown {
  id: string;
  quantity: number;
  /** The item's share of the lot weight, in kg (see itemWeights). */
  weight: number;
  /** Step 1: the raw item cost (quantity x buy price). */
  rawCost: number;
  /** Step 2: the item's share of the transport cost. */
  transportCost: number;
  /** Step 3: the item's share of the unload cost. */
  unloadCost: number;
  /** Step 4: the item's share of the additional cost. */
  additionalCost: number;
  /** Step 5: the item's share of the GI cost (0 for items that did not go for GI). */
  giCost: number;
  /** Step 6: the item's share of the GST cost (split by raw cost). */
  gstCost: number;
  /** Steps 1-6 added together: the neutral cost (no profit). */
  totalCost: number;
  /** totalCost / quantity: the neutral cost of one kg (or one piece). */
  costPerUnit: number;
  /** Step 7: the profit (2% of the neutral cost). */
  profitAmount: number;
  /** The final sell amount: neutral cost + profit. */
  sellTotal: number;
  /** sellTotal / quantity: the final sell price of one kg (or one piece). */
  sellPerUnit: number;
}
