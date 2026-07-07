# Architecture

Instagram Media Downloader (IMD) is a Chrome extension built with WXT, React 19,
TypeScript and Tailwind CSS v4. This document describes how the codebase is
structured, the design approach behind it, and the reasoning for the decisions
that shaped it. It is written for developers working on or extending the project,
not for end users.

The project is deliberately built to template quality: the intent is not just a
working downloader but a reusable foundation for future extensions, with the
architectural seams drawn explicitly rather than left to convention.

## 1. Design approach

The codebase is organised around **modular programming** in the classical sense —
Parnas's information hiding. Each module owns one decision and exposes a narrow,
typed interface; the design that is most likely to change (Instagram's payload
shape, the storage engine, the download mechanics) is hidden behind a boundary so
that a change on one side does not ripple across the others.

Three ideas do most of the structural work:

- **Layered architecture.** The code separates into a _content/extraction_ layer,
  a _storage_ layer, a _messaging_ layer, a _background orchestration_ layer, and a
  _UI_ layer. Dependencies point inward toward stable types (`MediaDescriptor`,
  `DownloadRecord`, `Settings`), never outward toward volatile concerns.

- **Feature-based (vertical-slice) organisation.** Within the UI, code is grouped
  by feature — `pages/downloads`, `pages/preferences`, `pages/about` — rather than
  by technical role. A page keeps its own filters, rows and menus next to it. Shared
  primitives are lifted only when a second consumer actually appears.

- **Repository pattern with a strict boundary against volatile sources.** Durable
  state lives behind repositories with `get`/`set`/`subscribe` semantics. The
  Instagram extractor is deliberately _not_ a repository — it is an
  anti-corruption layer, discussed in §3.

Two further principles are applied consistently and are worth stating because they
shaped what was left out as much as what was put in:

- **Explicit structural boundaries over convention-based ones.** Where the
  framework offers a batteries-included abstraction (WXT's storage helper, for
  instance) we frequently reach past it to a lower-level primitive we fully
  understand, so that each layer is legible rather than magical.

- **Simplicity bias — ceremony is dropped when the domain is thin.** There is no
  formal service wrapper, no hexagonal ports-and-adapters scaffolding, and no
  React Context for one-level state sharing. Those patterns are named and
  understood, then declined where the domain does not earn them.

## 2. Runtime contexts

A Chrome extension is not one program but several, running in isolated contexts
that can only communicate through defined channels. IMD uses four, each an
entrypoint under `src/entrypoints/`:

- **Background service worker** (`background.ts`) — the single authority over
  download _state_. It owns the `browser.downloads` API, the sequential bulk
  queue, and the `downloads.onChanged` listener. It is the only writer that issues
  or mutates in-flight downloads.

- **Content script** (`content.ts`) — injected into `*.instagram.com` in the
  **MAIN world** at `document_start`. Its sole job is network capture: it
  monkey-patches `fetch` and `XMLHttpRequest.open` to observe Instagram's own JSON
  responses and stash the media-bearing ones on `window.__IGDL__`.

- **Popup** (`popup/`) — the extension's primary surface. It reads the active
  tab's media, renders the thumbnail grid, and issues download commands.

- **Options / dashboard** (`options/`) — a full-tab page hosting download history,
  preferences and about, with sidebar navigation and a theme switcher.

These contexts never share memory. They coordinate through two mechanisms only:
**typed runtime messages** (commands, §5) and **shared storage with a change
signal** (state, §4). Keeping those two channels the _only_ channels is what keeps
the contexts decoupled.

## 3. Content extraction pipeline

Extracting media from Instagram is the part of the system most exposed to change,
so it receives the most deliberate isolation.

### The SPA trap

Instagram is a single-page app: client-side navigation swaps content without
reloading the document, so the server-injected `<script type="application/json">`
tags go stale after the first navigation. Reading only those tags yields correct
data on a fresh load and increasingly wrong data thereafter.

The fix is the content script's **network-capture hook**. By wrapping `fetch` and
`XHR` in the MAIN world, we observe the same API responses Instagram's own client
consumes, filter to those containing `"image_versions2"` or `"video_versions"`,
and keep the most recent `CAP = 20` payloads in a bounded cache on
`window.__IGDL__`. This survives SPA navigation because it tracks live traffic
rather than a static snapshot.

> The `cache.shift()` eviction is O(n) and perfectly acceptable at `CAP = 20`. A
> ring buffer or a `Map` keyed by shortcode would be the right move only if the cap
> grew by an order of magnitude.

### The pipeline as pure functions

Extraction proper runs extension-side as a chain of small, pure, independently
testable modules under `src/content/instagram/`:

```
readInstagramMedia  (in-page)  → raw JSON payloads + href
        │
collectNodes    → find media-bearing nodes anywhere in the payload tree
chooseNode      → pick the node matching the URL's shortcode (or a feed subset)
extractLeaves   → flatten carousels into individual leaves, carry attribution
buildDescriptors→ select best-resolution candidate, derive filename, thumbnail
deduplicate     → collapse by sourceUrl
        │
        → MediaDescriptor[]
```

