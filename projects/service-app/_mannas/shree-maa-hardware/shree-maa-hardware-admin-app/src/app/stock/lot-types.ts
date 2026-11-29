import { StockItem } from './stock-item';

/** Shape of one lot file (`lots/<name>.json`). */
export interface LotFile {
  info: Record<string, unknown>;
  itemList: StockItem[];
}

/** One entry of lot-index.json. */
export interface LotIndexEntry {
  fileName: string;
  info: Record<string, unknown>;
}

/** Reads the index, also accepting the old format (array of plain names). */
export function toEntries(raw: unknown): LotIndexEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((r) => (typeof r === 'string' ? { fileName: r, info: {} } : (r as LotIndexEntry)));
}
