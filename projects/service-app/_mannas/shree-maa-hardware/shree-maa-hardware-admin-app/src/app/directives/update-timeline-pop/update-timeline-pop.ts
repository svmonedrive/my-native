// Meta file of update-timeline-pop: its interfaces, types and constants.
import { TimelineEntry } from '../../pages/dashboard-page/timeline';
import { dataApiUrl } from '../../stock/stock.config';

/** What to pop: the lot bought on `buyDate` ("dd/MM/yyyy") from the timeline of item `itemId`. */
export interface UpdateTimelinePopPayload {
  itemId: string;
  buyDate: string;
}

/** A successful pop: the item's whole timeline as saved, and the commit's page on GitHub. */
export interface UpdateTimelinePopResult {
  itemId: string;
  timeline: TimelineEntry[];
  commitUrl: string;
}

/** Contents API url of an item file, items/<id>.json. */
export const itemFileUrl = (itemId: string) => dataApiUrl(`items/${encodeURIComponent(itemId)}.json`);

/** The item file or the lot is not there: nothing to pop. */
export class NothingToPopError extends Error {}
