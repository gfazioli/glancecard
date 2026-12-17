# glancecard

GitHub Action and CLI that render SVG cards of a GitHub profile and of
repositories, for READMEs. Node ≥ 20, ES modules, **no dependencies** — not
even `@actions/core`: the runner protocol is `INPUT_*` variables,
`$GITHUB_OUTPUT` and `::error::` lines (`src/action.js`).

## Layout

- `src/repo/` and `src/profile/` — each card is `fetch.js` (API → plain
  JSON), `model.js` (pure: data + now + time zone → what is drawn),
  `render.js` (model + theme → SVG).
- `src/svg.js` — drawing primitives bound to a palette; `src/theme.js` — the
  dark and light palettes and the shared stylesheet; `src/text.js` — glyph
  widths, `fit`, `wrap`; `src/time.js` — days and hours in a time zone.
- `src/stars.js` — GitHub's star history for both cards, and the store that
  keeps it in `<out-dir>/.stars.json` between runs, so a daily run reads the
  newest page of each repository only.
- `src/run.js` — what the CLI (`src/cli.js`) and the Action share.
- `src/index.js` — the library entry (`import … from "glancecard"`), with its
  types in `types/index.d.ts`; `glancecard/setup` is `site/editor.js`, typed
  in `types/setup.d.ts`. A name exported and not declared, or declared and
  not exported, fails `test/library.test.js`. Since 0.9.0 the Raycast
  extension (`~/Lavoro/Undolog/Raycast/glancecard`) imports both: changing
  what they export, or the README blocks `site/editor.js` rewrites, is a
  change for it too.
- `src/files.js` — `replaceFile`, how every file is written: a temporary
  file renamed over the target.
- `test/fixtures/` — recorded API data; `test/golden/` — the cards they must
  render to, byte for byte.

## Rules that were learned the hard way

- **A colour on `<text>` goes in `style=`, not `fill=`.** The stylesheet's
  `text { fill: … }` outranks a presentation attribute, so `fill=` silently
  paints every title grey. A test guards it.
- **Glyph widths are measured at the size they are used.** The system font
  widens its letters below ~20 px. `GLYPHS.text` is measured at 12.5 px,
  `GLYPHS.display` at 34 px. Re-measure in Chrome with SVG text if the font
  stack changes.
- **Assert on the element, not on the document.** The `<desc>` repeats the
  headline numbers, so a regex over the whole SVG can pass on the summary
  while the panel is wrong. Anchor on the class (`class="caption" …>`), and
  validate an assertion by breaking what it protects.
- **A temporary file is named for its write, not for the process.** A host
  may run several renders in one Node process (Raycast does), where a
  `.tmp-<pid>` collides. Write through `replaceFile`.
- **Dates are local days.** GitHub returns UTC and drops the author's offset;
  every day and hour goes through `clock(timeZone)`.
- **The star history counts its days in Pacific time.**
  `/repos/{owner}/{repo}/stargazers/history` names each week by its Sunday at
  00:00 UTC, but `days[i]` is that Sunday plus `i` in America/Los_Angeles.
  It cannot be moved to the card's zone, so a star may sit a day off.
  It answers 30 weeks a page whatever `per_page` asks, empty weeks included,
  and counts only the stars still given, and not always all of them, for
  good. The store (`src/stars.js`) trusts a kept history while it misses by
  what it missed by before; held to the exact count, it would read such a
  repository in full every day. The stargazer list behind the old
  star-history charts is for admins and collaborators only since July 2026,
  so it is no substitute: the workflow token cannot read it for another
  repository.

## The looks

`src/theme.js` holds the nine, ported from FinderGit's `ProfileCardTheme.swift`
(palettes) and `ProfileCardDecor.swift` (`src/decor.js`): keep them in step
with the app. A look's decorations sit behind the content or in its margins
and top and bottom bands, never over a figure; `test/theme.test.js` holds the
content below the top band. The seasonal looks resolve to Midnight out of
season (`resolveLook`), in the card's time zone.

The terminal looks, Phosphor (a CRT tube, drawn by `frame` in `src/svg.js`)
and Printout (fanfold paper), began here and go to FinderGit after. Every
letter is monospaced, and measured so: the renderers measure through the
kit (`k.fit`, `k.textWidth`, `k.wrap`), never `text.js` directly. The
tube's scanlines lie over the figures on purpose (the author's choice), the
one exception to the rule above. A tube is its own light side (`lightOf`);
Printout is a family of light looks. A one-colour look draws GitHub's
colours (the languages) in its ink's steps (`theme.hue`), and a photograph
in its ink (`#photo`).

The Workbench is a 16-bit desktop in Workbench 1.3's four colours, the
palette and window chrome of Floppeek's own site and preview
(`MacOS/Floppeek/docs/site.css`): every panel a window (`panel` draws it,
`panelTitle` its title bar, which is why it is given the panel's width).
The chrome is drawn in the classes the screen's stylesheet names (`px`,
`hi`, `lo`, `bar`) and its gadgets are placed by `<use>`, which keeps the
card lighter than Midnight's. Its name is generic like `bridge`'s; the
README says what it evokes without the brand. GitHub's colours vanish on
its blue, so it names its own six languages' colours (`hues`), and its text
tiers (`tiers`) sit at 72% white and up, where white reads at 4.5:1 on the
blue. It is its own light side, like a tube, and nothing on it moves. It
began here; FinderGit does not have it.

