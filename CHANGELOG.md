# Changelog

## 1.2.0 — 2026-12-16

**The year in review on its own, and a setup editor that fits one window.**

- The year in review is now three choices in the site's setup editor: off, with the profile card, or on its own. On its own, the workflow is the same, `year: true`; the one-paste prompt asks to add only the year card to your profile README, in the same looks, and checks that `year-*.svg` was drawn; the *Show a card* embed is unchanged, the repository card and then the year card. The README's *The year in review* now also shows the embed for the year card alone.
- The same choice is in the library: `plan({ year: "alone" })` in `glancecard/setup`, and the plan gains `yearAlone: true`. `true` and `false` write byte for byte what 1.1.1 wrote, so code written for 1.1.1 keeps working as it did.
- A compact setup editor. On a desktop window the choices now fit one window: at 1440x900 the editor is 809 px tall instead of 1,425, and the card, the workflow and the README embed sit beside them as tabs (Card, Workflow, README embed), in a column that stays in view. A choice that changes the card brings the Card tab back. The looks are swatch rows, with the chosen or hovered look's name shown, the year in review reads *off*, *with profile* or *alone*, and the notes are folded into *About these choices*.
- At 900 px of window width and narrower, the editor is one column and the card stays at the top of the window while you choose, so a click always shows its effect.
- Every card is drawn exactly as in 1.1.1, and every `@v1` workflow keeps running as it does: nothing to change in a workflow.

## 1.1.1 — 2026-12-15

**Your year in review, one choice away in the editor.**

- One more choice in the site's setup editor, the year in review, off by default: an untouched editor writes the same workflow, prompt and embed as 1.1.0. Turned on, the workflow gains `year: true`; the one-paste prompt asks to add the year card after the profile card in your profile README, in the same looks, and checks that both cards were drawn; the *Show a card* embed shows the year card after the repository card. The preview turns to the year card, and since the year card draws no stars chart, picking one turns the preview to the profile card.
- The same choice is in the library: `Choice` and `Plan` in `glancecard/setup` take `year`, and `previewFile` and `previewAlt` know the year card. Code written for 1.1.0 keeps working as it did.
- Every card is drawn exactly as in 1.1.0.

## 1.1.0 — 2026-12-15

**Your year on GitHub, at a glance.**

- A new card: your year in review. One more line in the workflow, `year: true` beside `profile:`, and a README gets it, in all 18 looks and on both sides. Every `@v1` workflow picks the release up on its next run, and nothing changes until you add the line.
- Ten tiles: contributions, commits (and in how many repositories), pull requests, issues, reviews, releases, new repositories, stars earned, active days and the longest streak with its dates. The whole year as a chart or as GitHub's calendar, the busiest day as its caption; month by month, the busiest month marked; the top repositories by commits and their languages, weighed by those commits.
- From 1 December it shows the year still running, *so far*; from 1 January to 30 November, the year just ended. Private repositories are counted and never named.
- It plays for a few seconds as it loads, drawn in the SVG itself, so it plays in a GitHub README: a light across the year, a dash along the chart or a wave along the calendar, the months lifting one after the other, and while the year runs a ring widening from today. Nothing moves on paper (Printout), on the Workbench look, or for readers who ask for reduced motion.
- `year-dark.svg` and `year-light.svg` keep one URL for a README; once a year is over, the same card is also kept as `year-2026-dark.svg` and `year-2026-light.svg`.
- From a terminal: `npx glancecard year <login>`, `npx glancecard profile <login> --with-year`, and `--json` for the year's numbers. As a library: `fetchYear`, `reviewYear`, `yearModel`, `yearOf` and `renderYear`, typed.
- The website has a section for it, with the author's own card.
- Every card other than the new one is drawn exactly as in 1.0.0.

## 1.0.0 — 2026-12-06

**Your cards, always on the latest glancecard.**

- `uses: gfazioli/glancecard@v1` now runs the latest release, always: the `v1` tag moves to every 1.x release the day it ships, so the next daily run draws with it, with nothing to merge. The README, the site's editor and the one-paste prompt write `@v1`.
- Within `v1` the inputs, the outputs and the file names your READMEs point at keep working. A release that would break a `v1` workflow comes as `v2`, a line you change yourself.
- A run behind the latest release says so in its summary, with the version it used and how to move. The check is one request per run, and a failed check never fails the run.
- Pinning still works as before: `@v1.0.0`, or a commit SHA with the version as a comment, moved by Dependabot.
- Every card is drawn exactly as in 0.10.0.

