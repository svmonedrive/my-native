import { LABOUR_RATE_PER_100KG, Order, OrderBill, OrderDraft, PriceType } from '../../../home-page';

/**
 * The order table's figures from what was entered (`draft`) and today's list prices: one place for the maths, used
 * by the table while the order is served and by Mark as done, which saves the result on the order as `bill`.
 * - Price: the picked price chip, else the list price (`listPrices`, wholesale or retail as `priceType` says).
 * - Cal. Price = Price x Act. Weight; a row not weighed counts nothing.
 * - Labour: ₹14 per 100 kg of the kg items weighed.
 * - Total = Labour + every Cal. Price; Balance = Total rounded to the rupee - Paid (an empty Paid counts as 0),
 *   null while the Total is 0.
 */
export function buildBill(order: Order, draft: OrderDraft, listPrices: (number | null)[], priceType: PriceType): OrderBill {
  let kg = 0;
  let total = 0;
  const rows = order.items.map((item, i) => {
    const act = draft.actWeights[i];
    const actWeight = isAmount(act) ? act : null;
    const picked = draft.prices[i];
    const price = isAmount(picked) ? picked : (listPrices[i] ?? null);
    const calPrice = actWeight !== null && price !== null ? price * actWeight : null;
    if (item.unit === 'kg' && actWeight !== null) kg += actWeight;
    if (calPrice !== null) total += calPrice;
    return { id: item.id, name: item.name, qty: item.qty, unit: item.unit, actWeight, price, calPrice };
  });

  const labourCost = (kg * LABOUR_RATE_PER_100KG) / 100;
  total += labourCost;
  const paid = Number.isInteger(draft.paid) && (draft.paid as number) >= 0 ? (draft.paid as number) : null;
  const balance = total === 0 ? null : Math.round(total) - (paid ?? 0);
  return { priceType, rows, labourRatePer100Kg: LABOUR_RATE_PER_100KG, labourCost, total, paid, balance };
}

function isAmount(n: number | null | undefined): n is number {
  return typeof n === 'number' && Number.isFinite(n);
}
