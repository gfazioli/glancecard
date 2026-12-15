// The golden cards: each fixture rendered as a release would, at the instant
// it was recorded, in Europe/Rome, without avatars. The fixtures were
// recorded in October, so Christmas is asked for with allSeasons.

import { readFileSync } from "node:fs";
import { profileModel } from "../../src/profile/model.js";
import { renderProfile } from "../../src/profile/render.js";
import { repoModel } from "../../src/repo/model.js";
import { renderRepo } from "../../src/repo/render.js";
import { resolveLook, theme as lookTheme } from "../../src/theme.js";
import { yearModel } from "../../src/year/model.js";
import { renderYear } from "../../src/year/render.js";

const TZ = "Europe/Rome";

export const fixture = (name) => JSON.parse(readFileSync(new URL(`../fixtures/${name}.json`, import.meta.url), "utf8"));

export const CASES = [
  { name: "octoscope-dark", fixture: "octoscope", theme: "dark" },
  { name: "octoscope-light", fixture: "octoscope", theme: "light" },
  { name: "react-switch-button-dark", fixture: "react-switch-button", theme: "dark" },
  { name: "octoscope-sections-light", fixture: "octoscope", theme: "light", sections: ["hero", "code", "releases"] },
  { name: "profile-gfazioli-dark", fixture: "profile-gfazioli", theme: "dark" },
  { name: "profile-gfazioli-light", fixture: "profile-gfazioli", theme: "light" },
  { name: "profile-gfazioli-aurora", fixture: "profile-gfazioli", theme: "aurora" },
  { name: "profile-gfazioli-hyperspace", fixture: "profile-gfazioli", theme: "hyperspace" },
  { name: "profile-gfazioli-bridge", fixture: "profile-gfazioli", theme: "bridge" },
  { name: "profile-gfazioli-halloween", fixture: "profile-gfazioli", theme: "halloween" },
  { name: "octoscope-upside-down", fixture: "octoscope", theme: "upside-down" },
  { name: "octoscope-nebula", fixture: "octoscope", theme: "nebula" },
  { name: "octoscope-christmas", fixture: "octoscope", theme: "christmas", allSeasons: true },
  { name: "profile-gfazioli-grid-dark", fixture: "profile-gfazioli", theme: "dark", calendar: "grid" },
  { name: "octoscope-grid-light", fixture: "octoscope", theme: "light", calendar: "grid" },
  { name: "react-switch-button-bars-dark", fixture: "react-switch-button", theme: "dark", sections: ["hero", "stars"], starsChart: "bars" },
  { name: "profile-gfazioli-smooth-light", fixture: "profile-gfazioli", theme: "light", starsChart: "smooth" },
  { name: "profile-gfazioli-halloween-light", fixture: "profile-gfazioli", theme: "halloween-light" },
  { name: "profile-gfazioli-nebula-light-grid", fixture: "profile-gfazioli", theme: "nebula-light", calendar: "grid" },
  { name: "octoscope-christmas-light", fixture: "octoscope", theme: "christmas-light", allSeasons: true },
  { name: "profile-gfazioli-phosphor-green", fixture: "profile-gfazioli", theme: "phosphor-green" },
  { name: "octoscope-phosphor-color", fixture: "octoscope", theme: "phosphor-color" },
  { name: "profile-gfazioli-printout-green-grid", fixture: "profile-gfazioli", theme: "printout-green", calendar: "grid" },
  { name: "octoscope-printout-color", fixture: "octoscope", theme: "printout-color" },
  { name: "octoscope-workbench", fixture: "octoscope", theme: "workbench" },
  { name: "profile-gfazioli-workbench-grid", fixture: "profile-gfazioli", theme: "workbench", calendar: "grid" },
  // The year was recorded on 15 December, so far; `now` reads it once it is over.
  { name: "year-gfazioli-dark", fixture: "year-gfazioli", theme: "dark" },
  { name: "year-gfazioli-light", fixture: "year-gfazioli", theme: "light" },
  { name: "year-gfazioli-grid-aurora", fixture: "year-gfazioli", theme: "aurora", calendar: "grid" },
  { name: "year-gfazioli-finished-dark", fixture: "year-gfazioli", theme: "dark", now: "2027-01-05T09:00:00Z" },
  { name: "year-gfazioli-phosphor-amber", fixture: "year-gfazioli", theme: "phosphor-amber" },
  { name: "year-gfazioli-printout-white-grid", fixture: "year-gfazioli", theme: "printout-white", calendar: "grid" },
  { name: "year-gfazioli-workbench", fixture: "year-gfazioli", theme: "workbench" },
];

export function renderCase(c) {
  const data = fixture(c.fixture);
  const theme = lookTheme(resolveLook(c.theme, { now: new Date(data.fetchedAt), timeZone: TZ, allSeasons: c.allSeasons }));
  const calendar = c.calendar ?? "chart";
  const starsChart = c.starsChart ?? "steps";
  if (data.kind === "profile") return renderProfile(profileModel(data, { timeZone: TZ }), { theme, calendar, starsChart });
  if (data.kind === "year") return renderYear(yearModel(data, { timeZone: TZ, ...(c.now && { now: new Date(c.now) }) }), { theme, calendar });
  return renderRepo(repoModel(data, { timeZone: TZ }), { theme, calendar, starsChart, ...(c.sections && { sections: c.sections }) });
}

export const goldenPath = (c) => new URL(`../golden/${c.name}.svg`, import.meta.url);
