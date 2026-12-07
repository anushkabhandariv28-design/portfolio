# Anushka Bhandari — Make Your Next Bet

Knitwear Design portfolio. A plain static site: HTML, CSS and vanilla JavaScript.
No build step, no framework, no packages, no external requests.

## Run it

Open `index.html` in a browser. That is all — it works straight from the file system.

To serve it locally instead: `python3 -m http.server` (or any static server) in this folder.

## Deploy / move it

Copy the whole folder anywhere. Every path is relative, so it runs unchanged from a sub-folder,
GitHub Pages, Netlify, Vercel, Cloudflare Pages, S3 or ordinary shared hosting. There is nothing
to configure. Routing uses `#hash` addresses, so no server rewrite rules are needed.

## Structure

```
index.html        all markup: header, the seven scenes, footer, board-zoom overlay
css/fonts.css     @font-face rules for the bundled typefaces
css/style.css     all styling, in page order (header → scenes → deck → footer → responsive)
js/audio.js       synthesised sound effects (WebAudio, no audio files)
js/parallax.js    scroll parallax, driven by data-parallax attributes
js/deck.js        the stacked card-deck scroll component
js/coins.js       footer chips: a small disc-physics step (gravity, collisions, sleep, drag and throw)
js/app.js         scenes, roulette game, routing, header/footer wiring, board zoom
audio/            place-your-bets.mp3 (dealer), welcome.mp3 (spoken once, on the first press of Welcome)
fonts/            Angels (owner-supplied, check its web licence), Michroma, Alegreya Sans (fallback for Candara), Courier Prime, IM Fell English
img/boards/       portfolio boards: bNN.webp 3400×1202, sNN.webp 1700×601
img/ui/           cover art, chips, headings, photo
```

## Addresses

| Address        | Shows                                   |
| -------------- | --------------------------------------- |
| `#home`        | Landing                                 |
| `#about`       | Meet Jack                               |
| `#work`        | Roulette table                          |
| `#project-1…5` | A project, as a deck of boards          |
| `#contact`     | Cash-out ticket and contact details     |

Any link written as `<a href="#about">` is routed automatically; back/forward and bookmarks work.

## Common edits

- **Projects and their boards** — the `PROJ` array at the top of `js/app.js` (title, subtitle,
  list of board numbers). The header menu, footer list, table zones and decks are all built from it.
- **Email / Behance** — search for `anushka.bhandariv28@gmail.com` and `behance.net/anushkabhandarii`
  in `index.html`, and the `EMAIL` / `BEHANCE` constants in `js/app.js`.
- **Parallax** — add `data-parallax="0.1"` to any element inside a scrolling scene.
  Options are documented at the top of `js/parallax.js`.
- **Deck feel** — `HOLD`, `TILT`, `SCALE_STEP`, `SHADE_STEP` at the top of `js/deck.js`;
  card size and scroll distance per board are in its `layout()` function.
- **Colours and header height** — CSS variables in `:root` at the top of `css/style.css`.

## Interactions and where they live

| Interaction | Where | Tune it |
| --- | --- | --- |
| Lamp-lit start screen, "Take a seat" | `js/app.js` section 1, CSS `START` | lamp size: the `.lamp` gradient stops |
| Card reader (swipe judged on length, time, straightness) | `js/app.js` section 2a | thresholds are in `judge()` |
| "Place your bets" entrance, voice, stake counter | `js/app.js` `tableEnter()` / `setStake()` | chip values: `DENOM` |
| Dealer's hand | SVG in `index.html`, motion in `setHand()` / `dealerPlace()` | |
| Stacked deck | `js/deck.js` | `HOLD`, `TILT`, step length in `layout()` |
| Game-over slip (win / loss) | `js/app.js` section 6 | copy is in `overStage()` |
| Footer chips | `js/coins.js` | `G`, `REST`, cap passed from `app.js` |

**Sound.** Everything except the dealer's voice is synthesised in `js/audio.js`, so there are no other
audio files to supply. To change the voice, replace `audio/place-your-bets.mp3` (about one second,
mono). If the file is missing the browser's speech voice is used instead. Sound starts only after the
first click or tap, and the mute button's state is remembered.

## Notes

- Boards are never cropped or stretched: each card is sized from the image's own 3400:1202 ratio.
- Visitors who prefer reduced motion get the same pages without parallax, tilt or eased scrolling.
