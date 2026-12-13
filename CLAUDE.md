# SkiSense frontend — working notes

Next 16 (App Router, Turbopack) · React 19 · MUI 6 · Material React Table 3 ·
TanStack Query 5 · Zustand · framer-motion 14 · d3-scale/shape/array/interpolate.
Runs on **:3001** because the backend owns :3000.

**The code carries no comments.** Names, folders and named constants say what
things are; this file says why they are that way. Anything surprising enough
to need explaining belongs here, not above the line that surprised you. The
only comments left in the tree are `eslint-disable` directives, which are
instructions to a tool rather than prose.

**Every function is `export const name = () => {}`.** No `function` keyword
anywhere, including inside component bodies and inside the theme bootstrap
string. A `const` is not hoisted, so a helper has to appear above its first
use in the same scope.

## How the tree is laid out

```
app/                     Next routes only — pages and API handlers, nothing else
features/
  offers/                browsing and comparing every tracked departure
    filtering/           the filter surfaces, desktop and phone
    offer-detail/        one offer, in full: panel, price history
    inclusions/          what a price actually buys — board, flights, lift pass
  resorts/               the resort card, its map, the catalogue
    hotels/              hotel photos and where a hotel stands
  brands/                operator pages, hero, tiles
    clubmed/             the one operator with page content of its own
  analytics/             the analytics page, its models and the brand fold
    charts/              the hand-rolled SVG charts themselves
  prices/                the API, the database and the query hooks everything reads
  app-shell/             header, phone shell, theme, viewport
shared/
  design/                tokens and the MUI theme
  charts/                chart primitives, palette, motion and sizing hooks
  format/                money, percentages, dates
```

Every feature holds `components/`, `hooks/`, `lib/` and `constants.ts` as it
needs them, and a feature may contain another feature: `offers/filtering` is a
feature inside `offers` with exactly the same shape. A folder earns the nesting
when it has its own vocabulary — filtering has filter templates and value
pickers that nothing else uses.

**Nothing crosses sideways into another feature's internals.** A feature reads
another feature's `lib`, `hooks` or `constants`; it does not reach into a
sub-feature of a sibling. `shared/` holds what three or more features need and
nothing that belongs to one.

## Where the data comes from

The browser calls this app's own route handlers, `/api/prices/latest` and
`/api/prices/all` (`app/api/prices`), which read the Postgres (Neon) rows the
collector uploads. That is what lets Vercel serve the site without the
collector machine being reachable from the internet.

- No `DATABASE_URL`? The routes **proxy the local NestJS backend on :3000**, so
  development works with no setup at all.
- `NEXT_PUBLIC_API_BASE_URL` overrides everything and points the browser
  straight at a backend (e.g. a LAN address) — the route handlers are skipped.
- `features/prices/lib/databaseClient.ts` caches the pg Pool on `globalThis`: a new pool per request
  would exhaust the connection limit on serverless. Use Neon's **pooled**
  string, the host with `-pooler` in it.
- **`toPriceRow` decodes HTML entities in the hotel name** (`shared/format/entities.ts`,
  decoding until the string stops changing — Skideal double-encodes). The
  backend decodes too, but rows already in Postgres carry whatever the build
  that stored them produced, so the boundary here is what makes the table
  right today rather than after the next `backfill:hotels`. Decode at the
  boundary, not at each render site: the name is read by the table, the
  panel, the filter sheet, the map and the resort card.
- **The full history travels packed.** `/api/prices/all` answers in the
  `ss-history-v1` format (`features/prices/lib/historyCodec.ts`): every
  string interned once, and each offer's unchanging fields stored once as a
  "meta" row, so a day's snapshot is just `[meta, price, status]` triplets.
  16.5 MB of JSON became 1.8 MB (569 KB → 144 KB gzipped), and parsing went
  from 83 ms to 5 ms plus 35 ms to unpack. `fetchAllOffers` unpacks it back
  into exactly the old `SourceOfferHistory[]` — verified lossless against
  the stored data with a deep-equality round trip — so nothing downstream
  knows. It still accepts the unpacked shape, which is what a browser
  pointed straight at the backend via `NEXT_PUBLIC_API_BASE_URL` receives.
- **History is fetched once the page is idle**, not alongside the latest
  prices: `fetchAllOffers` waits for `requestIdleCallback` (at most
  `HISTORY_IDLE_TIMEOUT_MS`). The table, the phone list and their prices
  paint first; sparklines, moves and the analytics charts fill in a moment
  later, which they were always written to tolerate.
- **Every heavy derivation of the history is computed once per data load.**
  `buildSeriesIndex`, `buildHomeModel` and `buildOffers` cache their result
  in a `WeakMap` keyed by the input arrays, so the table, the offer panel,
  the phone list and the analytics charts share one index instead of each
  building its own. The offer panel used to rebuild the whole series index
  — every offer, every night — each time an offer was opened, and that one
  line was half of the panel's opening time. **Never mutate what these
  return**; it is shared.
- Responses carry `s-maxage=300, stale-while-revalidate=86400`. Prices change
  once a night, so the CDN answers repeat visits and the database is left
  alone — which is what keeps Neon's free egress allowance comfortable.

## Build and performance

- **React Compiler is on** (`reactCompiler: true`). It memoises components and
  hooks at build time, which suits a page where every chart recomputes scales
  from the same rows.
- **`OffersTable` opts out with `"use no memo"`.** Material React Table v3
  mutates its instance options during render; compiled, it never sees
  `isLoading` go false and sits on skeleton rows with its loading overlay
  swallowing every click. Leave that directive in place until MRT supports
  the compiler, and re-test the table in a **production build** after touching
  it — the bug does not appear with `next dev`.
- Security headers (CSP, frame-ancestors, nosniff, Permissions-Policy) are set
  in `next.config.ts`. The CSP allows inline styles and scripts because
  emotion and Next's hydration bootstrap need them; tightening that means
  nonces and giving up static rendering.
- **How performance was measured, so it can be measured again:** a
  production build (`next build && next start`) against the stored snapshot
  files, driven by Playwright with the browser's own Event Timing and
  Long Tasks APIs, plus CDP CPU profiles to attribute time to functions. The
  sky and the pulsing dots were switched off for those runs, because headless
  Chromium composites on the CPU and continuous animation there inflates
  every number in a way a real graphics card does not.

## Layout

- `app/page.tsx` — hero, brand tiles, the combined offers table. **Analytics is
  not on the home page**; it is its own route.
- `app/analytics` — four charts, one `AnalyticsPane` shared by both
  surfaces: the market pulse, the season calendar, the budget finder and when
  each operator is cheapest. See "The analytics page" below. The phone gets
  the same charts as the desktop — they are all measured from their container
  and fit a 390px screen — because two implementations of the same question
  drift. `AnalyticsPane` scopes by `selectedBrands` only, so on a phone the
  charts show everything rather than following the list's filters; wiring the
  phone filter store into it is the fix if that is ever wanted.
- `app/brands/[slug]` — brand hero, **the offers table first**, then that
  brand's own analytics. A brand with no stored snapshot shows a plain
  "no prices collected yet" note instead of a page of zeroes.
- Design tokens live in `shared/design/tokens.ts`; the MUI theme only maps them.
  Change a colour or font there, nowhere else. Tailwind mirrors a subset in the
  `@theme` block of `app/globals.css`.

## Light and dark

One palette per mode in `shared/design/tokens.ts`, reached three ways:

- **`COLORS`** is the palette as CSS variables (`var(--ss-ink)`). Use it in
  `sx` and inline styles — the browser resolves it, so a component written
  against it switches theme with no re-render and no theme plumbing.
- **`LIGHT_COLORS` / `DARK_COLORS` / `PALETTES[mode]`** are the literal hex
  values, for the two places that need a real colour: the MUI theme, which
  runs `alpha()` over them, and the charts, which hand them to d3.
- **`themeVariablesCss()`** emits both sets; `app/layout.tsx` injects it, and
  an inline script sets `data-theme` on `<html>` before first paint. Without
  that script a visitor who prefers dark gets a white flash on every page.

Rules worth keeping:

- **Charts call `useChartColors()`**, never the module-scope `CHART_COLORS`
  (which is the light palette frozen at import time, kept only for non-React
  callers). Anything memoised from it lists `colors` in its deps.
