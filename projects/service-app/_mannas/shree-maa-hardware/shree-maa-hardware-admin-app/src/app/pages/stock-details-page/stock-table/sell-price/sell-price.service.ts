import { Injectable, signal } from '@angular/core';

import { StockItem } from '../../../../stock/stock-item';
import { AmountById, ItemCostBreakdown, LotInfo, SellPriceOptions } from './sell-price';

/** Rounds to paise. */
const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

/** Profit added on top of the neutral cost of every item. */
export const PROFIT_RATE = 0.02;

/** "Rs. 1,23,456.78" (Indian grouping). */
const rs = (n: number): string => `Rs. ${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
/** "21,940 kg" (up to 2 decimals). */
const kg = (n: number): string => `${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })} kg`;

/** A number from the lot info; 0 when missing. */
const infoNumber = (info: LotInfo, key: string): number => {
  const v = info[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : 0;
};

/**
 * Sell price calculation of the stock table, built one step at a time.
 *
 * Every step is a small pure method: it takes the items and the lot info and returns the amount that
 * belongs to each item, keyed by item id. `calculateSellPrices` is the master: it calls the steps in
 * order and puts their results together into one breakdown per item.
 * Adding a new cost = write one more step method and call it from the master.
 */
@Injectable({ providedIn: 'root' })
export class SellPriceService {
  /** The switches of the calculation; shared, so a button anywhere in the page can flip them. */
  readonly options = signal<SellPriceOptions>({ includeGst: true });

  /** Turns the GST cost on or off in the item cost. */
  toggleGst(): void {
    this.options.update((o) => ({ ...o, includeGst: !o.includeGst }));
  }

  /** Master: runs every step and returns the cost breakdown of each item, in table order. */
  calculateSellPrices(items: StockItem[], info: LotInfo, options: SellPriceOptions): ItemCostBreakdown[] {
    const weights = this.itemWeights(items, info);
    const raw = this.rawItemCosts(items);
    const transport = this.transportCosts(items, info);
    const loading = this.loadingCosts(items, info);
    const unload = this.unloadCosts(items, info);
    const additional = this.additionalCosts(items, info);
    const gi = this.giCosts(items, info);
    const gst = options.includeGst ? this.gstCosts(items, info) : {};

    // The neutral cost (everything we paid) of each item; the profit is worked out on top of it.
    const neutral: AmountById = {};
    for (const item of items) {
      neutral[item.itemId] = round2(
        (raw[item.itemId] ?? 0) + (transport[item.itemId] ?? 0) + (loading[item.itemId] ?? 0) + (unload[item.itemId] ?? 0) +
          (additional[item.itemId] ?? 0) + (gi[item.itemId] ?? 0) + (gst[item.itemId] ?? 0),
      );
    }
    const profit = this.profitAmounts(neutral);
    // Transport is split by weight, so the lot's transport cost per kg is the rate behind every item's share.
    const lotWeight = Object.values(weights).reduce((sum, w) => sum + w, 0);
    const lotTransportCost = infoNumber(info, 'transportCost');
    const transportPerKg = lotWeight > 0 ? lotTransportCost / lotWeight : 0;
    const lotLoadingCost = infoNumber(info, 'loadingCost');
    const loadingPerKg = lotWeight > 0 ? lotLoadingCost / lotWeight : 0;
    const lotUnloadCost = infoNumber(info, 'unloadCost');
    const unloadPerKg = lotWeight > 0 ? lotUnloadCost / lotWeight : 0;
    const lotAdditionalCost = infoNumber(info, 'additionalCost');
    const additionalPerKg = lotWeight > 0 ? lotAdditionalCost / lotWeight : 0;

    return items.map((item) => {
      const rawCost = raw[item.itemId] ?? 0;
      const transportCost = transport[item.itemId] ?? 0;
      const loadingCost = loading[item.itemId] ?? 0;
      const unloadCost = unload[item.itemId] ?? 0;
      const additionalCost = additional[item.itemId] ?? 0;
      const giCost = gi[item.itemId] ?? 0;
      const gstCost = gst[item.itemId] ?? 0;
      const totalCost = neutral[item.itemId];
      const profitAmount = profit[item.itemId] ?? 0;
      const sellTotal = round2(totalCost + profitAmount);
      return {
        itemId: item.itemId,
        quantity: item.quantity,
        weight: round2(weights[item.itemId] ?? 0),
        rawCost,
        transportCost,
        transportPerKg: round2(transportPerKg),
        lotTransportCost,
        lotWeight: round2(lotWeight),
        loadingCost,
        loadingPerKg: round2(loadingPerKg),
        lotLoadingCost,
        unloadCost,
        unloadPerKg: round2(unloadPerKg),
        lotUnloadCost,
        additionalCost,
        additionalPerKg: round2(additionalPerKg),
        lotAdditionalCost,
        giCost,
        gstCost,
        totalCost,
        costPerUnit: item.quantity > 0 ? round2(totalCost / item.quantity) : 0,
        profitAmount,
        sellTotal,
        sellPerUnit: item.quantity > 0 ? round2(sellTotal / item.quantity) : 0,
      };
    });
  }

  /**
   * Problems that make the sell prices wrong without it being visible in the prices themselves, as
   * sentences for the user (empty when all is well):
   * - a lot cost that is not charged to any item (e.g. a GI cost but no item marked "GI added"), so the
   *   sell prices are too low by that amount;
   * - the items' buy cost (quantity x price) not adding up to the lot's Total item cost;
   * - the items' weight not adding up to the lot's Total item weight (the weight based costs are split
   *   over the items' weight, so the per kg rates are off).
   * Lot figures left at 0 are taken as "not entered" and not compared.
   */
  lotWarnings(items: StockItem[], info: LotInfo, options: SellPriceOptions): string[] {
    if (!items.length) return [];
    const warnings: string[] = [];
    const out = this.calculateSellPrices(items, info, options);
    const sum = (pick: (b: ItemCostBreakdown) => number) => round2(out.reduce((s, b) => s + pick(b), 0));
    const lotWeight = sum((b) => b.weight);

    const reasonByWeight =
      "the items have no weight (piece items only get a weight from the lot's Total item weight).";
    const charged: { key: string; label: string; share: number; reason: string }[] = [
      { key: 'transportCost', label: 'Transport cost', share: sum((b) => b.transportCost), reason: reasonByWeight },
      { key: 'loadingCost', label: 'Loading cost', share: sum((b) => b.loadingCost), reason: reasonByWeight },
      { key: 'unloadCost', label: 'Unload cost', share: sum((b) => b.unloadCost), reason: reasonByWeight },
      { key: 'additionalCost', label: 'Additional cost', share: sum((b) => b.additionalCost), reason: reasonByWeight },
      {
        key: 'giCost',
        label: 'GI + GST of GI cost',
        share: sum((b) => b.giCost),
        reason: items.some((i) => i.giAdded)
          ? 'the items marked "GI added" have no weight.'
          : 'no item is marked "GI added" = Yes.',
      },
    ];
    if (options.includeGst) {
      charged.push({ key: 'gstCost', label: 'GST cost', share: sum((b) => b.gstCost), reason: 'the items have no buy cost.' });
    }
    for (const c of charged) {
      const missing = round2(infoNumber(info, c.key) - c.share);
      if (missing > 0) warnings.push(`${c.label} ${rs(missing)} is not in any sell price: ${c.reason}`);
    }

    const lotItemCost = infoNumber(info, 'totalItemCost');
    const itemCost = sum((b) => b.rawCost);
    if (lotItemCost > 0 && Math.abs(itemCost - lotItemCost) >= 0.01) {
      warnings.push(
        `The items' buy cost adds up to ${rs(itemCost)}, but the lot's Total item cost is ${rs(lotItemCost)} ` +
          `(${rs(Math.abs(itemCost - lotItemCost))} ${itemCost > lotItemCost ? 'more' : 'less'}). Check the quantities and prices, or the lot figures.`,
      );
    }

    const lotItemWeight = infoNumber(info, 'totalItemWeight');
    if (lotItemWeight > 0 && Math.abs(lotWeight - lotItemWeight) >= 0.01) {
      warnings.push(
        `The items weigh ${kg(lotWeight)}, but the lot's Total item weight is ${kg(lotItemWeight)}. ` +
          `The costs split by weight are shared over the items' ${kg(lotWeight)}, so their per kg rates are off.`,
      );
    }
    return warnings;
  }

  /** Step 8: the profit, 2% of the neutral cost of each item. */
  private profitAmounts(neutralCosts: AmountById): AmountById {
    const profit: AmountById = {};
    for (const id of Object.keys(neutralCosts)) profit[id] = round2(neutralCosts[id] * PROFIT_RATE);
    return profit;
  }

  /** Step 1: raw cost of each item = quantity x buy price (the price is per kg or per piece). */
  private rawItemCosts(items: StockItem[]): AmountById {
    const costs: AmountById = {};
    for (const item of items) costs[item.itemId] = round2(item.quantity * item.price);
    return costs;
  }

  /** Step 2: the transport cost of the lot, split by weight. */
  private transportCosts(items: StockItem[], info: LotInfo): AmountById {
    return this.distributeProportionally(infoNumber(info, 'transportCost'), this.itemWeights(items, info));
  }

  /** Step 3: the loading cost of the lot, split by weight. */
  private loadingCosts(items: StockItem[], info: LotInfo): AmountById {
    return this.distributeProportionally(infoNumber(info, 'loadingCost'), this.itemWeights(items, info));
  }

  /** Step 4: the unload cost of the lot, split by weight. */
  private unloadCosts(items: StockItem[], info: LotInfo): AmountById {
    return this.distributeProportionally(infoNumber(info, 'unloadCost'), this.itemWeights(items, info));
  }

  /** Step 5: the additional cost of the lot, split by weight. */
  private additionalCosts(items: StockItem[], info: LotInfo): AmountById {
    return this.distributeProportionally(infoNumber(info, 'additionalCost'), this.itemWeights(items, info));
  }

  /**
   * Step 6: the GI cost of the lot ("GI + GST of GI cost"). The raw items went for GI, so only the items
   * marked "GI added" carry it, split between them by weight. Other items get 0.
   */
  private giCosts(items: StockItem[], info: LotInfo): AmountById {
    const weights = this.itemWeights(items, info);
    const giWeights: AmountById = {};
    for (const item of items) {
      if (item.giAdded) giWeights[item.itemId] = weights[item.itemId];
    }
    return this.distributeProportionally(infoNumber(info, 'giCost'), giWeights);
  }

  /**
   * Step 7: the GST cost of the lot, added to the item cost. We never charge GST separately to the
   * customer, so the GST we pay on the purchase has to be recovered through the price. GST is charged on
   * the value of the goods, so it is split between all the items in proportion to their raw cost.
   */
  private gstCosts(items: StockItem[], info: LotInfo): AmountById {
    return this.distributeProportionally(infoNumber(info, 'gstCost'), this.rawItemCosts(items));
  }

  /**
   * Weight of each item in kg, used to split the weight based costs.
   * - kg items: the quantity is the weight.
   * - piece items: only the lot total (`totalItemWeight`, pieces included) is known, so the weight left
   *   after the kg items is shared between the piece items in proportion to their piece count.
   *   (Exact when there is one piece item; an approximation when there are several.)
   * If the kg items already weigh more than the lot total, the piece items get 0.
   */
  private itemWeights(items: StockItem[], info: LotInfo): AmountById {
    const weights: AmountById = {};
    let kgWeight = 0;
    let pieces = 0;
    for (const item of items) {
      if (item.unit === 'kg') {
        weights[item.itemId] = item.quantity;
        kgWeight += item.quantity;
      } else {
        pieces += item.quantity;
      }
    }
    const leftover = Math.max(0, infoNumber(info, 'totalItemWeight') - kgWeight);
    for (const item of items) {
      if (item.unit !== 'kg') weights[item.itemId] = pieces > 0 ? (leftover * item.quantity) / pieces : 0;
    }
    return weights;
  }

  /**
   * Helper for all the splits: divides `total` between the items in proportion to `basis` (the weight
   * of each item for the weight based costs, the raw cost for the GST). Each share is rounded to paise
   * and the rounding difference goes to the item with the biggest basis, so the shares always add up to
   * exactly `total`. When the basis is all 0 there is nothing to split on: all 0.
   */
  private distributeProportionally(total: number, basis: AmountById): AmountById {
    const ids = Object.keys(basis);
    const result: AmountById = Object.fromEntries(ids.map((id) => [id, 0]));
    const basisSum = ids.reduce((sum, id) => sum + basis[id], 0);
    if (!ids.length || basisSum <= 0 || total === 0) return result;

    for (const id of ids) result[id] = round2((total * basis[id]) / basisSum);
    const biggest = ids.reduce((a, b) => (basis[b] > basis[a] ? b : a));
    const difference = round2(total - ids.reduce((sum, id) => sum + result[id], 0));
    result[biggest] = round2(result[biggest] + difference);
    return result;
  }
}
