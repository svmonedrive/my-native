import { Injectable } from '@angular/core';

import { StockItem } from '../../../../stock/stock-item';
import { AmountById, ItemCostBreakdown, LotInfo } from './sell-price';

/** Rounds to paise. */
const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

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
  /** Master: runs every step and returns the cost breakdown of each item, in table order. */
  calculateSellPrices(items: StockItem[], info: LotInfo): ItemCostBreakdown[] {
    const weights = this.itemWeights(items, info);
    const raw = this.rawItemCosts(items);
    const transport = this.transportCosts(items, info);
    const unload = this.unloadCosts(items, info);
    const additional = this.additionalCosts(items, info);
    const gi = this.giCosts(items, info);

    return items.map((item) => {
      const rawCost = raw[item.id] ?? 0;
      const transportCost = transport[item.id] ?? 0;
      const unloadCost = unload[item.id] ?? 0;
      const additionalCost = additional[item.id] ?? 0;
      const giCost = gi[item.id] ?? 0;
      // Later steps are added to this sum, one by one.
      const totalCost = round2(rawCost + transportCost + unloadCost + additionalCost + giCost);
      return {
        id: item.id,
        quantity: item.quantity,
        weight: round2(weights[item.id] ?? 0),
        rawCost,
        transportCost,
        unloadCost,
        additionalCost,
        giCost,
        totalCost,
        costPerUnit: item.quantity > 0 ? round2(totalCost / item.quantity) : 0,
      };
    });
  }

  /** Step 1: raw cost of each item = quantity x buy price (the price is per kg or per piece). */
  private rawItemCosts(items: StockItem[]): AmountById {
    const costs: AmountById = {};
    for (const item of items) costs[item.id] = round2(item.quantity * item.price);
    return costs;
  }

  /** Step 2: the transport cost of the lot, split by weight. */
  private transportCosts(items: StockItem[], info: LotInfo): AmountById {
    return this.distributeByWeight(infoNumber(info, 'transportCost'), this.itemWeights(items, info));
  }

  /** Step 3: the unload cost of the lot, split by weight. */
  private unloadCosts(items: StockItem[], info: LotInfo): AmountById {
    return this.distributeByWeight(infoNumber(info, 'unloadCost'), this.itemWeights(items, info));
  }

  /** Step 4: the additional cost of the lot, split by weight. */
  private additionalCosts(items: StockItem[], info: LotInfo): AmountById {
    return this.distributeByWeight(infoNumber(info, 'additionalCost'), this.itemWeights(items, info));
  }

  /**
   * Step 5: the GI cost of the lot ("GI + GST of GI cost"). The raw items went for GI, so only the items
   * marked "GI added" carry it, split between them by weight. Other items get 0.
   */
  private giCosts(items: StockItem[], info: LotInfo): AmountById {
    const weights = this.itemWeights(items, info);
    const giWeights: AmountById = {};
    for (const item of items) {
      if (item.giAdded) giWeights[item.id] = weights[item.id];
    }
    return this.distributeByWeight(infoNumber(info, 'giCost'), giWeights);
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
        weights[item.id] = item.quantity;
        kgWeight += item.quantity;
      } else {
        pieces += item.quantity;
      }
    }
    const leftover = Math.max(0, infoNumber(info, 'totalItemWeight') - kgWeight);
    for (const item of items) {
      if (item.unit !== 'kg') weights[item.id] = pieces > 0 ? (leftover * item.quantity) / pieces : 0;
    }
    return weights;
  }

  /**
   * Helper for the weight based costs: splits `total` between the items in proportion to their weight.
   * Each share is rounded to paise and the rounding difference goes to the heaviest item, so the shares
   * always add up to exactly `total`. When nothing weighs anything there is nothing to split on: all 0.
   */
  private distributeByWeight(total: number, weights: AmountById): AmountById {
    const ids = Object.keys(weights);
    const result: AmountById = Object.fromEntries(ids.map((id) => [id, 0]));
    const weightSum = ids.reduce((sum, id) => sum + weights[id], 0);
    if (!ids.length || weightSum <= 0 || total === 0) return result;

    for (const id of ids) result[id] = round2((total * weights[id]) / weightSum);
    const heaviest = ids.reduce((a, b) => (weights[b] > weights[a] ? b : a));
    const difference = round2(total - ids.reduce((sum, id) => sum + result[id], 0));
    result[heaviest] = round2(result[heaviest] + difference);
    return result;
  }
}