## 0.10.0 — 2026-12-06

**Every card says where it comes from.**

- Every card, profile and repository, in every look and on both sides, now ends with a short credit: *Created with glancecard by Undolog · gfazioli.github.io/glancecard*. A reader who likes a card in a README has a way back to the tool.
- It sits right-aligned in a row of its own under the last panel, above the bottom band, so the pumpkins, the tree, the copper bars and the tube's prompt keep their room, and it reads at 4.5:1 or more on every look.
- Opened on its own, the SVG links the line to the site; in a README, where GitHub shows the card as an image, the address is there to read.
- Each card is 26 px taller. Everything else is drawn exactly as it was.

## 0.9.1 — 2026-12-01

**Release notes that cannot stall a card.**

- A release note full of `<` and no `>` no longer slows the repository card's excerpt: tags are removed in linear time, where 100,000 of them took 15 seconds. The licence family is read the same way. Both were CodeQL `js/polynomial-redos` findings.
- A lone `<` before a tag no longer takes the text between them away with the tag: `Supports Node < 20 and <code>x</code>` read `Supports Node x` in the excerpt, and now reads `Supports Node < 20 and x`.
- Every other card is drawn exactly as it was.

## 0.9.0 — 2026-11-27

**glancecard on npm, as a CLI and as a library.**

- `npx glancecard repo owner/name` and `npx glancecard profile login` preview the cards from a terminal, no `github:` prefix needed.
- `npm install glancecard` gives a program the Action's own steps, one at a time: read a card's data from GitHub, turn it into what the card draws, draw it in any look. `glancecard/setup` is the website's setup editor without its page: the workflow, the README embed and the one-paste prompt for a choice. Types included.
- A host that runs several renders in one process no longer sees a write fail: the cards and the star histories are written through a temporary file named for each write, one write to a file at a time, where the process id alone gave two writes one file and the second failed with ENOENT (on Windows, two renames onto one file at once failed too).
- Every card is drawn exactly as it was.

## 0.8.0 — 2026-11-26

**A look for the 16-bit desktop's people.**

- **Workbench** draws the card as a Workbench screen of the late 1980s, in its four colours, blue, white, black and orange: `theme: workbench`. A white screen bar along the top; every panel a window with an orange title bar, its close and depth gadgets and a pinstriped drag bar, a black frame and a hard shadow; the figures and pills bevelled, a missing essential pressed in; copper bars along the bottom.
- Every letter monospaced, and measured so. GitHub's language colours would vanish on the blue, so the languages wear the screen's own six; the photograph comes out in the four colours, and every label reads at 4.5:1 or more on the blue.
- A screen reads the same on a light page, so it is its own light side: one file and a plain `<img>`, no `<picture>` needed. Nothing on it moves.
- The website's editor offers it on both sides, and a card that follows the reader's theme writes one file.
- Every other look is drawn exactly as it was.

## 0.7.0 — 2026-11-22

**Eight looks for the terminal's own people.**

- **Phosphor** draws the card on a 1970s–80s monitor: one phosphor's glow on black glass, `phosphor-green` (P1), `phosphor-amber` (P3) and `phosphor-white` (P4), or `phosphor-color`, an 80s colour tube's sixteen colours with its three guns a hair out of line. A bezel, scanlines, a refresh band rolling down the glass, a vignette and its glare; a prompt above the card and a cursor blinking under it, both moving once, for under five seconds, and not at all for a reader who asks for less motion.
- A monitor reads the same on a light page, so a tube is its own light side: `theme: phosphor-green` is one file and a plain `<img>`, no `<picture>` needed.
- **Printout** prints the card off a line printer, on fanfold paper with its tractor holes cut through to the page and the ink struck in dots: `printout-green` (green-bar), `printout-yellow`, `printout-white`, and `printout-color` from a colour ribbon. A family of light looks of its own, every ink and label at 4.5:1 or more on its paper and its bars.
- Every letter monospaced, and measured so: a long name is set smaller or clipped before it reaches the date. On a one-colour look GitHub's language colours become the ink's shades, a language's the same in every panel of its card, and the photograph is drawn in the ink.
- The website's editor offers both families, and a tube that follows the reader's theme writes one file.
- Every other look is drawn exactly as it was.

## 0.6.1 — 2026-11-03

**Every tile holds what it says.**