- Dark is **not** the light palette inverted: surfaces get *lighter* as they
  come forward, the ground is deep navy rather than black (the aqua vibrates
  on true black), and the accent and data pair are lifted until they clear
  4.5:1 on `surface`.
- **No fixed `#fff` or `rgba(255,255,255,…)` for a surface.** Use
  `color-mix(in srgb, ${COLORS.surface} N%, transparent)` for a translucent
  one — a fixed white turns into a pale grey card with unreadable labels in
  dark mode, which is exactly how the hero tiles broke.
- Shadows are a light-mode device. `DARK_SHADOWS` swaps them for a hairline
  edge, because a shadow on a dark ground is invisible.
- **A hover surface is a token, not `hover:bg-white`.** The brand tiles lift
  to white in light mode and to `tileHover` — 20% of the deep navy `#0E3A66`
  — in dark, where white was a glaring card on a navy page. Any Tailwind
  hover colour needs the same treatment: a palette entry, a line in the
  `@theme` block of `app/globals.css`, then the class.
- **Tooltips have their own token.** They were painted in `COLORS.ink`, which is
  the right dark navy in light mode and near-white in dark — with MUI's white
  tooltip text on top, every tooltip in dark mode was a blank white pill.
  `tooltip` is `#0C2742` in light and the deeper blue `#13457A` in dark, and
  the text is a fixed white in both, because the ground is dark in both.
- White on a brand-coloured gradient (`BrandHero`, `ComingSoon`) stays white
  in both themes — the ground under it is the brand colour, not the surface.

## The sky

Clouds sail across and a blizzard blows behind every page, in both themes, in
pure CSS: `SkyBackdrop` renders the empty elements and `app/globals.css` does
the rest under the `.ss-sky` rules.

- **Clouds are built the way clouds are lit, not as blurred ovals.** Each one
  is three stacked layers drawn from the same 200px circle and a list of
  `box-shadow` puffs (a shadow with a spread is just a bigger circle,
  `currentColor` sets the colour): a darker, heavily blurred **shade** along
  the base, the white **body**, and a brighter **light** layer shifted up and
  left so every billow is lit from one side. Two shapes — a towering
  `cumulus` and a long, low `strato` — scaled into four instances.
- **Depth is atmospheric perspective.** Far clouds are smaller, fainter and
  slower; the near one, `--hero`, is a 1.25× cumulus that crosses the middle
  of the screen in 130 seconds, slow enough to read as weather and fast
  enough that you see it move. Negative `animation-delay`s put every cloud
  mid-journey on first paint, so the sky is never empty while it waits.
- **Everything moves by transform** — `ss-sail` for clouds, `ss-blow` for
  snow — so a blurred layer is rasterised once and slid. Snow is three
  repeating flake tiles, each one tile wider than the viewport and moved by
  exactly one tile a cycle so the loop is seamless, two tiles left for every
  one down: a blizzard slant, the same way the clouds go. On top of that the
  individual `translate` property sways each layer side to side and the near
  layer's opacity rises and falls in gusts — `translate` composes with
  `transform`, so the two motions never fight.
- **Colours are palette tokens**: `skyTop` (a faint gradient at the top of
  the viewport — in light mode it is what lets white clouds read at all),
  `cloud`, `cloudLight`, `cloudShade`, `snow`. Night clouds are moonlit:
  translucent bodies, pale tops, near-black bases.
- **Stacking: the sky is `position: fixed; z-index: 0`, and the page content
  wrapper in `app/layout.tsx` is `position: relative; z-index: 1`.** A
  negative z-index on the sky does not work: `html` and `body` both carry the
  canvas colour, so body's own background is painted after negative layers
  and hides them. Modals, drawers, menus and tooltips portal to `body` and
  keep their own z-indexes above all of it.
- **The offers table is frosted glass so the hero cloud can be seen passing
  behind it.** Its Paper is transparent; the glass (`glass` token, ~60%
  surface, plus `GLASS_BLUR`) is a `::before` *behind* the content, rows are
  transparent, the toolbars are translucent frost, and the sticky header
  stays opaque, because rows scroll under it. The glass lives on a
  pseudo-element rather than on the Paper because **an element with
  `backdrop-filter` becomes a backdrop root**: with the blur on the Paper,
  the pinned Open column's own blur could only see the inside of the table,
  not the sky, and rendered as a darker strip. Off the Paper, the pinned
  cell blurs everything behind it — sky, glass and the cells scrolled under
  it — so it looks like every other cell at rest and turns sideways-scrolled
  text into an invisible haze. `isolation: isolate` keeps the `z-index: -1`
  pseudo inside the Paper without making a new backdrop root.
- **What it costs.** Measured in headless Chromium, which has no GPU and
  composites on the CPU: the animated sky adds roughly 50–100ms to each
  keystroke in the table search, and the glass blur itself adds little on
  top. On a machine compositing on a graphics card, sliding pre-rasterised
  layers is close to free — but if typing ever feels heavy, this is the
  first suspect: hide `.ss-sky` and measure again.
- **Phones get no sky.** Below 900px (`MOBILE_MAX_WIDTH_PX`) `.ss-sky` is
  `display: none` and `MobileShell` keeps its own opaque canvas fill. It was
  tried: the phone list's alternate rows are translucent, so clouds passing
  behind a dense list turned every other row into a smeared window — busy
  rather than atmospheric — and a full-screen animation is battery a phone
  should not spend on decoration. `display: none` rather than merely covering
  it, so nothing is animated off-screen either.
- Under `prefers-reduced-motion` the clouds stop where they are (paused, so
  the negative delays still leave them on screen) and the snow is not drawn;
  it is all hidden when printing.

## The brand mark

`features/app-shell/components/SkiSenseMark.tsx` is the logo as inline SVG, and it is what
the headers render — not the PNG, which stays only for the favicon and
share cards. Inline, because the mark has to change with the theme: on white
it is a deep navy flake with ice-blue bars, and on the dark ground that navy
goes to a smudge, so the two inks swap — an alpine white flake with the navy
in the bars. Dimming the light version instead leaves a grey logo on a navy
page.

- The fills are `COLORS.markFlake` / `COLORS.markBars`, so the swap happens in
  the browser when `data-theme` changes: no re-render, no theme context,
  nothing passed down.
- The paths were traced from the original artwork rather than redrawn, so the
  silhouette is the drawing itself. The flake path is the whole figure and the
  bars are painted on top of it — keep that order or the bars vanish under it.
- `public/skisense-logo.svg` is the same mark as a standalone file, carrying
  both themes in its own `prefers-color-scheme` block for anything outside
  React. 4 KB against the PNG's 165 KB.

## Three traps that looked like design problems

- **`borderRadius: 4` in `sx` is 48px, not 4px.** MUI multiplies a bare
  number by `theme.shape.borderRadius`, which is `RADIUS.md` = 12 here. Every
  mobile card had been written as `4` and was rendering as a 48px bubble with
  14px of padding inside it, so text ran into the curve — the resort dialog
  was at `5`, which is 60px. They all take explicit token pixels now
  (`` borderRadius: `${RADIUS.lg}px` ``). Pick the radius by the element:
  xl (24) for a dialog, lg (16) for a card, md (12) for a tile, sm (8) for a
  bar, pill for an action — and keep padding at or above the radius so no
  line meets a corner.
- **`overflow-x: hidden` on `html`/`body` kills `position: sticky`.** It makes
  that element a scroll container, so a sticky descendant sticks to *it*, not
  to the viewport: the desktop header, and the theme switch in it, scrolled
  away halfway down the page. `overflow-x: clip` stops sideways scrolling
  without creating a scroll container. Never put `hidden` back.
- **CSP enforces host rules on redirect targets.** Commons'
  `Special:FilePath` used to redirect to `upload.wikimedia.org` and now lands
  on `thumb.wikimedia.org`; only the old host was in `img-src`, so every
  resort photo was blocked by our own header and the card showed a grey
  panel — with the photo credit underneath it, which is what makes this look
  like missing data rather than a blocked request. `img-src` now allows any
  `*.wikimedia.org` host rather than a list that rots the next time they move
  the files.
