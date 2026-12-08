# From Serfs and Frauds: the stories module

A framework-free story section: poster wall, volume contents, paginated
reader, index browsers, dossiers, timeline and authors, in two themes
(`swiss` and `eink`). No React, no dependencies, no globals.

| File             | What it is                                                                    |
| ---------------- | ----------------------------------------------------------------------------- |
| `storiesApp.js`  | `mountStories(container, options)`: the whole app                             |
| `stories.css`    | every style, scoped under the root class `.snf2`                              |
| `storiesData.js` | `normaliseStories(...)` and helpers: PIML objects to the `options.data` shape |

## What the host must provide

1. **A container** that is positioned and sized, ideally
   `position: fixed; inset: 0` with a `z-index` above the site chrome. The
   module appends one root (`<div class="snf2">`, `position:absolute; inset:0`)
   and removes it in `destroy()`. Type is sized in `vw`/`vh`, so the container
   should fill the viewport.
2. **The stylesheet** `stories.css` (import it once).
3. **Fonts.** Neither file loads fonts. Load this stylesheet in the page:

   ```
   https://fonts.googleapis.com/css2?family=Anybody:wdth,wght@50..150,100..900&family=Inter+Tight:ital,wght@0,400;0,500;0,700;0,900;1,400;1,700&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,700;1,7..72,400;1,7..72,700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,700;1,8..60,400&display=swap
   ```

   Anybody = poster wall, Inter Tight = Swiss chrome and body, Source Serif 4 =
   optional Swiss serif body, Literata = the e-ink book face. Everything has
   fallbacks, but the wall needs Anybody's width axis to look right.

4. **Data** in the shape below, and a **`loadText`** function.
5. **Routing glue** if locations should live in the URL (see Routes).

## API

```js
import { mountStories } from './storiesApp';
import { normaliseStories } from './storiesData';
import './stories.css';

const app = mountStories(container, {
  data, // required, see "Data shape"
  loadText: (bookId, episodeId, language) => fetch(url).then((r) => r.text()),
  route: { name: 'wall' }, // initial location
  onRoute: (route, { replace, back, title }) => {}, // the user navigated
  assetBase: '/stories/meta-items/', // prefix for painted plates
  language: 'en', // 'en' | 'tr'; omit to use the remembered choice
  onLanguage: (language) => {}, // language switch is shown only if given
  theme: 'swiss', // 'swiss' | 'eink'; omit to use the remembered choice
  onTheme: (theme) => {},
  onExit: () => {}, // shows an Exit control; omit to hide it
  exitLabel: 'fezcode.com', // optional text for that control
});

app.setRoute(route); // browser back/forward, external links
app.setData(data); // new data, same location and reading position
app.setTheme('eink'); // live
app.setLanguage('tr'); // live: chrome text. Pair with setData
app.destroy(); // removes DOM, listeners, timers, frames, observers
```

- `loadText` is called lazily, cached per language, and may reject: the reader
  then shows an error page with a retry. While it is pending the reader shows a
  loading page that fills in by itself.
- `onRoute` is called only for navigation the user performs, never as an echo
  of `setRoute`. `replace: true` means "same history entry" (story changed by
  turning past the last page, next/previous dossier, a filter chip);
  `back: true` means the in-app Back or Home was used. `title` is a plain page
  title for the location.
- `onLanguage(lang)`: the module has already switched its chrome; answer with
  `app.setData(normaliseStories(sourcesInThatLanguage))`. `loadText` receives
  the language as its third argument.
- If `theme` / `language` are passed they win over the remembered choice, so
  pass them only when the host owns that setting.
- Everything is wrapped so one failing handler cannot blank the app; a screen
  that throws sends the reader back home, and a failed boot renders a plain
  list of the stories.
- `mount -> destroy -> mount` is safe (React StrictMode). `app.__test.counts()`
  reports the registry sizes; they are all zero after `destroy()`.

## Routes

