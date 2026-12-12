// Meta file of update-timeline-push: its interfaces, types and constants.
import { TimelineEntry, parseBuyDate } from '../../pages/dashboard-page/timeline';
import { dataApiUrl } from '../../stock/stock.config';

/** What to push: this lot (`entry`) into the timeline of item `itemId`. */
export interface UpdateTimelinePushPayload {
  itemId: string;
  entry: TimelineEntry;
}

/** A successful push: the item's whole timeline as saved, and the commit's page on GitHub. */
export interface UpdateTimelinePushResult {
  itemId: string;
  timeline: TimelineEntry[];
  commitUrl: string;
}

/** Contents API url of an item file, items/<id>.json. */
export const itemFileUrl = (itemId: string) => dataApiUrl(`items/${encodeURIComponent(itemId)}.json`);

/** Oldest lot first; entries with a bad buyDate go last, in their order. */
export const byBuyDate = (a: TimelineEntry, b: TimelineEntry) =>
  (parseBuyDate(a.buyDate)?.getTime() ?? Infinity) - (parseBuyDate(b.buyDate)?.getTime() ?? Infinity);
