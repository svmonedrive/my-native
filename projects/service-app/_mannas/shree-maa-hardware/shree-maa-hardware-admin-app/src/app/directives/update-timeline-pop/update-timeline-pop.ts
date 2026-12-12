// Meta file of update-timeline-pop: its interfaces, types and constants.
import { TimelineEntry } from '../../pages/dashboard-page/timeline';

/** What to pop: the lot bought on `buyDate` ("dd-MMM-yyyy") from the timeline of item `itemId`. */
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

/** The item file or the lot is not there: nothing to pop. */
export class NothingToPopError extends Error {}