- **Every form control is 16px minimum**, set once in `app/globals.css`.
  WebKit — every browser on iOS, Chrome included — zooms the page in on a
  focused control under 16px and leaves it scaled, and the bar is cleared per
  field, so one input written smaller deep inside a sheet brings the lurch
  back on its own. The floor is deliberately **not** scoped to touch: a rule
  that only holds on phones is one nobody can see breaking, since the field
  looks fine on the machine it was written on and zooms on the device it
  ships to. The `[class]` in the selector is load-bearing — MUI writes sizes
  as a single emotion class, which outranks a bare `input` selector, so
  without it the floor loses to every field in the app and silently does
  nothing. The desktop table's date filters were sized for 13px and had to
  grow (`DateRangeFilter` 158px each, Dates column 336) or the native control
  clips to `mm/dd/y`. The viewport `maximum-scale=1` "fix" works by taking
  pinch-zoom away from everyone.
- A scroll region that ends at a fixed action bar gets a short gradient over
  its bottom edge, hung off the scroll *frame* rather than the content. A card
  that stops dead against the bar reads as clipped rather than as "more below".

## The phone app

Below 900px the site is a different app, not a squeezed table. The shell is
exactly one viewport tall and the page never scrolls: `MobileShell` is
`height: 100dvh; overflow: hidden`, every strip of chrome is `flex: 0 0 auto`,
and the single scrolling region is the list itself (`flex: 1; min-height: 0;
overflow-y: auto`). Sticky positioning is not enough — it pins the header but
lets the search box and the filter chips slide away under it. If you add a
screen, keep that shape or the whole page starts scrolling again.

`Responsive`
(`features/app-shell/components/Responsive.tsx`) picks a tree once `useIsMobile()` knows
the viewport — it returns `null` on the server, and the placeholder frame is
deliberate: guessing desktop flashes the eleven-column table onto a phone.
`TopBar` and `SiteFooter` hide at the same breakpoint, because `MobileShell`
brings its own header and bottom bar.

- **Two destinations** in the bottom bar, Offers and Brands. Analytics is a
  pill in the top bar on every screen — a place you visit, not a place you
  browse from, and two tabs keep both targets wide. On the desktop that pill
  (`AnalyticsPill`) is an icon until you point at it, then the label slides
  out of it; on the current route it stays open and brand-filled. The width
  is animated through `max-width` rather than `width`, because `width: auto`
  is not an animatable value, and the whole thing goes still under
  `prefers-reduced-motion`.
- **`features/offers/lib/offerModel.ts`** flattens a snapshot row into everything a phone
  row shows (label, badge, total, per person, overnight move) once, because a
  phone row has no columns to resolve cells from. The move comes from
  `buildHomeModel`, looked up by the same `source|resortId|hotel|date|nights`
  key, and stays null until the history query lands — the list must not wait
  for it.
- **The phone search box owns its text too.** `SearchBar` keeps what is
  typed in local state and commits it to the filter store after
  `SEARCH_SETTLE_MS`; it adopts the store's value whenever that changes
  from outside (a "clear" elsewhere). Offers carry a prebuilt `haystack`, so
  filtering the list is a handful of `includes` per offer rather than
  re-normalising four fields of every offer per keystroke.
- **One filter store** (`useOfferFilters`) for every screen, so narrowing on
  Brands is still narrowing when you switch to Offers. `null` on a
  multi-select means no filter, the same three states the desktop
  `MultiSelectFilter` uses.
- **Chips select, they don't deselect.** Tapping an operator chip while
  nothing is filtered sets that one operator. Emptying a chip group goes back
  to "all" rather than leaving a blank list with no way out.
- **The filter sheet closes on a swipe down from its top**, as well as on a
  tap outside. `useSwipeToClose` (`features/offers/filtering/hooks`) puts
  pointer handlers on the grab handle and the title row — not the scrolling
  list, which must stay a list — and drags the Paper with an inline
  `transform` as the finger moves. Let go past `SWIPE_CLOSE_FRACTION` of the
  sheet's height, or flick faster than `SWIPE_CLOSE_VELOCITY`, and it calls
  `onClose`; anything less springs back. Speed is measured over the last
  `SWIPE_VELOCITY_WINDOW_MS`, not the last pointer event: one event is a
  few milliseconds and a few pixels, and a real flick measured that way
  came out under the threshold. On close the inline transition is cleared
  first, so MUI's own exit slide starts from wherever the finger left the
  sheet instead of jumping back up. `touch-action: none` on the drag zone
  stops the browser treating the gesture as a scroll or pull-to-refresh;
  presses that start on a button are ignored, so "Reset all" is still a tap.
  **The drag zone also cancels its own `touchmove` events**, through a
  native listener registered with `passive: false` (React's touch handlers
  are passive and cannot). `touch-action: none` alone was not enough: a fast
  swipe that ran off the bottom of the screen still left Chrome's gesture
  recogniser holding a fling, and Chrome spends the next tap stopping that
  fling and swallows its click — so the Filters button needed two taps for
  about a second after every swipe-close. Cancelling the moves means no
  fling is ever started. Do not put the same on `touchstart`: that would
  cancel the click on "Reset all".
- **Saved filters open the filter sheet** (`FilterPresets`): a sideways row
  of the visitor's own saved sets (bookmark, with a × to delete) and a dashed
  "Save these filters" button that names the current set inline — the phone's
  version of the desktop's saved views. There are deliberately no built-in
  presets: they were tried ("price drops", "a week for two") and taken out
  so the row holds only what the visitor chose. Like saves and tags they live
  in `localStorage` (`FILTER_PRESETS_STORAGE_KEY`) through
  `useFilterPresets`, per device. A saved set is every field of the filter
  state **except the search text**, so applying one keeps what is typed. A
  chip is lit when the current filters equal it — compared with arrays
  sorted, because chip order is tap order — and tapping a lit chip goes back
  to the defaults. Stored sets are merged over `DEFAULT_FILTERS` on load, so
  a filter field added later does not break one saved before it existed. The
  desktop table keeps its own saved views (`FilterTemplateBar`), which are
  MRT column filters and a different shape.
- **Resort and Hotel are drill-in pickers** (`ValuePicker`), not chip rows:
  hundreds of values each. Select all / None live in the list *header*, never
  as list rows — inside the list is exactly what made the desktop All button
  report "1 selected". The hotel list is scoped to the chosen resorts.
- **A short result list explains itself.** When a search matches more than
  the filters allow through, the list says how many are hidden and offers one
  tap to clear. Silence there reads as a broken index.
- The season calendar uses one hue at varying weight — the aqua/red pair
  means price *change*, and a dear week is not a week that rose.

## Opening an offer

A row is the offer, so clicking anywhere on it opens the offer — on both
surfaces. `features/offers/offer-detail/components/OfferPanel.tsx` renders one tree in two shells:
full screen on a phone (`surface="sheet"`), a 440px panel on the right of the
table on a desktop (`surface="drawer"`). Two copies of that content would have
drifted apart by the second change, so there is only one.

- **Opening an offer does not re-render the table.** The open offer's key
  lives in the `useOpenOffer` store; a row's click writes to it with
  `getState()` and `TableOfferPanel` is the only subscriber. With the key in
  `OffersTable`'s own state, every open and every close re-rendered the
  whole table under the panel. `TableOfferPanel` builds its offers only once
  a key is set, after warming `buildOffers` on idle so the first open finds
  it cached. The drawer opens with `disableScrollLock` (no full-page relayout
  to hide the scrollbar), a 170 ms slide (`PANEL_TRANSITION_MS`) and the map
  library already loaded: `usePreloadOfferPanel` imports Leaflet on idle on
  both the table page and the phone list. Measured: the click itself is
  ~5 ms of script and the panel's first frame ~120 ms on the slow sandbox,
  down from ~850 ms blocked.
- The desktop panel builds its detail model with `buildOffers` from the
  same query the phone uses, and finds the clicked offer by key.
  **`offerDetailKey` in `OffersTable` must stay character-for-character the
  same expression as `key` in `features/offers/lib/offerModel.ts`** — they are built from
  the same snapshot rows by different paths, and the day they disagree the
  drawer opens empty.
- **The drawer sits at `zIndex.modal`, not MUI's default `zIndex.drawer`.**
  MRT's full-screen table is a fixed Paper at `theme.zIndex.modal` (1300); a
  Drawer defaults to 1200, so clicking a row in full screen opened the panel
  *behind* the table. It is raised to exactly 1300, not 1301: at equal
  z-index the later portal wins, so the drawer lands over the table, and the
  resort card or full-screen map opened from inside the drawer — portalled
  later still — lands over the drawer. At 1301 the drawer would cover them.
