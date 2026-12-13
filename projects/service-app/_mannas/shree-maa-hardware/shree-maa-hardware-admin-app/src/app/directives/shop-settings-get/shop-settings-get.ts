import { dataApiUrl } from '../../stock/stock.config';

/** settings/shop.json in the data repo: the shop's capital, the money a bank FD is compared on. */
export interface ShopSettings {
  /** Rs. */
  capital: number;
  /** "dd-MMM-yyyy": since when the shop runs on this capital (and its sales are recorded). */
  capitalSince: string;
}

/** Any new object starts a fresh read. */
export type ShopSettingsGetPayload = Record<string, never>;

export const SHOP_SETTINGS_PATH = 'settings/shop.json';

export const shopSettingsApiUrl = () => dataApiUrl(SHOP_SETTINGS_PATH);
