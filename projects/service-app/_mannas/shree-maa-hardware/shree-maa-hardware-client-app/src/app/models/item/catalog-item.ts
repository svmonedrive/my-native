/**
 * One entry of `shree-maa-hardware/items/0_item-index.json` in the public data repo (maintained by the admin app).
 * The file is a list of items in display order.
 */
export interface CatalogItem {
  id: string;
  name_en: string;
  name_bn: string;
  /**
   * Other names people use for the item, shown as #tags (stored without the #). Missing in a copy of the file
   * the service worker cached before tags existed (it serves the cached copy when the network is slow or offline).
   */
  tags?: string[];
  color_code: string;
  /** Picture path relative to the shop folder of the data repo (`images/<id>.jpg`), or empty. */
  image: string;
}