- **The resort name keeps its own click**, with `stopPropagation`, because the
  resort and the offer are two different questions. Everywhere else on the row
  opens the offer.
- Grouping is on, and a group header row carries no offer: `muiTableBodyRowProps`
  returns `{}` for a row whose `original` has no `resortId`, so the header is
  not clickable and cannot open someone else's price.

- **The panel leads with what you are deciding on**, in this order: the
  price and its fact chips, "In the price", the map (or the hotel's own
  photos), then the price history. The header is the hotel, with resort,
  flag and operator under it. The map is a 132px strip
  (`OFFER_MAP_STRIP_HEIGHT_PX`); it used to open the panel at full height,
  which pushed the price below the fold on a phone.

## Flags, icons and "no change"

- **Flags are SVG (`shared/flags`), never emoji.** Windows has no flag
  glyphs and renders a regional-indicator pair as two letters, which is how
  the table read "IT ITA". `CountryFlag` paints the nine countries we
  carry and renders nothing for an unknown one; `Offer.iso2` feeds it.
- **One icon set: `OfferIcon`** (`features/offers/components`) — line
  icons for every board basis, property type, flights and party size.
  Emoji draw differently on every platform and sit at a different weight
  from the text beside them. Canvas text (the share card) carries words
  only, for the same reason.
- **The table's hotel cell is the hotel name and nothing else.** It used to
  carry the operator's own board text, usually Hebrew, under an English
  name; the board is the Meals column, and the raw text is its `title`.
- **An unchanged price is not news.** Under `UNCHANGED_PCT` a move is not
  printed as "0.0%", not coloured and not drawn as a flat grey sparkline:
  the phone row and the brand card show nothing, the table says a muted
  "No change", and the panel drops its overnight chip. `hasMoved()` in
  `OfferRow` is the one test; `changeLabel`/`changeColor` only take a real
  move.
- **Phone rows are three lines**: the hotel; resort, flag and operator;
  dates, nights and meals. The price column says who it is for ("for 2"),
  because a total without its party size is not comparable.
- **A selected filter chip is filled** — `brand` ground, `canvas` text and
  a drawn check — the same treatment as the primary button. The old pale
  frost fill with a "✓" character read as unselected on most screens.

## Saved offers

- **A heart saves an offer to watch later**, on every phone row and beside
  Share in the offer panel. The Saved tab (`/saved`, the third tab in the
  phone bar, a pill in the desktop top bar) lists them newest first, with a
  count badge on the tab. Like tags, saves live in `localStorage`
  (`SAVED_OFFERS_STORAGE_KEY`) through the `useSavedOffers` store — per
  device, because there is no account yet.
- **Saved by booking identity, not by key**, for the same reason as tags: the
  key ends in the price. `findOfferByKey` finds today's version of it.
- **Each save keeps the price it was saved at** and the facts needed to name
  it, so the Saved list can say "€120 less than when you saved it" — the
  point of watching — and can still show an offer the operator has stopped
  listing, as "no longer listed" with a Remove button, rather than letting it
  vanish silently. Under `SAVED_PRICE_TOLERANCE_EUR` it says "same price".
- **Saving is pink, a token of its own** (`saved` / `savedSoft`): the filled
  heart, the count badge, the Saved pill in the top bar and the empty-state
  heart. Not `brand`, so it reads as yours rather than as navigation, and
  deliberately not `negative`: red is the "dearer" half of the change pair
  and means a price went up. Text on a `saved` fill is `surface`, which is
  white in light mode and navy in dark, where the pink is lifted too far for
  white to read.
- **The Saved screen leads with the answer to "was it worth watching?"** A
  pink summary card counts what is watched, what got cheaper and what got
  dearer, and says the net move of all of them in one sentence. Each save is
  its own card, not a list row: the offer row on top, then a footer with the
  since-saved pill and how many days until departure. The card's leading edge
  is coloured by that move — aqua, red, or pink when nothing has moved — so a
  scroll down the list reads at a glance. Sort is Newest / Biggest drop /
  Soonest; offers no longer listed always sort last. The day count is worked
  out after mount, for the same reason as `TodayStamp`.
- **An empty Saved screen teaches rather than apologises**: the heart beats
  (still under reduced motion) above three numbered steps — tap the heart, we
  recheck nightly, see the move here — and a Browse offers button.
- Every write loads the store first, so a save made before anything read
  storage cannot overwrite what was already there.

## Tags and sharing an offer

- **A tag is a word you give an offer, and typing it into search opens it.**
  `OfferTags` sits at the bottom of the panel; tags live in `localStorage`
  (`OFFER_TAGS_STORAGE_KEY`) through the `useOfferTags` store, so they are
  per device, not per account — there is no user to hang them on yet. A tag
  is matched by its search skeleton (`tagId` is `searchKey`), so "Feb Trip"
  and "feb-trip" are one tag. One tag points at one offer; adding it to a
  second offer moves it and says so.
- **The search waits `TAG_OPEN_SETTLE_MS` before opening**, on top of the
  search box's own settle, so typing "bansko" past a tag called "ban" does
  not snatch the panel open mid-word.
- **Tags and links store the offer key but match on its booking identity.**
  `Offer.key` ends in the price, which changes most nights; a tag keyed on
  the exact key would die the first time the price moved. `findOfferByKey`
  takes the exact key first and otherwise the cheapest offer with the same
  `source|resortId|hotel|date|nights`.
- **Share** is a labelled button in the panel header, not beside "Open on …": in the bottom corner it was easy to miss and sat where floating widgets cover it. The card is drawn on a canvas
  (`shareCard.ts`) at 1200×630, the size chat apps preview, in the brand
  gradient with white text in both themes, like `BrandHero`. The link is
  `/?offer=<key>`; `useOfferLink` opens it once the offers have loaded and
  strips the parameter, so a reload doesn't reopen it. The native share
  sheet (with the PNG attached where `canShare` allows files) only shows
  where `navigator.share` exists; copy link and save image always do.

## One offer's price history

Tapping an offer opens the sheet, and under the resort chips sits
`features/offers/offer-detail/components/OfferPriceHistory.tsx` — what *this* offer has cost on every
night it was collected: this operator, this property, this departure, this
stay length. It replaced a row of bare bars with no axis, no dates and no way
to read a value off it.

- **Only collected nights are drawn**, as dots with straight segments between
  them. A missed night widens the gap rather than inventing a reading, because
  a hole in collection drawn as a point becomes a price move that never
  happened.
- **The y axis does not start at zero**, and the visible span has a floor. A
  EUR 4,500 holiday that moved EUR 80 is a flat line against a zero baseline,
  and a EUR 5 wobble on a collapsed domain is a cliff.
- **The line is coloured by the net move**, aqua down and red up - the change
  pair, never used here for level. Taps anywhere in a point's column select
  that night, since a 2px dot is not a thumb target.
- The "Show every night" list is the readable equivalent of the line, the same
  relief the desktop charts get from `ChartCard`'s table view.

## The resort card

Every resort name — in the phone list, in the offer sheet, in the desktop
table — opens one dialog (`features/resorts/components/ResortCard.tsx`), mounted once in
`app/layout.tsx` and opened through the `useResortCard` store rather than
threaded down as props.

- **`features/resorts/lib/resortCatalogue.ts`** is the catalogue, keyed by `resortKey`, with
  a photo, coordinates, a one-line description and the stats. Every field is
  optional and a missing figure renders a dash: "we don't know" and "zero" are
  different statements, and a resort with no photo still gets a usable card.
- **Photos are Wikimedia Commons files** chosen for a snowy wide shot. The
  credit line under the picture is the licence condition, not decoration —
  don't remove it. `buildPhotoUrl()` goes through `Special:FilePath`, which
  redirects to upload.wikimedia.org, so both hosts are in the CSP's `img-src`.
- **Two statistics caveats, written up in the file's header.** `pisteKm` for a
  resort inside a linked area is its own sector where a source separates it and
  the whole domain where none does (`linkedArea` names it); Les Gets and
  Morzine overlap and must not be added. `snowfallCm` comes from OnTheSnow's
  report-built averages, which undercount, and is left out entirely for
  Bulgaria, Andorra, Georgia and North Macedonia where the published figures
  are plainly reporting gaps. The card says so under the number.
