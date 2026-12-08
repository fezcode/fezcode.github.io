# From Serfs and Frauds: design inspirations

Forty-two interactive concept mockups made in December 2026 while redesigning the `/stories` section,
plus one conventional Kindle-style reader (`reader.html`). They are kept here as a reference; nothing in
this folder is built or deployed with the site.

## Viewing them

Serve this folder with any static server and open `index.html`, for example:

```
npx serve docs/inspirations/serfs-and-frauds
```

`index.html` is a gallery that steps through the concepts and lets you mark each Keep or Kill.
Each concept is a standalone page in `c/` that loads `data.js` (a snapshot of the stories data) and the
images in `img/`. Some load three.js, GSAP or Google Fonts from a CDN, so they need a connection.

Only the first story of Volume I has its full text in `data.js`; the others carry a short excerpt.
Several concepts include small invented filler (captions, landmark names) that is not part of the canon.

## The concepts

Favourites 07, 08 and 40 are the basis of the redesign: 08 as the opening display, 07 as the welcome and
content selector, 40 as the reader.

| # | Name | Kind | Idea | Verdict |
|---|---|---|---|---|
| 01 | Orbit | Opening | 3D sculpture park you spin around | Kept |
| 02 | Swarm | Opening | Particles that form the titles | Kept |
| 03 | Fly-through | Opening | Fly forward past floating cards |  |
| 04 | Liquid | Opening | Flowing colour, huge type, swipe | Kept |
| 05 | Grand Prix | Opening | Loud racing-site style |  |
| 06 | The Thornus Gazette | Opening | A living newspaper front page |  |
| 07 | Poster Wall | Opening | Seven posters that react to touch | **Favourite** |
| 08 | First Lines | Opening | A trailer made of opening sentences | **Favourite** |
| 09 | Evidence Board | Opening | Cork board, cards and red string |  |
| 10 | The Deck | Opening | Tarot-style story cards |  |
| 11 | Thornus Quest | Opening | Walk a tiny pixel-art town |  |
| 12 | Jukebox | Opening | Volumes as vinyl records |  |
| 13 | Departures | Opening | Split-flap station board |  |
| 14 | Isometric Thornus | Opening | A pastel toy city | Kept |
| 15 | Celestial Atlas | Opening | Engraved star chart |  |
| 16 | Thornus Metro | Opening | Underground map of the stories | Kept |
| 17 | Channel Surf | Opening | A retro TV with seven channels |  |
| 18 | Pulp Comic | Opening | Pop-art comic pages |  |
| 19 | The Exhibition | Opening | Walk a white museum gallery |  |
| 20 | Found Phone | Opening | Someone's phone from Thornus | Kept |
| 21 | Scrapbook Zine | Opening | Collage with draggable stickers | Kept |
| 22 | Player Select | Opening | Arcade choose-your-volume screen |  |
| 23 | The Almanac Dial | Opening | A brass dial you turn through the years |  |
| 24 | Paper Theatre | Opening | Paper-cut stage with scenes |  |
| 25 | Ink | Abstract opening | ink in water you stir | Kept |
| 26 | Fingerprints | Abstract opening | a drawing grown from each story |  |
| 27 | Type Tunnel | Abstract opening | fly through rings of type | Kept |
| 28 | Word Galaxy | Abstract opening | the stories' words as nebulae |  |
| 29 | Shapes | Abstract opening | Bauhaus shapes that morph | Kept |
| 30 | The Loom | Abstract opening | 34 threads you pluck | Kept |
| 31 | Contours | Abstract opening | a terrain of flowing lines | Kept |
| 32 | Kaleidoscope | Abstract opening | mirrored painted plates |  |
| 33 | Living Page | Reader | backdrop reacts to the story | Kept |
| 34 | Annotated | Reader | tap any name for its dossier | Kept |
| 35 | Focus | Reader | spotlight, speed-read, pages | Kept |
| 36 | Cinematic | Reader | art-directed scrolling |  |
| 37 | Taps | Reader | tap-through story cards |  |
| 38 | Folio 3D | Reader | a 3D book you lean into | Kept |
| 39 | Halftone | Reader | black and white halftone print | Kept |
| 40 | Swiss | Reader | black, white, red grid type | **Favourite** |
| 41 | Highlighter | Reader | mark lines, make quote posters | Kept |
| 42 | Riso | Reader | two-ink risograph zine | Kept |