- A repository's License tile shows the licence's family as its figure, `BSD`, `Apache`, `GPL`, `MIT`, and the full SPDX id on the line under it. `BSD-2-Clause` used to run past the tile's edge, and the card's, in every look.
- A figure or a label too wide for its tile is set a little smaller before it is ever clipped, and the serif and rounded looks are measured as wide as they draw. Bridge's and Hyperspace's capitals now read `CONTRIBUTORS`, `PULL REQUESTS` and `YEARS ON GITHUB` in full.
- Every tile that fitted before is drawn exactly as it was.

## 0.6.0 — 2026-10-19

**Every look, both sides.**

- Every dark look but Midnight, whose light side is Daylight, has a light side of its own for readers on GitHub's light theme: `aurora-light`, `upside-down-light`, `hyperspace-light`, `bridge-light`, `nebula-light`, `halloween-light` and `christmas-light`. Pair a look with its own in a `<picture>`: `theme: nebula, nebula-light`.
- Each is drawn from its dark look by a rule, the same glows, lettering and decorations on paper, every accent darkened to read at 4.5:1 and the calendar turned around, the darkest the most; the paper, and the ink of decorations that are white in the dark, are chosen by hand. `halloween-light` wears GitHub's own light Halloween calendar.
- Out of season, `halloween-light` and `christmas-light` are Daylight.
- The dark looks do not change.
- The website's editor pairs a dark look with its light side, or with Daylight, lists the light looks for a card that always wears one, and picks the repository card's sections.

## 0.5.0 — 2026-10-18

**Three ways to draw the stars, and a card you can try before you copy.**

- `stars-chart` (CLI: `--stars-chart`) picks how both cards draw the stars: `steps`, the default and what 0.4.0 drew, the running total exactly; `smooth`, a soft line through it that still never turns back down; or `bars`, the new stars of each month (each week, under half a year), on their own axis.
- The website's Looks section and its setup editor are one, Make it yours: the choices, the card they make, drawn in the page by glancecard's own renderer from the author's data, and the workflow and the embed to copy under it. It writes `stars-chart` too.

## 0.4.0 — 2026-10-18

**Every star.**

- The repository card gains a Stars section under its year of commits: the running total of stars since the repository was created, with the last 30 days, the last year and the best week. It is part of `sections: all`, the default.
- The profile card draws the same panel for the stars of all its public repositories, since the first one.
- The data is GitHub's star history, public since August 2026; the stargazer list the old star-history charts read is now for admins and collaborators only.
- `.stars.json` beside the cards keeps the histories read, committed with them: the first run takes up to a request for every 30 weeks of each repository's life, every run after one per repository.
- `sections` without `stars` leaves out both panels and their requests.

## 0.3.0 — 2026-10-15

**A year as a chart.**

- The profile card's contributions and the repository card's year of commits are drawn as a line of daily counts, over a value axis with a rule at every step and each month named under its days. It is the new default on both cards.
- `calendar: grid` (CLI: `--calendar grid`) brings back GitHub's calendar of squares, unchanged.
- The profile card reads each day's contribution count from GitHub, not only its shade.

## 0.2.0 — 2026-10-14

**Nine looks, and a website.**

- `theme` takes looks, after the nine of FinderGit's Profile Card: `midnight`, `aurora`, `daylight`, `upside-down`, `hyperspace`, `bridge`, `nebula`, `halloween` and `christmas`, each with its palette, lettering and decorations, on both cards. Several can be asked for at once, comma-separated. `halloween` and `christmas` are worn in their season only and are Midnight otherwise; the CLI's `--all-seasons` lifts that for a preview.
- `dark` and `light` are now Midnight and Daylight: the default cards change colour slightly. Their file names do not.
- A website, https://gfazioli.github.io/glancecard/, with every look to switch between and the one-paste setup.

## 0.1.0 — 2026-10-14

First release.

- A repository card: hero, twelve stat tiles, a year of commits with streaks, the weekly rhythm, languages and essentials, latest commits and releases with their cadence, contributors. Sections can be left out.
- A profile card: who, ten stat tiles, the contribution calendar, the most starred repositories and their languages.
- Dark and light themes, one file each, for a `<picture>` that follows the reader's GitHub theme.
- A GitHub Action that renders the cards and commits them, and a CLI (`npx github:gfazioli/glancecard`) to preview them.
- Private repositories are refused unless `allow-private` is set; a history longer than `max-commits` is said so on the card.