- **The map is Leaflet with OpenStreetMap tiles**, imported dynamically because
  Leaflet touches `window` as it initialises. The marker is a `circleMarker`,
  not the default pin — the pin is a PNG inside the package and goes missing
  behind a rewritten asset path. Dark mode inverts the tile pane and spins the
  hue back rather than adding a second tile provider. `invalidateSize()` after
  a tick is required: the container is sized by CSS, which Leaflet cannot see
  during the first paint.
- Satellite villages (Arc 1800, Arc 2000, Peisey-Vallandry, Marilleva) carry
  `sharesCardWith` and show their parent's card under their own name.

## Hotel photos

The offer sheet opens with a `PhotoCarousel` (`features/resorts/hotels/components/`): swipe or
tap the arrows, tap a photo for full screen with arrow-key paging. Paging is
CSS scroll-snap, not a carousel library, and the dots follow the scroll offset
rather than the last button pressed.

What feeds it is the hard part. **`features/resorts/hotels/lib/hotelPhotos.ts` holds five
properties out of sixty-nine.** Freely-licensed photography of a three-star ski
hotel barely exists: a mountain is shot by thousands of visitors who upload
under open licences, a hotel's pictures are shot by the hotel. A full Commons
sweep matched English pubs called The Lion Hotel, a Marco Polo in Hong Kong,
icebergs in Greenland and a Styrian town hall. Every entry in that file was
confirmed by eye; **never add one on a name match**, because a wrong hotel
photo is a picture of a building the traveller will not be staying in, shown
beside the price they might pay for it.

Where a property has no photo of its own, its slot is taken by `HotelMap` —
a small inert map of where the place stands, tappable to a full-screen one you
can pan and zoom. That is the other thing you want to know about a hotel and
the one we can source honestly; a photo of the valley in the hotel's slot
would be a lie with a price next to it.

**`features/resorts/hotels/lib/hotelPlaces.ts` has building-level coordinates for 22 of the
69 properties**, geocoded through Nominatim and filtered twice: anything over
20 km from its resort was dropped (that is what stops "Rila" in Borovets
landing on the Rila Monastery), and so was any result whose OSM type was not
somewhere you can sleep — the raw sweep offered a drinking fountain, a
ski-lift pylon, a cinema and a deli counter. The other 47 fall back to the
resort centre and the caption says the pin is approximate. Do not remove that
caption to make the card look tidier.

Filling this out properly needs a licensed source — an affiliate content API
(Booking.com, Expedia) grants display rights, as does the hotels' own
permission, or photographs taken by whoever runs the site. The carousel reads
whatever that map holds, so adding a source later is a data job, not a UI one.

## The offers table

- **The order of the columns is the product.** `COLUMN_ORDER` puts resort,
  hotel, total and each first, so the price is on screen the moment the page
  loads. **Total and Each are one block**: both carry a `color-mix` tint over
  whatever is behind them, a hairline on the block's two outer edges and a
  darker `inkFaint` rule between them, so the pair reads as one answer with
  two halves. All three edges are `inset` box-shadows on the cells rather than
  borders, which is why the row hover still shows through and why it holds up
  in dark mode, where a drop shadow would be invisible. Both are centred, and
  centring needs `justifyContent` as well as `text-align` because
  `layoutMode: "grid"` makes every cell a flex container — and the price
  overrides have to come last in the `sx` or the base header rules win. The columns declare about 2,000px against a frame of roughly
  1,330px, so anything after those four needs a sideways scroll — which is
  fine for Meals and Package and fatal for the price. Column pinning was tried
  first and abandoned: with `layoutMode: "grid"` the sticky right-hand group
  left the unpinned headers bleeding through it.
- **Two ways through a long list, and scrolling is the default.** The bottom
  bar carries the whole apparatus on one 32px row: the Endless scroll / Pages
  switch on the left, MRT's own paginator on the right. The two modes are not
  separate machinery — **scrolling is a page that grows**. Reaching within
  `SCROLL_REACH_PX` of the container's bottom adds `SCROLL_CHUNK` to
  `pageSize` and leaves `pageIndex` where it is, so the page arrows keep
  working in either mode and page three can grow exactly like page one.
  Growth is capped at the unfiltered `rows.length`, which only over-estimates
  what is left, so the page cannot grow forever. The count is MRT's own
  "1-150 of 2,742". A hand-rolled count in `renderBottomToolbarCustomActions`
  was tried and removed: it said the same thing the paginator already said.
  Note that the renderer itself is not free — its mere presence flips MRT's
  pagination from `position: absolute` to `relative`, so anything rendered
  there must not be `width: 100%` or the paginator is pushed onto a second
  line and the bar doubles in height. Any change of filter, sort, search or
  party size resets the page and scrolls back to the top — a grown page held
  across a filter change would show a jarringly long list of a suddenly small
  result.
- **A table render is cheap, and a search costs exactly one.** Measured in a
  production build on the sandbox's slow CPU, a search went from two renders
  of ~400 ms each to one of ~100 ms, and a keystroke to new rows painted is
  about 220 ms including the deliberate pause. What it took, most valuable
  first:
  - **Cells are plain elements with static classes**
    (`OffersTable.module.css`), not `Box`/`Typography` with `sx`. Profiling
    showed MUI's `sx` processing and emotion's style serialisation as the
    single largest cost of a render — paid per element, per row, per render.
    Native `title` attributes replaced the per-cell `Tooltip`s, a plain `<a>`
    replaced the `IconButton` and an `<img>` the `Avatar`.
  - **Cell and row styling lives once, on the Paper** (`tableBodySx.ts`).
    `muiTableBodyCellProps` only returns a class name (`ss-col-<id>`) and
    `muiTableBodyRowProps` only handlers, so MRT has no per-cell `sx` of
    ours to process.
  - **Rows are virtualised at a fixed height.** Only the rows in view (plus
    `ROW_OVERSCAN`) are rendered, and `measureElement` returns
    `ROW_HEIGHT_PX` instead of measuring: MRT's default measures every row
    with `getBoundingClientRect`, which forced a layout per row and was the
    single hottest function at load. Fixed height means the hotel name and
    the board caption are one line each with an ellipsis (the full name is
    the `title`, and in the offer panel). Endless scroll still works — the
    page grows, the virtualiser draws the visible slice of it.
  - **The always-mounted filter controls cost nothing per render.** They
    are `Memo*` versions of `MultiSelectFilter`, `DateRangeFilter` and
    `NumberRangeFilter`, given the column's filter value as a prop purely so
    the memo breaks when the filter changes, and fed option lists that are
    module constants or memos — an inline `.map()` there defeats the memo.
    `MultiSelectFilter` only builds its menu items while its menu is open:
    MUI's `Select` walks and clones every child on every render, and the
    hotel list has hundreds.
  - **`autoResetPageIndex: false`.** TanStack reset the page in an effect
    after every data change, which was a second full render for every search;
    the `shownShape` reset already does it in the first.
  - **Dates sort with `"basic"`, names with `"text"`.** The default for a
    string column is `alphanumeric`, which splits both strings with a regex
    on every comparison — thousands of comparisons per sort.
  - **The search box owns its text** (`TableSearch`) and hands it to the
    table after `SEARCH_SETTLE_MS` (60 ms) without another key; rows are
    matched against a `WeakMap` of prebuilt haystacks; and filter options and
    hotel labels come from `brandRows`, so a search never rebuilds the
    columns.
  Two things were tried and taken out. **Rendering search results inside a
  `useTransition`** made it slower: the expensive parts — MRT's row models
  and the commit — are each a single uninterruptible block, so every
  keystroke restarted the same work. **Search as an MRT global filter**, to
  keep the table's data identical across searches, never filtered at all,
  and the row model turned out to cost under a millisecond anyway. Still on
  the table, out of our hands: MRT's container re-reads both toolbar heights
  in a layout effect with no dependencies, forcing a layout on every render.
- **The table sorts by departure date.** A € a night column was built and
  then taken out again by choice; it is worth knowing that total price is not
  comparable across stay lengths, so a sort on Total ranks three-night breaks
  above weeks rather than ranking value.
- **"Since first seen" is measured over the watched window, not overnight.**
  The sparkline beside it draws the same series, so the number and the picture
  always agree; its key is `source|resortId|departure|nights`, the series
  identity, which merges Issta's several same-price-shape rows into one line.
  A move under 0.05% prints a muted "0%" rather than "+0.0%", and an offer
  seen only once prints a dash — the column is empty until the history query
  lands, and the table never waits for it.
