<p align="center">
  <a href="https://fezcode.com">
    <img src="docs/readme/banner.jpg" alt="Fezcodex: The Scriptorium, a personal codex by fezcode" width="100%">
  </a>
</p>

<h1 align="center">Fezcodex</h1>

<p align="center">
  <strong>The Scriptorium.</strong> A personal codex of experimental software,<br>
  architectural thoughts, and the pursuit of code as an art form.
</p>

<p align="center">
  <a href="https://fezcode.com"><strong>fezcode.com</strong></a>
  &nbsp;·&nbsp;
  <a href="https://fezcode.com/blog">Blog</a>
  &nbsp;·&nbsp;
  <a href="https://fezcode.com/apps">Apps</a>
  &nbsp;·&nbsp;
  <a href="https://fezcode.com/stories">Stories</a>
  &nbsp;·&nbsp;
  <a href="https://fezcode.com/rss.xml">RSS</a>
</p>

---

Fezcodex is one person's website, built as a place to keep everything: essays, reading and watching logs, small tools and games, project write-ups, a fiction anthology and a growing glossary. It is a single-page React app, statically built and served from GitHub Pages, with no backend.

## What is inside

| Section | What it holds | Size today |
| --- | --- | --- |
| [Blog](https://fezcode.com/blog) | Essays, technical posts and multi-part series | 122 entries |
| [Discovery](https://fezcode.com/discovery) | Logs of games, films, series, music, books and more | 270 logs |
| [Apps](https://fezcode.com/apps) | Games, generators, converters, utilities and teaching tools that run in the browser | 112 apps |
| [Projects](https://fezcode.com/projects) | Write-ups of software built outside this site | 43 projects |
| [Stories](https://fezcode.com/stories) | *From Serfs and Frauds*, a fiction anthology with its own reader | 34 stories in 7 volumes |
| [Glossary](https://fezcode.com/vocab) | Short explanations of technical and philosophical terms | 103 terms |
| [Demystify](https://fezcode.com/demystify) | Music genres and films taken apart | 74 entries |
| [Wordup](https://fezcode.com/wordup) | Invented Turkish and English words | 8 words |
| [Awards](https://fezcode.com/awards) | The best things watched, played and heard each year | 2 years |

A few things that tie it together:

- **Ten complete themes.** Studio, Brufez, Fezluxe, Terracotta, Mist, Ledger, Orbit, Knit, Kilim and Bliss each restyle the whole site, not only its colours.
- **Command palette.** `Ctrl + K` searches every post, log, app, project and command.
- **Knowledge graph.** A 3D map of how posts, apps and projects connect through shared tags.
- **Achievements.** Trophies for exploring, kept in the browser.
- **Stories reader.** A Swiss-style reader and an e-ink theme, in English and Turkish.

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 19, React Router 7, Tailwind CSS 3, Framer Motion |
| Graphics | Three.js, react-force-graph-3d |
| Build | Vite 7 with Vike, one HTML shell per route |
| Content | Markdown, JSON and [PIML](https://github.com/fezcode/piml.js) files under `public/` |
| Tests | Vitest and Testing Library |
| Hosting | GitHub Pages, built and deployed by GitHub Actions |
| State | Browser local storage only; there is no server |

## Getting started

You need Node.js (the deploy uses Node 26).

```bash
git clone https://github.com/fezcode/fezcode.github.io.git
cd fezcode.github.io
npm install
npm start
```

The dev server opens at http://localhost:5190. If that port is busy, Vite picks the next free one and prints it.

Useful commands:

| Command | What it does |
| --- | --- |
| `npm start` | Regenerates the content indexes, then starts the dev server |
| `npm test` | Runs the Vitest suite |
| `npm run lint` | ESLint with autofix over `src/` and `scripts/` |
| `npm run format` | Prettier over `src/` |
| `npm run generate-tags` | Rebuilds the tag index after adding content |

## Project structure

```
public/        All content: posts, logs, projects, stories, images, sounds
src/pages/     One folder of views per theme, plus the shared pages
src/components Reusable UI, including the per-theme command palettes and side panels
src/context/   Global state: visual settings, achievements, toasts, command palette
src/hooks/     Data loading, search registry, persistent state
src/stories/   The framework-free stories reader mounted at /stories
src/app/       Larger self-contained apps
pages/         Vike route list and route discovery for the build
renderer/      The HTML shell every route starts from
scripts/       Generators (RSS, sitemap, tags, share cards, story stats) and the build
docs/          Notes on themes and features, and design inspirations
```

## Adding content

- **Blog post.** Write `public/posts/<slug>.txt` and add an entry at the top of `public/posts/posts.json` (slug, title, date, updated, description, tags, category, filename, authors).
- **Discovery log.** Add an `(item)` to `public/logs/<type>/<type>.piml`, with an optional `<slug>.txt` beside it.
- **App.** Add the page under `src/pages/apps/`, register its route, and list it in `public/apps/apps.json`.
- **Story.** Stories live in a separate repository, pulled in as a git subtree (see below).

Every post, log and project needs tags. Run `npm run generate-tags` afterwards, then `npm run lint`.

### Stories subtree

`public/stories` is a git subtree of [fezcode/fezcodex.stories](https://github.com/fezcode/fezcodex.stories). Subtree remotes are not tracked by git, so set the remote up once after cloning:

```bash
npm run init-stories   # once: add the remote
npm run pull-stories   # bring in new stories
npm run push-stories   # send local story changes back
```

## Build and deployment

Every push to `main` is built and published by `.github/workflows/deploy.yml`. If a build fails, the site keeps serving the last good deploy.

```bash
npm run prod        # lint, then push; GitHub builds and deploys
npm run prod:full   # the same, plus a second run that prerenders page content
```

| Build | What it does | When to use it |
| --- | --- | --- |
| `npm run build:lite` | Content indexes, Vite build, share cards and per-page metadata | The default; what a push to `main` runs |
| `npm run build` | The lite build plus a headless-browser crawl that prerenders each page | When crawlers that do not run JavaScript matter; takes about seven minutes longer |
| `npm run build:fast` | Vite build only | Quick local checks of the bundle |
| `npm run build:retry` | Full build, retrying pages the crawl missed | When the full build reports many skipped routes |

### Routing and link previews

The site uses clean URLs on a static host. To make that work, the build writes a real `index.html` for every route: the fixed ones in `pages/routes.js` and everything `pages/discoverRoutes.js` finds in the content (about 1,400 routes). `scripts/inject-meta.mjs` then gives each page its own title, description and share image, so a shared link shows the right preview without running any JavaScript. Share cards are drawn by `scripts/generate-codex-og.mjs` and `scripts/generate-wordup-og.mjs` and committed under `public/images/og/`; only missing cards are rendered.

### GitHub Pages settings

1. Settings, Pages, Source: **GitHub Actions**.
2. Custom domain: `fezcode.com`, with HTTPS enforced.

## Developer notes

- **Themes.** Core components are theme-aware. Switchers such as `CommandPalette.jsx` and `SidePanel.jsx` read the current theme and render that theme's variant. A new theme needs its own views, palette and side panel.
- **Commands.** A command touches three files: `src/data/commands.js` (how it is listed), `src/hooks/useCommandRegistry.js` (what it does) and `src/hooks/useSearchableData.js` (so the palette can find it).
- **Search.** Posts, projects and logs are indexed automatically from `public/`. Static pages and custom commands are added by hand in `src/hooks/useSearchableData.js`.
- **Persistent state.** Use `VisualSettingsContext` for interface state that should survive a reload, and the `usePersistentState` hook to keep a value in local storage.
- **Interface kit.** Prefer `CustomDropdown`, `CustomSlider` and `BrutalistDialog` over new one-off controls. Icons come from `@phosphor-icons/react`; use the names ending in `Icon`.

## Contributing

Commit messages follow Conventional Commits and are checked by a commit hook. See [CONTRIBUTING.md](CONTRIBUTING.md).

---

<p align="center">
  Made by <a href="https://fezcode.com">Ahmed Samil Bulbul</a>.
</p>