Only `readInstagramMedia` runs in the page; everything downstream is a pure
transform of already-serialised material. This split is what makes the fragile
part small and the testable part large.

### media_type is the discriminator

Node classification keys on Instagram's `media_type` integer — `1` image, `2`
video, `8` carousel (`content/instagram/types.ts`). This is load-bearing: keying
on _key presence_ (e.g. treating any node with `image_versions2` as an image)
would misclassify a video's cover frame as a phantom image download, because
videos carry both an `image_versions2` cover and `video_versions`.

### The extractor as an anti-corruption layer

`content/instagram/extract.ts` is the boundary between a volatile external source
and the rest of the app. It is an **anti-corruption layer (ACL)**, not a
repository: it performs a one-shot, read-only translation of an untyped, unstable
payload into typed `MediaDescriptor`s. There is no store, no `get`/`set`, no
subscription — the repository pattern implies durable state with those semantics,
and this component has none. Naming it correctly matters because it sets the
expectation that this file _will_ change whenever Instagram changes, and nothing
behind the `MediaDescriptor` boundary should have to.

### Extensibility

The extractor implements a site-agnostic `MediaExtractor` interface
(`content/types.ts`): a `matches(url)` predicate, a serialisable `pageFn`, and a
`transform`. `run-extractor.ts` holds a registry and selects the first extractor
whose `matches` returns true. Adding a second site is a matter of implementing the
interface and registering it — the injection, transform and UI code are untouched.

> **A serialisation constraint worth flagging:** `executeScript({ func })`
> _serialises_ the injected function. `pageFn` therefore cannot close over
> module imports or outer-scope symbols — anything it needs must live inside it.
> This is why `readInstagramMedia` is self-contained and why all processing that
> _can_ live extension-side does.

## 4. Storage layer

The storage layer is where "explicit boundaries over convention" is most visible.
It splits into three repositories under `src/storage/`, each hiding its own
persistence decision behind a `get` / `set` / `subscribe` interface.

### downloads — IndexedDB behind a repository

Download history can grow large and needs indexed, paged, filtered queries, so it
is backed by **IndexedDB** (via `idb`) rather than `browser.storage.local`. The
object store carries two indexes — `by-createdAt` and `by-source` — which back the
history page's ordering, the paged query, the source-filter picker and the cheap
`count()`. The repository (`storage/downloads/repo.ts`) is the _only_ module that
knows IndexedDB exists; the rest of the app sees `DownloadRecord`, `page()`,
`list()` and friends.

Two query details are deliberate:

- `page()` walks the `by-createdAt` index with a cursor in `prev` order and
  collects only the requested window, so the history UI never materialises the
  whole store.
- `listSources()` walks the `by-source` index with a _key_ cursor and skips past
  each handle's duplicates via `continue(key + "\uffff")`, so its cost is roughly
  one step per _distinct_ source rather than per record.

### settings and queue — browser.storage.local

Settings and the bulk queue are small, whole-object values with no query needs, so
they use raw `browser.storage.local` with a merge-patch `set` and sensible
`DEFAULT_*` fallbacks. IndexedDB would be overkill here; the choice of engine
follows the shape of the data, not a house style.

### The change signal — a cross-context "doorbell"

IndexedDB has no cross-context change events, and even `storage.local` writes need
a uniform way for four isolated contexts to learn that state moved. The solution is
a **doorbell**:

- Every downloads write ends by calling `bumpRev()`, which increments a
  `downloads:rev` counter in `browser.storage.local` (`storage/downloads/signal.ts`).
- Subscribers listen to `browser.storage.onChanged`, watch only for that key, and
  **re-read** on any change. The listener carries no payload — it is a signal to
  refresh, not the data itself.

This is what lets the popup and the options page stay live while the background
worker is the one doing the writing. `settings` and `queue` follow the same
pattern keyed on their own storage keys. Keeping the signal payload-free keeps the
contract trivial: _something changed, go look._

## 5. Messaging — commands vs. state

Coordination between contexts is split cleanly into two directions, and the split
is intentional:

- **Commands flow through typed messages.** `messaging/contract.ts` defines `Msg`
  as a discriminated union — `downloads/start`, `pause`, `resume`, `cancel`,
  `retry`, `enqueue`, `queue-cancel` — with a single `sendMessage(msg)` helper.
  The background's `onMessage` switch is exhaustively typed against that union, so
  a new command is a compile error until it is handled.

- **State flows through storage + the doorbell.** The UI never receives download
  _results_ by message; it subscribes to the store and re-reads. Commands go one
  way (UI → background), state comes back the other (store → UI).

This separation is deliberate. Messages are fire-and-forget intentions; the store
is the single source of truth. The UI does not maintain its own copy of download
progress — it reflects the store, which the background keeps current.

---

## 6. Background orchestration

The background worker (`background.ts`) is the state authority. Its
responsibilities:

- **Command handling** — `start`, `pause`, `resume`, `cancel`, `retry` translate
  messages into `browser.downloads` calls and record patches. `retry` is a fresh
  download from the persisted `sourceUrl` (distinct from `resume`, which continues
  a paused file), which is why the record persists its source URL.