- **Opening the filters is a CSS change, not a React render.** MRT is told
  `showColumnFilters: true` permanently, so every filter control mounts once
  with the table and stays mounted — that is the preload. Whether the row is
  *seen* is one attribute, `data-filter-row="open" | "closed"`, on the table's
  Paper. The Filters button writes it through the `useFilterRow` store, and
  `OffersTable` applies it from a `useFilterRow.subscribe` callback straight
  onto `tablePaperRef` — synchronously, inside the click, before React has
  re-rendered anything. Only `FiltersToggle` subscribes to the store's state,
  so the only component that re-renders on a toggle is the button itself.
  Measured in a production build: about 1ms of script per toggle, the rest
  is the browser re-laying the visible rows.
  Everything that differs between the two states lives in
  `features/offers/lib/filterRowSx.ts`, keyed off that attribute: header
  heights and padding, label wrapping, the filters' `display`, and the wider
  filter-row widths. Widths go in as **`!important` overrides of MRT's own
  CSS variables** (`--header-<id>-size`, `--col-<id>-size`) on the `<table>`
  — MRT writes those variables inline, and an important declaration in a
  stylesheet outranks a normal inline one, so a width change needs no React
  state at all. `WIDTH_KEY_BY_COLUMN_ID` maps column ids onto `COLUMN_WIDTH`
  keys, because the two were never the same words (`brandSlug` / `brand`,
  `date` / `dates`, `propertyType` / `type`); a new column needs an entry or
  it keeps its closed width when the filters open.
  Three things were tried before this and each left a visible wait: a
  `useTransition` (stopped the click blocking, not the work), moving widths
  out of the column definitions into `columnSizing` state (stopped the
  definitions rebuilding, but MRT's filter `Collapse` still mounted thirteen
  filter controls and animated their height on every open), and the original
  `size` computed from the toggle (rebuilt all fifteen definitions).
- **Header labels are centred vertically when closed and top-aligned when
  open.** Closed, the header is one nowrap line with 4px of padding and no
  minimum height — about 33px, the text and nothing else. Open, labels sit at
  the top, wrap again, and the filter controls are pushed to the bottom with
  `margin-top: auto`, so every column's control lines up on one baseline
  whatever its label does. A label too long for its column widens the column
  rather than wrapping when closed, which is why `change` is 142px: "Since
  first seen" on one line is the constraint, not the cell content.
- **Nested `sx` keys replace, they do not merge.** `{...base, ...price}` where
  both carry `"& .Mui-TableHeadCell-Content-Wrapper"` keeps only the price
  version, which is how Total and Each lost their 13.5px bold label and sat
  4px higher than every other header in a 24px MUI default line. The price
  overrides are now spread *inside* each nested key, behind a `centred` flag.
- **The sticky header is forced to `opacity: 1`.** MRT gives a sticky `thead`
  0.97, which reads as nothing until the filters are open and a tall header
  sits over scrolled rows — then the rows show through it clearly enough to
  read. Same reason the pinned Open cell gets `opacity: 1` and loses MRT's
  grey `::before` overlay: with both, its header is the same blue as the rest.
- **The filter row is closed by default**, behind a Filters button carrying
  the count of active filters. Open, it costs 104px of header — a fifth of the
  visible table before a single row. **Columns carry two widths**: `COLUMN_WIDTH`
  is what the cell content needs, and `FILTER_ROW_WIDTH` widens the handful of
  columns whose filter control is bigger than their text — Dates needs 336px
  for two 16px date inputs against 196 for "22 Nov → 29 Nov", and Total needs
  204 for a min/max pair against 126 — two number fields of at least 86px
  each, because at 74px the browser's spinner arrows ate the digits and the
  Max field ran out under the Each column. Closed, that buys back about 240px,
  which is two more columns on screen. Shrinking the open widths instead
  clips the native date control to "mm/dd/y", which is the trap recorded
  under the 16px rule.
- **A row is a button.** It carries `tabIndex`, `role="button"` and Enter/Space
  handling as well as the click, because the only way to open an offer used to
  be a mouse. **The row, not the cell, carries the background** — hover
  included — so the pinned Open column can take `bgcolor: "inherit"` and look
  like every other cell while still being opaque enough to occlude what
  scrolls under it. Give that cell a colour of its own and it stops following
  the hover, which is what made it read as a separate rail.
- **The toolbar is deliberately thin.** `renderToolbarInternalActions` renders
  only the column show/hide and full-screen buttons: the density toggle is
  off, and MRT's own filter toggle is gone because the Filters button beside
  it does the same thing. The Travelling picker lost its tooltip for the same
  reason — the rule it explained ("operators sell a room, not a seat") is
  written in the offer sheet, where someone deciding actually reads it.
- **Hotels.** Rows share a `hotelKey` when they are the same property across
  operators (see Backend/src/hotels). `features/offers/lib/hotelLabels.ts` picks one display
  name per key, so a hotel reads and filters as one hotel whatever each
  operator called it.
- **Property type** is hotel / club / apartment / chalet. The table opens
  filtered to hotels and clubs - self-catering isn't comparable with half
  board - through `DEFAULT_FILTERS`, which "Clear" restores rather than
  emptying.
- **Every multi-select filter is `MultiSelectFilter`**: it starts from "all"
  and lets you take values away, with All / None buttons and a search box past
  eight options. An empty value means no filter, so "All" just clears it.
- **Party size filters rows**, it does not divide a price: operators sell a
  room, so an offer priced for two is not a deal for four. The picker lists
  only sizes some operator actually sells.
- Country is shown by default, Status hidden (a Club Med urgency flag the
  other five never set). Visibility is state with a setter - passing a memo
  into `state` freezes the show/hide panel.

## Board basis and room occupancy

`features/offers/inclusions/lib/board.ts` maps every spelling the six operators use —
`ארוחת בוקר`, `Half board`, `DPIND`, nothing at all — onto one scale
(room-only / breakfast / half-board / full-board / all-inclusive / unknown).
`unknown` is shown as "meals ?" rather than guessed: breakfast printed on a
room-only price is the kind of error someone books on.

- **Ofir Tours** prints the board on the card, in the span straight after the
  nights span. The old regex also swallowed the transfers badge and the party
  string, which is why stored snapshots have `board: "3 מבוגרים"` — fixed with
  a reject list, and the card's transfers badge is now stored too.
- **Club Med** states no board per offer and needs none: its winter villages
  are all-inclusive by construction, so that is a source-level default.
- **Belambra** already carries board codes; `AIIND`, `DPIND`, `DPRMIND`,
  `PCRMIND`, `LOC` all map.
- **Skideal, Pingwin and Issta all state the board — just not where the
  prices are.** Skideal prints the package on its `/site/<resort>/` page,
  Pingwin on each hotel page under "המחיר כולל", Issta on the results cards
  the collector already sweeps for hotel names. All three now arrive on the
  row; see the backend notes for how each is joined back on.
- **Pattern order in `board.ts` is the whole trick.** They are tested top to
  bottom, first hit wins, so every line must be narrower than the ones below
  it. `ארוחות בוקר וערב` is half board and contains the word for breakfast:
  tested after the breakfast line it reads as breakfast, and dinner quietly
  leaves the price. Same for `ארוחות בוקר, צהריים וערב`, which is full board
  and contains both. Operators also write the same meal several ways —
  Skideal pluralises and adds where it is served, Issta hyphenates and marks
  kosher half board, its package list says `B&B` — and the tests in the
  patterns' comment cover every spelling seen live.

- **Issta used to be unknown per offer, and the reason is still worth knowing.**
  Their feed has no board field, and the several rows a hotel has for one date
  — identical but for price — are **board baskets, not room grades**: for
  Vihren on 2027-01-28, the 1,009 and 1,079 per person match the breakfast and
  half-board grand totals exactly. `basisid=0` in the deep link means
  *breakfast*, not "any basis" (checked live), so the link can land on a board
  the price does not belong to. Boards could be recovered by matching prices
  against a details page per basket shape — not per offer — but that is not
  built.

Room occupancy is `pax`: the party the operator priced, not a capacity. The
sheet says so, because an offer sold for three is a different product from the
same room sold for two, never that price divided.

## What a price includes

