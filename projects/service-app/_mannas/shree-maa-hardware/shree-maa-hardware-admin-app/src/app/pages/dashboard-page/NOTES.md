# Dashboard: item timeline notes

A running note of what was discussed, decided and built for the admin dashboard. The design changes often:
update this file with every dashboard change or decision, and remove what is no longer true.

Data lives in the data repo `svmonedrive/mannas-one-app-data`, folder `shree-maa-hardware/items/`:
`0_item-index.json` (all items) and one file per item, `<item_id>.json`.

## Built

- The page is a `<table>`, one row per item from `0_item-index.json`.
  - Name column (sticky while the months scroll sideways): `name_en`, `name_bn` under it. Plain text
    (the item dialog it used to open was removed).
  - Then one cell spanning the 12 month columns, holding an SVG bar: `viewBox="0 0 12 1"`, one unit per
    month (month `m` runs from `m` to `m + 1`), faint lines where months meet.
  - Header: the year, then one cell with the 12 month labels in a 12-column grid, padded like the timeline
    cell so each label sits over its part of the bar.
- Each row looks like a rounded card: 1px divider outline, the item's `color_code` as a .35rem bar on the
  left, background = 6% of the item's color mixed into `--m-surface` (solid, because the name cell is
  sticky). Gap between rows: `border-spacing: 0 .75rem`. No other table borders.
- Table min width 40rem; on a phone it scrolls sideways.
- Loading: `ItemDetailsService.load()` (fresh index on every visit; the page is a route, created anew each
  time), the rows show at once, then every item file is read in parallel (`ItemFileService.get`, one API
  call each, no cache; the token allows 5000 calls / hour). Per row: loading (the empty bar breathes), drawn,
  or failed ("Could not load items/<id>.json" + Try again, in place of the bar, for that row only).
  A missing item file or one without `timeline` = empty bar.
  A GraphQL batch read (all files in one call) is the fallback if this ever feels slow.
- `timeline.ts`: `TimelineEntry` type (dates parsed with `parseAppDate` from `src/app/date-format.ts`),
  `timelineX(date)` (month index + (day - 1) / days in month), `timelineSpans(entries, year, today)`
  (sorts by buyDate, each span to the next buyDate, the newest to the end of today, clipped to the year;
  bad buyDates skipped).
- Drawing (first try, colors not decided): each span a rect in the item's color, 45% / 28% alternating so
  neighbours differ; a 2px full-color line where a lot bought this year starts (none for one carried over
  from last year); hovering a span shows a CDK overlay card above it (lot-popup/: item name, buy date, amount, neutral price,
  sell price, old stock), in the item color; below the span when there is no room above.
- Data: every item file got `"timeline": []` (data repo commit `7e82790`), then was cut down to only `id` and
  `timeline` (commit `0f27869`).
- Clicking a span opens `SellStoryDialogComponent` (sell-story-dialog/), passed `{ item, entry }` (the index
  item and the whole timeline entry). Profit is measured against the lot's
  neutral price (break-even); `sell-story.ts` works out each sale's profit per unit, profit and profit so far, and
  the totals. The dialog (90vw, at least 85vh) shows: four tiles (Sold x / amount + left; average sale price vs
  the sell price; profit so far; beyond the sell price), then `SellStoryChartComponent` (pixel SVG at the host's
  width, x = buy date to the end of today): top panel price per unit, the neutral line solid, the sell price
  dashed, the strip between them lightly tinted, each sale a dot (radius 4-12px by amount) on a stick from the
  neutral line, green above / red below; bottom panel the profit so far as a step line, with a dashed
  bank FD line (simple interest at BANK_FD_PERCENT = 7% a year on the lot's cost, amount x neutral price, from
  the buy date; also in the profit tile and the sale popup) to compare with; hovering a dot shows a
  `.popup-card` (sale date, amount, price, profit per unit, profit, profit so far) and a guide line across both
  panels. Then a Sales table (the same data). No sales = the tiles + "No sales from this lot yet".
- `.popup-card` in styles.scss is the one hover-card style (lot popup, sale popup, Business vs FD day card). `.report`
  in styles.scss is the shared look of the big report dialogs (tiles, `.data-table`, statuses, min-height 85vh).
- Business vs FD (user, 2026-12-13): the dashboard's "Business vs FD" button (above the table, disabled while
  any item file loads) opens `BusinessFdDialogComponent` (business-fd-dialog/) with every loaded item's timeline
  (failed items are named in the dialog, not counted). The question it answers: does the shop's capital earn more
  in the business than in a bank FD? The dialog only wires: the `shop-settings-get` directive
  (directives/shop-settings-get/, reads `settings/shop.json` in the data repo fresh: `{ capital, capitalSince }`,
  now 50,00,000 since 01-Dec-2026, data commit `48ef7b7`) and `BusinessFdReportComponent`. Business profit = every
  sale of every lot, (sale price - lot neutral price) x amount, before running costs (rent, salaries...); FD = simple
  interest at BANK_FD_PERCENT (7%) on the whole capital (idle cash counts too). Both from 1 Jan or capitalSince,
  whichever is later. Tiles: business profit, bank FD so far (+ per day), ahead / behind FD, FD by year end. Chart
  (`BusinessFdChartComponent`): x = start to 31 Dec, business step line to today, FD dashed to today then dotted to
  the year end, a Today line; hovering shows the day's business / FD / gap. Then a Profit by item table.
  The per-lot FD in the sell story dialog stays as it is for now (to be discussed again).
