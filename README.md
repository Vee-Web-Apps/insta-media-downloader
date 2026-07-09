# Instagram Media Downloader

Download images, videos and posts from Instagram, straight from the browser.

IMD is a Chrome extension built with [WXT](https://wxt.dev), React 19, TypeScript
and Tailwind CSS v4. Beyond being a working downloader, it is built to
**template quality** — a clean, layered foundation intended to be reused as the
starting point for future extensions.

For how the system is put together and _why_, see
[`ARCHITECTURE.md`](./docs/ARCHITECTURE.md). This README covers what it does and how to
run it.

## Features

- Grab images, videos, carousels and reels from Instagram at the highest available
  resolution.
- A popup panel with a thumbnail grid, per-item status, and an inline detail view.
- Bulk download with a persisted, sequential queue and a configurable delay
  between files.
- A full dashboard: download history with pagination, source / type / date
  filters, and per-row or bulk delete (record-only, or file + disk).
- Preferences for filename templates, image format, save behaviour, and bulk
  interval.
- Light / system / dark theming.
- Survives Instagram's single-page navigation via a network-capture hook, so
  extraction stays correct after you move between posts without a page reload.

## Tech stack

| Concern        | Choice                                              |
| -------------- | --------------------------------------------------- |
| Framework      | WXT (MV3, batteries-included)                       |
| UI             | React 19 + Tailwind CSS v4                          |
| Language       | TypeScript (strict)                                 |
| History store  | IndexedDB via `idb`                                 |
| Settings/queue | `browser.storage.local`                             |
| Extension APIs | `browser.downloads`, `browser.scripting`, `runtime` |

> Chrome (MV3) is the actively developed and tested target. A `dev:firefox` script
> and a Firefox profile exist in the scaffolding (WXT defaults), but Firefox is not
> yet actively supported. The extractor interface and browser-namespaced APIs keep
> that door open.

## Prerequisites

- **Node.js** 18+ (LTS recommended)
- A package manager — commands below use `npm`; substitute `pnpm` / `yarn` if
  that's what the repo is set up for.
- Google Chrome (or a Chromium build)

## Getting started

Install dependencies. If you use nvm, sync to the pinned Node version first:

```bash
nvm use      # optional — reads .nvmrc
npm install
```

Start the dev server. WXT launches Chrome with the extension already loaded and
hot-reloads on change — you do **not** need to load it unpacked manually in dev:

```bash
npm run dev
```

### Persistent dev profile

The repo commits a `web-ext.config.ts` that points WXT at **persistent browser
profiles** — `.wxt/chrome-data` (and `.wxt/firefox-data`), both git-ignored — with
`keepProfileChanges: true`. This means your test session — logged into Instagram,
with devtools state — survives across `npm run dev` restarts, instead of a fresh
throwaway profile each time. Nothing to configure; it's already wired.

## Building

Produce an unpacked production build:

```bash
npm run build
```

The output lands in `.output/chrome-mv3/`. To load it in a normal Chrome window:

1. Open `chrome://extensions`.
2. Enable **Developer mode** (top right).
3. **Load unpacked** → select `.output/chrome-mv3/`.

Create a distributable zip:

```bash
npm run zip
```

## Type checking

The project is strict TypeScript. Run a no-emit typecheck (wired into the build
pipeline):

```bash
npm run typecheck   # tsc --noEmit
```

## Project structure

A short map; the full breakdown and the reasoning behind each layer live in
[`ARCHITECTURE.md`](./docs/ARCHITECTURE.md).

```
src/
├── entrypoints/     # background worker, content script, popup, options page
├── content/         # media extraction pipeline + Instagram anti-corruption layer
├── storage/         # downloads (IndexedDB), settings & queue (storage.local)
├── messaging/       # typed command contract between contexts
├── hooks/           # React bindings over the storage layer
├── components/      # shared icons
└── utils/           # formatting, url, open/delete download, queue actions
```

The one-line mental model: the **background worker owns download state**, the
**content script captures Instagram's network traffic**, and **UI contexts read
state through hooks and issue commands through typed messages**.

## Development conventions

- **Commits** follow Conventional Commits (`feat`, `fix`, `refactor`, `chore`),
  with tight, imperative titles.
- **Pull requests** use the shared template — a crisp description without
  over-explaining.
- **Signed commits.** GPG signing with vigilant mode is expected; unsigned commits
  will show as unverified.

## License

This software is released under the [GNU GENERAL PUBLIC LICENSE v3.0](LICENSE) license.

## Contributing

All feedback / bug reports / pull requests are welcome.