Six operators quote a number for the same week and mean different things by
it, and none of them publish an "includes flights" field. `features/offers/inclusions/lib/packageInclusions.ts` records the answer per operator, with the evidence, in three
states — and `unknown` is a real state, because a wrong flight badge is one
someone books on.

- **Issta** and **Club Med**: flights from Tel Aviv, transfers and a lift pass,
  high confidence. Club Med was settled by experiment rather than by reading:
  the same calendar call for Tignes returns €5,660–5,836 varying by date with
  `departureCity: "TLV"` and a flat €4,802 for every date without it. Only a
  flight prices by date. Issta's own feed carries `DepartureCode: "TLV"` and
  `PackageType: 1` on all 605 live options, now stored per row as
  `departsFrom`.
- **Pingwin** and **Skideal**: flight and transfers included, lift pass varies.
  Pingwin sells some departures from **Haifa**, and Skideal never states a
  departure airport anywhere on its site — so neither gets an unqualified
  "from Tel Aviv".
- **Ofir Tours**: transfers on every listing, flights only on "full packages"
  by their own wording. Classified `unknown`, not `included`.
- **Belambra**: accommodation only. Their search has no departure city at all,
  so the price cannot vary by where you start.

**The offer's own page beats its operator's habit.** `offerInclusions(source,
offer.stated)` starts from the table above and overwrites whatever that one
offer actually stated — Ophir's promotion pages name both legs, the airline,
the baggage in the fare and the days of lift pass, so those rows answer
"flights included, from Tel Aviv" instead of inheriting the cautious `varies`
their cards earn. Stating anything lifts that offer's confidence to high: it
was read off the page the shopper is about to open. An unstated field is still
unstated — `flightStatus(source, undefined)` falls back to the operator.

**Skideal links are per resort.** `/site/<resort>/` is the only page that
lists departures; the package permalink and `/hotel/<slug>/` both render site
chrome and nothing to book (checked live 2026-10-27). Rows collected before
that date still carry the old links until the collector re-runs.

**The offers list opens filtered to flight-inclusive packages**, on both the
phone and the table. That hides about a fifth of the rows, so the chip for it
is always rendered even at its default — a default-on filter that is invisible
is a bug report waiting to happen.

Two unresolved data issues this turned up, both in the backend:
Belambra's self-catering (`LOC`) rows are priced **per accommodation**, not
per person, so they are stored in the wrong unit and undercut every other
operator; and Club Med's stored prices jumped ~40% between the 17 Oct snapshot
and a live call, which is either an October sale or a collection fault and is
worth a look.

## The analytics page

Four questions, one chart each, in this order on both surfaces. It replaced a
self-playing swarm of every offer, a snapshot scrubber and a cheapest-resorts
bar chart: they were striking, but none of them answered a question a
traveller asks, and the swarm alone was a canvas, a playback loop and a page
of rules to keep it honest.

- **Market pulse** (`MarketPulse`, `lib/marketPulse.ts`) — is it getting
  cheaper? Each collected night, every offer is compared with **its own
  previous observation** (not with "yesterday", so a night an operator skipped
  doesn't fabricate a move); bars count how many fell and rose by at least
  `PULSE_MOVE_PCT`, and the line is the chained matched-basket index of the
  same comparisons. A night on which fewer than `PULSE_MIN_IDENTITY_OVERLAP` of
  the offers were seen before is skipped and the index carries forward — that
  is how it survives the identity breaks described under Data. The headline
  says the move in words ("up 5.4% since 15 Oct"); it is a magnitude beside a
  word, so it carries no sign.
- **Season calendar** (`SeasonCalendar`, `lib/seasonCalendar.ts`) — which
  week, which resort? The twelve resorts with the most flight packages, by
  Monday of the departure week, each cell the cheapest per person per night.
  One hue on a log scale clipped at the 3rd and 97th percentile, floored at
  `CALENDAR_RAMP_FLOOR` so the cheapest cells still read against a dark card.
  Each row's cheapest week is outlined; a tap (or hover) reads a cell in the
  line under the grid, which opens on the cheapest cell of all. The grid
  scrolls sideways on a phone with the names pinned, and the whole grid is
  `dir="ltr"` in Hebrew, like every chart, so time runs the same way as on the
  axis of every other chart.
- **Budget finder** (`BudgetFinder`, `lib/budgetFinder.ts`) — where can I go
  for €X? Flight packages sold for exactly two (`BUDGET_PARTY`; party size
  filters, it never divides), at or under the slider, grouped by resort with
  the count and the cheapest total. The slider's range runs from the cheapest
  package to the 90th percentile and opens on the median, so it starts on an
  answer rather than on zero. Stay length is a toggle: short breaks are up to
  `BUDGET_SHORT_MAX_NIGHTS`.
- **When each operator is cheapest** — kept as it was; see the next section.
- The calendar and the budget finder both count only **flight-inclusive**
  packages (`flights === "included"`), the same default the offers list
  opens on, so a land-only price never sits beside a package as if it were
  the same thing. Resort names in both open the resort card.

## When each operator is cheapest

`OperatorSeasonLines` is the analytics page's season chart, and the only one
on a brand page besides the spread. One line per operator following the
cheapest night it sells for each departure week, in that operator's own brand
colour, over a log price axis.

- **It replaced two charts, not one.** "When in the season to go" drew the
  market as a single line, which hid the fact that the market is six
  businesses with different price floors; "What changed since the last price
  check" was a top-five list that the table's own change column now covers per
  row. `MoversDumbbell` and `MarketIndexLine` were deleted at the same time —
  both had been written, maintained and never rendered anywhere.
- **Every week an operator actually sells carries a dot.** Pingwin lists 289
  offers across just **four** departure weeks, so without the dots its line
  looks like a broken render rather than an operator that sells four fixed
  dates. The dots are the same convention as the offer price history: a mark
  means a reading, a gap means no reading.
- **The line breaks over weeks an operator does not sell** (`line.defined`)
  rather than running straight through them, for the same reason.
- **The price domain comes from the data, never from a seeded floor.** It was
  first written `Math.min(...values, 1)`, which pins the low at €1 whatever
  the data says and crams every line into the top third of the band.
- Hovering the chart gives every operator's price for the nearest week, sorted
  cheapest first; hovering a legend entry fades the other lines.

## Charts — house rules

All charts are hand-rolled SVG: d3 does the maths, React renders. Before
touching one, read `features/analytics/charts/components/OperatorSeasonLines.tsx` and
`MarketPulse.tsx`.

- Wrap every chart in `ChartCard` with a title, a how-to-read subtitle, and a
  **table view** (`tableRows`/`tableColumns`). The table is the accessibility
  relief for the aqua fill, which sits at 2.82:1 on white — not optional.
- Colour only from `shared/charts/lib/palette.ts`. Aqua = cheaper, red = pricier, and
  that diverging pair is for price *change* only. The pair is CVD-validated
  (green/red fails at ΔE 4.1); do not re-tune it by eye.
- **Colour snaps, position tweens.** The scale passes through neutral, so a
  tweened fill reads "no change" mid-transition.
- Motion only through `useChartMotion()`; never hard-code a duration and never
  call `useReducedMotion` directly. Morph a path's `d` with `useAnimatedPath`
  (it interpolates points, not strings). Never use framer's `pathLength` on a
  changing `d` — it measures geometry on every change and only plays once.
- An attribute that appears in `animate` must **not** also be a static prop, or
  framer owns it and React's value is ignored (half the mark teleports).
- React keys are stable offer keys, never array indices — a filtered list
  recycles index 5 onto an unrelated offer and tweens between the two.
- Never animate axes, gridlines or reference lines: if the frame moves with the
  marks, nothing is measurable.
- Performance: ~700 offers. Budget ~150 framer-motion elements per page. Large
  sets get plain SVG with a CSS transform transition, or one combined path.

## Data

`features/analytics/lib/deriveSeries.ts` folds nightly snapshots into a `SeriesIndex`. An
offer's identity is `source|resortId|departure|nights` — stay length is part of
it because operators sell 3- and 7-night packages for the same hotel and date,
and merging them reports the swap as a price move.

Prices are per person. Compare **per night** (`nights ?? brand.defaultNights`)
whenever mixing operators, or short breaks look like bargains.

Rows carry `resort` (canonical English), `resortKey`, `hotel`, `board` and
`url`. Display the hotel separately; don't concatenate it into the resort.

**Offer identity is not stable across the whole stored history.** The resort
and hotel backfills were run on different nights, and `nights` arrived
mid-season, so on some boundary nights every key changed at once: Club Med
shares 0% of its keys between 17 and 18 Oct and 36% between 19 and 20 Oct,
Skideal 0% across three separate boundaries, Ofir Tours 0% between 19 and 20
Oct. From 21 Oct every source holds above 90%. Anything that compares an offer
with its own past has to cope: the market pulse skips any night on which
fewer than half the offers had been seen before (`PULSE_MIN_IDENTITY_OVERLAP`)
and carries its index forward unchanged. Re-running a backfill over the whole
of `data/` would heal it properly.

## Languages

The site speaks English, Hebrew, Russian, French, Spanish, Portuguese and
Catalan through next-intl, with no
locale in the URL: the language lives in the `NEXT_LOCALE` cookie.

- **First visit.** `proxy.ts` sees no cookie and asks `i18n/detectLocale.ts`.
  The country comes from a hosting header (`x-vercel-ip-country`,
  `cf-ipcountry`, CloudFront) when there is one, otherwise from a lookup of the
  visitor's IP (api.country.is, then ipapi.co, 900 ms each, cached per IP).
  On localhost the visitor's IP is private, so it looks up the machine's own
  public address — which is the visitor's. Israel → Hebrew; Russia, Belarus,
  Kazakhstan, Kyrgyzstan → Russian; France, Monaco, Luxembourg → French;
  Andorra → Catalan; Spain and Spanish-speaking Latin America → Spanish;
  Portugal, Brazil, Angola, Mozambique, Cape Verde → Portuguese;
  anywhere else → English. If every lookup fails it falls back to the
  browser's Accept-Language, then English. The answer is written to the cookie
  so the lookup happens once per visitor, and passed to the same request in
  the `x-skisense-locale` header because the new cookie isn't visible until
  the next one.
- **Switching.** The language button left of Analytics (desktop and phone)
  writes the cookie and reloads. A reload, not a router refresh, because the
  model caches (WeakMaps keyed by data identity) and the emotion cache would
  otherwise keep the old language's strings and direction.
- **Messages.** `messages/<locale>/<namespace>.json`, one namespace per area
  (common, shell, offers, filters, offerDetail, resorts, analytics, brands).
  Keys are type-checked against the English files (`global.d.ts`), so a typo
  or a key missing from English fails `tsc`. The other three locales must
  carry the same keys. Plurals are ICU: Russian needs one/few/many/other.
  Library code never translates: it takes a typed translator
  (`OffersT`) or returns ids, and `useOfferLabels()` is the one place board,
  room, flight, inclusion, property-type and sort labels come from.
- **Not translated:** operator names, resort and hotel names from the data.
  Resort blurbs are translated per resort id (`resorts.blurbs.<id>`), falling
  back to the catalogue's English.
- **Hebrew is right-to-left.** `<html dir>` follows the locale, the MUI theme
  gets `direction: "rtl"`, and emotion runs `stylis-plugin-rtl`, which mirrors
  every left/right in `sx` automatically — never hand-flip an `sx` value. CSS
  modules and globals.css are not mirrored, so they use logical properties.
  Two exceptions on purpose: SVG charts and the Leaflet map stay
  left-to-right (`[dir="rtl"] svg` in globals.css), and anything positioned
  from chart geometry (the chart tooltip) sets left/top in
  the inline `style`, which the plugin doesn't touch. Signed numbers (+3.2%,
  −€40) are wrapped in an LTR isolate (`ltr()`) or the sign jumps to the far
  end in Hebrew. Date ranges use ← in Hebrew.
