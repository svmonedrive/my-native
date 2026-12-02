/**
 * One entry of `shree-maa-hardware/item-details.json` in the public data repo (maintained by the admin app).
 * The file is an object keyed by item id.
 */
export interface CatalogItem {
  id: string;
  name_en: string;
  name_bn: string;
  category: string;
  color_code: string;
  /** Data URL, or empty. */
  image: string;
}
