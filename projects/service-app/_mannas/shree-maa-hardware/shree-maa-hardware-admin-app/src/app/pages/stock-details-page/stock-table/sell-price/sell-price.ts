/** Amount per item id. */
export type AmountById = Record<string, number>;

/** `info` of the lot file (cost figures). */
export type LotInfo = Record<string, unknown>;

/** Switches of the calculation. */
export interface SellPriceOptions {
  /** Add the lot's GST cost into the item cost (step 7). */
  includeGst: boolean;
}

/** How the cost of one item was built up. Grows by one field for each step added. */
export interface ItemCostBreakdown {
  /** The stock row's itemId (unique within a lot). */
  itemId: string;
  quantity: number;
  /** The item's share of the lot weight, in kg (see itemWeights). */
  weight: number;
  /** Step 1: the raw item cost (quantity x buy price). */
  rawCost: number;
  /** Step 2: the item's share of the transport cost. */
  transportCost: number;
  /** The lot's transport cost per kg (the rate the item's weight is multiplied with). */
  transportPerKg: number;
  /** The whole lot's transport cost (the amount that is split). */
  lotTransportCost: number;
  /** The total weight of all the items of the lot, in kg (what it is split over). */
  lotWeight: number;
  /** Step 3: the item's share of the loading cost. */
  loadingCost: number;
  /** The lot's loading cost per kg (the rate the item's weight is multiplied with). */
  loadingPerKg: number;
  /** The whole lot's loading cost (the amount that is split). */
  lotLoadingCost: number;
  /** Step 4: the item's share of the unload cost. */
  unloadCost: number;
  /** The lot's unload cost per kg (the rate the item's weight is multiplied with). */
  unloadPerKg: number;
  /** The whole lot's unload cost (the amount that is split). */
  lotUnloadCost: number;
  /** Step 5: the item's share of the additional cost. */
  additionalCost: number;
  /** The lot's additional cost per kg (the rate the item's weight is multiplied with). */
  additionalPerKg: number;
  /** The whole lot's additional cost (the amount that is split). */
  lotAdditionalCost: number;
  /** Step 6: the item's share of the GI cost (0 for items that did not go for GI). */
  giCost: number;
  /** Step 7: the item's share of the GST cost (split by raw cost). */
  gstCost: number;
  /** Steps 1-7 added together: the neutral cost (no profit). */
  totalCost: number;
  /** totalCost / quantity: the neutral cost of one kg (or one piece). */
  costPerUnit: number;
  /** Step 8: the profit (2% of the neutral cost). */
  profitAmount: number;
  /** The final sell amount: neutral cost + profit. */
  sellTotal: number;
  /** sellTotal / quantity: the final sell price of one kg (or one piece). */
  sellPerUnit: number;
}