- **The table's own controls** come from Material React Table's locale
  packs; it has none for Catalan, so Catalan uses the Spanish pack.
- **Fonts.** Heebo follows Inter in the stack for Hebrew glyphs; Inter covers
  Cyrillic.
- **Search** keeps Latin, Hebrew and Cyrillic letters, so a Russian query is
  no longer stripped to nothing.

## Rules the code no longer states out loud

These used to live as comments above the functions that enforce them. The
functions are named for what they do; this is why they do it.

**Money is the total the booking costs.** Operators quote in different units —
Issta prices a party, Ophir Tours prices a person in a room of two or three —
so collectors store one per-person figure plus the party it assumes, and
`totalPrice()` multiplies back up. The per-person figure is never a headline;
nobody pays it. `perPersonPrice()` at any other party size is arithmetic, not
a bookable price: hotels don't charge four people twice what they charge two.

**Party size filters, it never divides.** Operators sell a room, so
"travelling four" means "offers sold for four", not "a couple's price split
four ways".

**Comparisons are per night.** Issta sells 3-night breaks and Club Med sells
weeks; ranked on total price the short break always wins and the chart is
measuring stay length.

**A booking's identity is source, resort, hotel, departure and nights.** Hotel
and nights are in it because they are part of what you buy: Issta lists four
Bansko rooms under one resort id, and Pingwin sells 3- and 7-night packages for
the same hotel and date. Merge either and the swap between two products is
reported as a price move.

**"Still on sale" is per operator, not global.** Operators don't collect on the
same night, so a single latest-day cutoff marks five of six sources sold out.

**Search compares skeletons, not strings.** Nobody types the diacritics, nobody
matches an operator's capitalisation, and nobody remembers whether the hotel is
"Pas" or "Pass". Both sides lose accents, case and punctuation, and a doubled
letter collapses, so "pass" reaches "Pas" and "l'eclose" reaches "l eclose".
Every word typed must appear somewhere in the row; order does not matter.

**A missing figure renders a dash, never a zero.** "We don't know" and "zero"
are different statements, in the resort card's stats and everywhere else.

**Hebrew names are wrapped in bidi isolates.** Several resorts, hotels and
countries come back in Hebrew, and a right-to-left run dropped into an LTR
label ("Charlevoix · 14 Feb") reorders the text around it. `bidi()` wraps the
run in FSI…PDI; truncation measures the bare text and puts the isolates back,
because a truncated Hebrew name with no isolate causes the exact scrambling
the wrapper exists to prevent.

**Dates are built and parsed in UTC, and formatted in the page's language.**
A stay that crosses a daylight-saving change, assembled by adding days to a
local date, comes home an hour early and prints the day before. Every date and
number goes through `shared/format/formatters.ts`, which picks the Intl locale
from the active language (en-GB for English, so it stays day-first) and pins
the time zone to UTC. Nothing outside that file names a locale.

**The market index is a chained matched basket, not an average.** Averaging
every offer measures which offers exist: when the cheap departures sell out
the mean jumps although nothing got more expensive. Each step averages
per-offer price *ratios* over the offers present on both days and chains them
from 100, so a day with no overlap carries the index forward unchanged rather
than inventing a move. Ranks are likewise computed within a single day, for
the same reason.

**A move is measured against that offer's own previous observation**, not
against "yesterday", so a night a source failed to collect doesn't fabricate a
jump. Signed percentages always carry their sign, with U+2212 rather than a
hyphen so the minus is the same width as the plus; a bare "4.2%" reads as a
level.

**Today's date is rendered after mount, never during it.** `TodayStamp` is the
right-hand end of the hero's eyebrow line, sharing a row with "Alpine price
intelligence", and its first paint is empty. The server and the browser are in
different time zones and render at different instants, so a date put into the
server HTML is a hydration mismatch waiting for midnight. It is `variant:
"overline"` like the eyebrow it sits beside, baseline-aligned, so the two read
as one line rather than as a caption that happens to be nearby.

**Stored UI state is read after mount, never during render.** Saved views, the
theme choice and the last-used filters all live in `localStorage`, which does
not exist on the server: reading it during render breaks the server pass and
mismatches on hydration. Every read is wrapped, because private windows and
blocked site data throw, and losing a saved view must never break the screen.

**The theme effect that follows the OS deliberately does not sync on mount.**
On the first run it still sees the initial `"system"`, even though the effect
beside it has already read a stored choice — syncing there would overwrite
that choice, and someone who picked light on a dark machine would be back in
dark after every reload.

**Every input is at least 16px.** WebKit zooms the page whenever a focused
control is smaller, which is the lurch that used to happen on tapping search.
`maximum-scale` would stop it by taking pinch-zoom away from everyone, so the
floor is set on the fields instead — and the desktop Dates column is sized to
fit two 16px date inputs, because a narrower one clips the native control to
"mm/dd/y".