- **Progress reconciliation** — a `downloads.onChanged` listener maps browser
  download states onto our `DownloadStatus`, and a 1-second poll fills in byte
  progress for in-flight items. The poll is self-arming (`ensurePolling`) and
  self-cancelling when nothing is in progress, so it costs nothing at rest.

- **Filename capture** — the `onChanged` listener reads `delta.filename.current`
  to record the browser-resolved _Save As_ name, which is not known at enqueue time.

- **The bulk queue** — a persisted, sequential processor. Items are stored in
  `storage/queue`; `ensureProcessing()` runs one at a time with a configurable
  delay (default 3s), honouring a `canceling` status between items. Because the
  queue is persisted and each item is matched to an existing record by
  `sourceUrl`, a worker restart mid-run resumes rather than re-issuing duplicate
  downloads.

The `stableId` design point underpins all of this: our `DownloadRecord.id` is a
UUID we mint, _not_ the browser's download id. The browser id is absent at record
creation and changes on retry, so it cannot be the primary key — it is stored
alongside as `chromeId` once assigned.

## 7. UI layer

The UI is React 19 with Tailwind v4, split between the popup and the options page,
sharing an icon set (`components/icons.tsx`) and formatting utilities.

### Hooks as the storage boundary

The React layer never touches repositories directly. Four hooks form the seam:

- `useDownloads` — full list, live via the doorbell.
- `useDownloadsPage` — the paged, filtered history view; holds a growing window
  and re-queries the _same_ window on every change so visible rows (including live
  progress) stay fresh without loading the whole store.
- `useSettings` — settings plus an `update` patcher.
- `useQueue` — bulk-queue state for the progress banner and bulk button.

Each hook follows the identical shape: read once, subscribe, re-read on signal,
tear down on unmount. That uniformity is deliberate — once you understand one, you
understand all four.

### State sharing without Context

State flows from `App.tsx` to sibling components via props. React Context was
considered and **declined**: for one level of sharing it is over-engineering, and
props keep the data flow visible. This is the simplicity bias applied at the UI
layer.

### Interaction decisions

Two UI decisions are architectural rather than cosmetic:

- **Popup over in-page hover overlay.** An in-page hover button is weakest exactly
  where the extension is most needed — videos, carousels, and the highest-res
  sources that aren't the visible thumbnail. Keeping the UI in the extension's own
  surface (the popup grid, with an inline accordion detail row) puts the controls
  where the resolvable media actually is.

- **`saveAs` over custom folder logic.** File placement defers to the browser's
  native _Save As_ affordance rather than a bespoke download-folder mechanism —
  less code, and behaviour users already understand.

## 8. Type flow — the spine of the system

The whole design hangs off a small number of shared types that act as contracts
between layers:

- `MediaType` (`"image" | "video"`) — the single media primitive, defined in
  storage and imported by the content layer, so extraction and persistence agree
  by construction.
- `MediaDescriptor` — the extractor's output and the popup's input; the boundary
  that isolates all Instagram-specific volatility.
- `NewDownload` → `DownloadRecord` — the create-input and the persisted shape; the
  repository defaults the difference.
- `Msg` — the command contract between every UI context and the background.

Because these types are shared and dependencies point toward them, a change to a
volatile edge (Instagram's payload, the download engine) is contained: it stops at
the type boundary instead of propagating through the app.

## 9. What was deliberately left out

Recording the _non_-decisions is part of the design:

- **No React Context** for one-level state sharing — props suffice.
- **No formal service/hexagonal scaffolding** — the domain layer is too thin to
  earn ports and adapters; the repository boundary is enough.
- **No custom download-folder logic** — `saveAs` covers it.
- **Firefox support is deferred** — a `firefoxProfile` config would be premature
  while the extension is Chrome-only. The `MediaExtractor` interface and the
  browser-namespaced APIs keep the door open without paying for it now.
- **"Monorepo" is not claimed** — there are no separate workspaces; this is a
  single package with a layered, feature-organised structure.

## Appendix — directory map

```
src/
├── entrypoints/
│   ├── background.ts          # state authority: downloads API, queue, onChanged
│   ├── content.ts             # MAIN-world network capture → window.__IGDL__
│   ├── popup/                 # primary UI: grid, detail row, bulk button
│   └── options/               # dashboard: history, preferences, about
├── content/
│   ├── types.ts               # MediaDescriptor, MediaExtractor interface
│   ├── run-extractor.ts       # extractor registry + executeScript injection
│   └── instagram/             # pipeline: collect→choose→leaves→descriptors→dedupe
│                              #   + extract.ts (anti-corruption layer)
├── storage/
│   ├── downloads/             # IndexedDB repo + rev-signal doorbell
│   ├── settings/              # browser.storage.local
│   └── queue/                 # browser.storage.local (persisted bulk queue)
├── messaging/
│   └── contract.ts            # Msg discriminated union + sendMessage
├── hooks/                     # useDownloads, useDownloadsPage, useSettings, useQueue
├── components/                # shared icons
└── utils/                     # format, url, open/delete-download, queue-actions
```