The light sides (`<look>-light`) are glancecard's own, not FinderGit's: the
dark nine stay in step with the app, the seven light sides do not exist
there. `lightSide` derives them by rule (the comment under *The light sides* in
`src/theme.js` and `deepen`'s say how), and `LIGHT_SIDES` holds what is chosen by hand: the paper, and for
Halloween its header and GitHub's light Halloween calendar. Decorations a
dark look draws in white get an ink in `decor.js`; the dark looks' defaults
keep their golden files byte for byte. A test holds every light side to its
contrasts and to nothing white on the paper. Out of season a light side is
Daylight.

## The website

`site/` is hand-authored HTML, CSS, one deferred script (`site.js`) and one
module (`editor.js`), published by `.github/workflows/pages.yml` after
`scripts/site.js build` renders the cards it shows. The editor's card is
drawn in the page by `preview.js`, which the build writes: the renderer's
modules from `src/`, each in its own scope, in `PREVIEW_MODULES` order, and
the author's data (the year as its model), loaded when the editor comes near
the screen. A test holds it to `src/` byte for byte. It can bundle only what the modules do
today, `import { … } from "./x.js";` on one line and `export function` or
`export const`: anything else stops the build. The page keeps no other card
of its own, but the build still writes every look's, because the README's
Looks table and old release notes show them from there. Five blocks in
`site/index.html` are copies that a test holds to their source: the springs
(`scripts/springs.js`, the sibling sites' sampler), the one-paste prompt, the
by-hand workflow and the README embed (the README's), and the publisher line
(octoscope's). None of them carries the version: since 1.0.0 the README and
the site say `@v1`, and a release bumps only `package.json` and `CHANGELOG.md`.
The setup editor
(`site/editor.js`) rewrites the prompt, the workflow and the embed at runtime
from exclusive choices (the looks; the refresh, whose hour is a UTC hour
offered under its local time, so an untouched editor keeps the README's
`30 5 * * *`; the repository card's sections, checkboxes written only when
some are left out, never none, since the action reads an empty list as all;
and the year in review, off unless chosen, with the profile card or on its
own (`year: "alone"`); a boolean `year` writes what 1.1.1 wrote, held by
`test/fixtures/editor-1.1.1.json`) by exact-string swaps that must find
their anchor once: change the README's wording there and
`test/editor.test.js` says which anchor moved. A choice the card on show
would not draw turns the preview to the card that draws it (the cases are
in `editor.js`): a click that changes nothing on screen reads as a bug. For
the same reason, a choice that changes the card, or the cards on offer,
brings the Card tab back over the Workflow or README embed tab beside it
(the refresh, which changes only the code, does not).
Reveals move only `translate`, `scale` and `opacity`, every hiding rule
requires `data-armed`, and the page loads nothing from another host. Buttons
are flat pills with no border: a gradient under a transparent border repeats
beneath it and draws its far colour as a seam along the edges, and an outline
is an inset ring. Each `.btn` variant sets `--btn-bg`, `--btn-hover`,
`--btn-active` and `--btn-ink`, at 4.5:1 or more in every state. A
significant change is measured before and after with the site-audit
instrument (Lighthouse, the crawler check, the cost at rest and of a scroll).

## Changing how a card looks

1. Change the drawing.
2. `npm run golden`, then `npm run preview` and look at the PNGs.
3. Commit the golden files with the change. CI uploads previews rendered on
   Linux and Windows fonts; look at them too.

## Releases

Every release gets its pinned tag (`v1.0.0`, `v1.1.0`, …) and, since 1.0.0,
moves the major tag `v1` to the same commit; a run behind the latest
release prints a `::notice` (`updateNotice` in `src/action.js`). The promise
to users is the README's *Staying up to date*: a release that would break a
`v1` workflow is `v2`, with its own tag, and `v1` stays on the last 1.x.
Publishing the GitHub Release moves the tag: `.github/workflows/major-tag.yml`
points `v<major>` at the newest stable release of that major, read from the
release list (never for 0.x or a prerelease).
Check its run and `git ls-remote origin v1`. If it fails (GitHub can refuse a
workflow token a ref whose move changes `.github/workflows/`), move it by
hand: `git tag -f v1 v1.x.y^{} && git push -f origin v1`. To roll back a
broken release, first mark it a prerelease (`gh release edit v1.x.y
--prerelease`), so no later run picks it again, then move `v1` by hand to the
previous release's commit, and fix forward. `package.json` `version` and
`CHANGELOG.md` change in the release PR. Each release is also published
to npm from the tagged commit (`npm publish`, by hand, from a clean
checkout of the tag: `npm pack --dry-run` lists what goes), so
`npx glancecard` and the library follow the Action.

CI's action job and the Pages build both read the author's profile, whose
star histories take ~430 requests from a cold `.stars.json`, and the
workflow token allows 1,000 an hour for the whole repository. Both cache the
file (`actions/cache`), but a pull request's cache never reaches `main`, and
an unused one is evicted after 7 days: a merge an hour after the PR's first
cold run leaves the push's CI and Pages builds (~860 together) the hour to
themselves.

## Conventions

English everywhere in the repository. Conventional commits. No AI
attribution trailers in commits or PRs.