- Dummy sales: 7 on `12_mm_bar_local` lot 01-Dec-2026 (data commit `c9a4a73`); that lot itself is real.

- First real lot pushed: `z_angel_local` <- lot 01-Dec-2026 (data commit `f80007a`).

## Decided

### Item file

- An item file holds only `{ "id": "<item_id>", "timeline": [...] }` (user, 2026-12-11). Names, tags, color,
  image, unit and prices live only in `0_item-index.json` (the one place they are edited; copies would go
  stale). `id` matches the file name. Adding an item does not create its file: a missing file = no lots; the
  first lot added will create it.
- `unit` sits on the item, outside `timeline`: `"kg"` or `"pc"` (same spelling as the Stock details lot
  files). Fixed per item forever: `kg` for non-countable items, `pc` for countable ones.
- `unit` lives in `0_item-index.json` only (not in item files, not taken from lot files).
  - `0_item-index.json`: added as `"unit": ""` after `"image"` for all 39 items (data repo commit `7b521fd`);
    the values are to be filled in. In the app: `StoredItem.unit: StockUnit | ''`. The Item details
    Add / Edit dialog has a Kgs | Pcs switch in one row with Wholesale price and Retail price, after them (the shared `.switch` from styles.scss, as
    in the stock item dialog), Kgs by default: a new item, and an item still stored with `""` (saving it
    stores `kg` unless Pcs is picked). The Item details table shows a Unit column after Name (Kgs / Pcs, — when
    not set).

### Timeline object

`timeline` holds one object per time this item was bought in a lot (a lot may or may not contain an item).
One item collects many objects over time, e.g. bought on 01-Jan, 15-Jan, 03-Feb.

| Field | Meaning |
| --- | --- |
| `buyDate` | `"dd-MMM-yyyy"`, e.g. `"01-Dec-2026"`: the lot's name, used as it is (the project's one date style). Also identifies the lot: no lot id is stored. |
| `amount` | Quantity bought, in the item's `unit`. Number. |
| `neutralPrice` | Cost per unit with all the lot's costs shared in, no profit: the lot file's `neutralPrice` (`costPerUnit` of the sell price calculation), Rs per 1 kg or per 1 pc. Number. Not the buy price (user, 2026-12-12; was `price`, renamed in data commit `a3c5d65`). |
| `sellPrice` | Per unit, after GST, transport, loading, unloading etc. plus 2% profit. Number. Actual sales can be above or below it. |
| `oldStockAmount` | Free editable text for now, e.g. `"35Kgs"`, `"x+35Kgs"` (x = unknown), `"17Pcs"`. Pcs items are always counted exactly (never `x+`). |
| `sellStory` | The lot's actual sales: `{ sellDate: "dd-MMM-yyyy", amount, sellPrice (per unit), id: "" (placeholder) }` (`SellStoryEntry` in timeline.ts). |

No wholesale / retail price in the timeline object.

### Drawing

- Each object is a span on the bar from its `buyDate` to the next object's `buyDate`.
- The newest object's span runs up to today (the user left today vs end of the current month open: try
  today, look at it, adjust if they ask).
- Only Jan-Dec of the current year is shown. Objects from earlier years stay in the file but are not shown
  (the user will remove them some other way later), except that a span that started last year shows from
  1 Jan to the next `buyDate` (e.g. bought 10 Dec 2026, next 5 Feb 2027: the 2027 bar shows it 1 Jan to 5 Feb).

## Still to decide

- How timeline objects get added: the green Update button on each Stock details row (title / aria-label "Add this
  lot to the item timeline") pushes that row through `directives/update-timeline-push` (built 2026-12-12):
  buyDate = the lot name as it is (it must be a real dd-MMM-yyyy date, checked with `parseAppDate`), amount =
  quantity, neutralPrice = the live costPerUnit, sellPrice = the live sell price rounded to paise, oldStockAmount "", sellStory []. Disabled,
  with the reason as its tooltip, while the lot name is not such a date, the lot has unsaved changes or outdated
  saved prices, its sell prices do not match the lot (warnings), or the row has no sell price. Pushing the same
  lot again replaces its entry but keeps its sellStory and oldStockAmount. Toast on success / error; the table's
  progress bar runs while it writes. `update-timeline-pop` (payload `{ itemId, buyDate }`) is built but not
  used anywhere yet. Both directives: outputs `successEvent` / `errorEvent`, signals `apiProgress` / `timeline` /
  `error`; `directives/index.ts` re-exports both.
- What `oldStockAmount` counts (all leftover stock, or only the previous lot's leftover) and its final form.
- Span / line colors.
- What `id` in a sellStory entry will be; how sales get added.