| Route                                                                                | Screen                                 |
| ------------------------------------------------------------------------------------ | -------------------------------------- |
| `{ name: 'wall' }`                                                                   | home: poster wall, or Library in e-ink |
| `{ name: 'volume', bookId }`                                                         | volume contents                        |
| `{ name: 'story', bookId, episodeId }`                                               | reader                                 |
| `{ name: 'characters' \| 'places' \| 'items', filter?: { bookId?, category?, q? } }` | index browser                          |
| `{ name: 'timeline', filter?: { bookId? } }`                                         | timeline (scrolled to that volume)     |
| `{ name: 'authors' }`                                                                | authors                                |
| `{ name: 'entry', kind: 'character' \| 'place' \| 'item', id }`                      | dossier (`id` = the entry's slug)      |

The module keeps its own back stack. A deep link to a story boots straight
into the reader with `home > volume > story` beneath it and never plays the
intro. The intro plays only on a first visit that lands on the wall in the
Swiss theme. An unknown route falls back to the wall and is reported through
`onRoute(..., { replace: true })`.

## Data shape (`options.data`)

```js
{
  books: [{
    id,            // bookId
    title,         // "Volume I: The Streets of Thornus"
    name,          // "The Streets of Thornus"
    bg, fg,        // poster colours (optional, built-in palette by index)
    episodes: [{ id, title, author, date /* YYYY-MM-DD */,
                 words?,      // word count (optional)
                 firstLine?   // opening sentence, plain text (for the intro)
    }],
  }],
  characters: [{ id, name, role, bookId, description, status }],
  places:     [{ id, name, type, category, bookId, description, status }],
  items:      [{ id, name, type, bookId, description, owner, plate? }],
  timeline:   [{ title, span, description,
                 events: [{ year, title, description, bookId }] }],
  authors:    [{ name, alias }],
}
```

`plate` is an image filename resolved as `assetBase + plate`. `bookId` may be
`null`. Entry `id`s are slugs of the name.

### Building it from the PIML files

```js
const data = normaliseStories(
  { books, characters, places, items, timeline, authors }, // parsed PIML objects or bare arrays
  { stats }, // optional, see below
);
```

Characters, places and items point at a volume by its English title;
`normaliseStories` resolves that through the Roman numeral, so it also works
with `books_tr.piml`. Plates come from each item's `image` (basename), with a
filename-word match as a fallback for the six files in `PLATE_FILES`.

### Word counts and first lines

The PIML index has neither. They are derived from episode text:

- `storyStats(markdown)` returns `{ words, firstLine }`.
- `collectStats(books, loadText, { firstOnly })` loads the texts and returns
  `{ "bookId.episodeId": { words, firstLine } }` to pass as `stats`.
  `firstOnly: true` loads only the first story of each volume (7 small
  requests), which is all the intro needs; without it, all 34.

Decision when they are missing: the app **copes**. Word and minute figures are
hidden, story bars are drawn at one length and show reading progress only, the
home statistics show characters and places instead of words and minutes, and
the intro skips volumes without a `firstLine` (with none it does not play).
Each count is learned when a story's text loads and remembered in
`localStorage`, so figures fill in as the visitor reads. Recommended: call
`collectStats` once (or generate the stats at build time) so the first visit is
complete.

## Themes

`theme: 'swiss'` is the approved design: black, white, one red, reactive
poster wall, intro trailer, hard slides.

`theme: 'eink'` is a Kindle/Kobo-style device. The root gets class `ek` and
`data-theme="eink"`; section 13 of the stylesheet reskins every screen.

- Black, white, and greys made from ordered-dither tiles; no colour anywhere.
  Painted plates are redrawn on a canvas: greyscale, contrast-stretched,
  Floyd-Steinberg dithered to four greys (CSS greyscale filter as fallback).
- No animation. Screen changes, story changes, entering the theme and every
  6th page turn fire a full refresh: invert, black, invert, clear. Ordinary
  page turns are partial refreshes that leave a faint ghost of the previous
  page (and a fainter one of the page before); the next full refresh clears
  them. `prefers-reduced-motion` drops the flash and keeps the ghosting.
- Home is a Library: continue-reading card, seven dithered covers with a
  progress square per story, the five world indexes, device settings.
- The reader is full-screen: running head, justified Literata, status line
  with Loc, percent and minutes left. Tap the top fifth for the menu (bar,
  page scrubber, `Aa` settings: size, font, spacing, mode, theme, story),
  the left third to go back, anywhere else to go forward. `Esc` toggles the
  menu on a keyboard. The tap zones are explained once.

The theme switch ("Swiss" / "E-ink") is on both home screens and in the
reader's `Aa` settings in both themes. It switches live and keeps the location
and the reading position.

## Storage

`localStorage`, guarded with try/catch, keys: `snf2.prefs` (size, body, mode,
e-ink font and spacing), `snf2.pos` (reading positions), `snf2.seen` (intro),
`snf2.theme`, `snf2.lang`, `snf2.words` (learned word counts), `snf2.hints`.

## Standalone preview

A classic-script build of exactly these files is generated by a small script
kept outside the repo, next to the preview page (`build.mjs` in the preview
folder): it strips `export`, wraps each module in a function and exposes
`window.SNFStories`. Run `node <preview folder>/build.mjs` to regenerate.
