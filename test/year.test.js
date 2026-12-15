import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { renderCards } from "../src/run.js";
import { theme } from "../src/theme.js";
import { clock } from "../src/time.js";
import { fetchYear } from "../src/year/fetch.js";
import { reviewYear, yearModel } from "../src/year/model.js";
import { renderYear } from "../src/year/render.js";
import { fixture } from "./support/cases.js";

const TZ = "Europe/Rome";

test("the year a review shows: the current one from 1 December, the last finished one before", () => {
  assert.equal(reviewYear("2026-11-30"), 2025);
  assert.equal(reviewYear("2026-12-01"), 2026);
  assert.equal(reviewYear("2026-12-31"), 2026);
  assert.equal(reviewYear("2027-01-01"), 2026);
  assert.equal(reviewYear("2027-07-14"), 2026);
});

test("the card's time zone decides which day, and so which year, it is", () => {
  const now = new Date("2026-11-30T23:30:00Z");
  assert.equal(reviewYear(clock("UTC").day(now)), 2025);
  assert.equal(reviewYear(clock(TZ).day(now)), 2026);
});

test("a year still running is counted up to today, and says so", () => {
  const m = yearModel(fixture("year-gfazioli"), { timeZone: TZ });
  assert.equal(m.year, 2026);
  assert.equal(m.finished, false);
  assert.equal(m.through, "2026-12-15");
  assert.equal(m.elapsed, 349);
  assert.equal(m.days.length, 349);
  assert.equal(m.days.at(-1).day, "2026-12-15");
  assert.equal(m.total, m.days.reduce((s, d) => s + d.count, 0));
  assert.equal(m.months.reduce((s, mo) => s + mo.count, 0), m.total);
  assert.ok(m.activeDays <= m.elapsed);
  assert.ok(m.months.every((mo) => !mo.future), "every month of 2026 has begun by 15 December");
  const svg = renderYear(m);
  assert.match(svg, /class="big-cap disp" text-anchor="end">So far · to Dec 15</);
  assert.match(svg, /class="headline">[\d,]+ contributions in 2026 so far</);
});

test("a finished year is counted to 31 December, and no longer says so far", () => {
  const m = yearModel(fixture("year-gfazioli"), { timeZone: TZ, now: new Date("2027-01-05T09:00:00Z") });
  assert.equal(m.finished, true);
  assert.equal(m.through, "2026-12-31");
  assert.equal(m.elapsed, 365);
  const svg = renderYear(m);
  assert.match(svg, /class="big-cap disp" text-anchor="end">Year in review</);
  assert.doesNotMatch(svg, /so far/);
  assert.doesNotMatch(svg, /class="live"/, "nothing is live once the year is over");
});

/** A year of data drawn by hand: `counts` maps a day to its contributions. */
function made(counts, { releases = [], repositories = [], stars = null, now = "2026-06-30T12:00:00Z" } = {}) {
  const days = [];
  for (let t = Date.UTC(2026, 0, 1); t <= Date.UTC(2026, 11, 31); t += 864e5) {
    const date = new Date(t).toISOString().slice(0, 10);
    days.push({ date, weekday: new Date(t).getUTCDay(), contributionCount: counts[date] ?? 0, contributionLevel: counts[date] ? "FIRST_QUARTILE" : "NONE" });
  }
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) weeks.push({ contributionDays: days.slice(i, i + 7) });
  return {
    kind: "year",
    fetchedAt: now,
    year: 2026,
    user: { login: "someone", name: null, createdAt: "2020-01-01T00:00:00Z", avatarUrl: "" },
    collection: {
      totalCommitContributions: 9,
      totalIssueContributions: 1,
      totalPullRequestContributions: 2,
      totalPullRequestReviewContributions: 0,
      totalRepositoryContributions: 1,
      totalRepositoriesWithContributedCommits: 1,
      contributionCalendar: { totalContributions: 0, weeks },
    },
    repositories,
    releases,
    stars,
  };
}

test("the longest streak, the busiest day and the busiest month", () => {
  const m = yearModel(
    made({ "2026-02-01": 1, "2026-03-10": 2, "2026-03-11": 9, "2026-03-12": 1, "2026-05-01": 4, "2026-05-02": 4 }),
    { timeZone: TZ },
  );
  assert.deepEqual(m.longest, { days: 3, from: "2026-03-10", to: "2026-03-12" });
  assert.deepEqual(m.busiestDay, { day: "2026-03-11", count: 9 });
  assert.deepEqual(m.busiestMonth, { month: 2, count: 12 });
  assert.equal(m.activeDays, 6);
  assert.deepEqual(
    m.months.map((mo) => mo.future),
    [false, false, false, false, false, false, true, true, true, true, true, true],
  );
});

test("an empty year draws without a streak, a busiest day or a repository", () => {
  const m = yearModel(made({}), { timeZone: TZ });
  assert.equal(m.longest, null);
  assert.equal(m.busiestDay, null);
  assert.equal(m.busiestMonth, null);
  const svg = renderYear(m);
  assert.match(svg, /class="headline">No public commits in 2026 so far</);
  assert.match(svg, /class="label disp">Longest streak<\/text>\s*<text [^>]*class="sub">none yet</);
});

test("while the card's zone is behind GitHub's calendar, the day the calendar has reached is counted too", () => {
  // 00:30 UTC on 15 December is still the 14th in Los Angeles.
  const m = yearModel(made({ "2026-12-14": 2, "2026-12-15": 3 }, { now: "2026-12-15T00:30:00Z" }), { timeZone: "America/Los_Angeles" });
  assert.equal(m.today, "2026-12-14");
  assert.equal(m.through, "2026-12-15");
  assert.equal(m.total, 5);
  assert.equal(m.activeDays, 2);
});

test("a release counts on the day it fell on in the card's time zone", () => {
  const releases = [
    { repo: "a", publishedAt: "2025-12-31T23:30:00Z" }, // 1 January in Rome
    { repo: "a", publishedAt: "2026-03-01T10:00:00Z" },
    { repo: "b", publishedAt: "2026-06-30T23:30:00Z" }, // 1 July in Rome: after today
  ];
  assert.deepEqual(yearModel(made({}, { releases }), { timeZone: TZ }).releases, { count: 2, repos: 1 });
  assert.deepEqual(yearModel(made({}, { releases }), { timeZone: "UTC" }).releases, { count: 2, repos: 2 });
});

test("stars count from the first day of the year to the last one counted", () => {
  // Weeks start on a Sunday: 28 Dec 2025 + 4 is 1 January.
  const stars = [
    { week: "2025-12-28", days: [5, 0, 0, 0, 1, 2, 0] },
    { week: "2026-06-28", days: [0, 0, 3, 0, 0, 0, 0] }, // 30 June, today
    { week: "2026-07-05", days: [7, 0, 0, 0, 0, 0, 0] },
  ];
  assert.equal(yearModel(made({}, { stars }), { timeZone: TZ }).stars, 6);
  assert.equal(yearModel(made({}), { timeZone: TZ }).stars, null);
});

test("repositories rank by the year's commits; another owner's keep their owner; languages weigh by commits", () => {
  const ts = { name: "TypeScript", color: "#3178c6" };
  const go = { name: "Go", color: "#00ADD8" };
  const m = yearModel(
    made({}, {
      repositories: [
        { name: "small", owner: "someone", primaryLanguage: go, commits: 5 },
        { name: "big", owner: "Someone", primaryLanguage: ts, commits: 50 },
        { name: "lib", owner: "other", primaryLanguage: ts, commits: 20 },
      ],
    }),
    { timeZone: TZ },
  );
  assert.deepEqual(
    m.topRepos.map((r) => r.label),
    ["big", "other/lib", "small"],
  );
  assert.deepEqual(
    m.languages.map((l) => [l.name, l.count]),
    [
      ["TypeScript", 70],
      ["Go", 5],
    ],
  );
});

/** A client answering the year's three queries from `repos` ({ name, releases: [...] }). */
function fakeClient(repos, asked = []) {
  const page = (releases, from) => ({
    pageInfo: { hasNextPage: from + 100 < releases.length, endCursor: String(from + 100) },
    nodes: releases.slice(from, from + 100),
  });
  return {
    async graphql(query, vars) {
      asked.push(vars);
      if (query.includes("contributionsCollection"))
        return {
          user: {
            login: "someone",
            name: "Some One",
            createdAt: "2020-01-01T00:00:00Z",
            avatarUrl: "https://avatars.example/u/1",
            contributionsCollection: {
              ...made({}).collection,
              commitContributionsByRepository: [
                { repository: { name: "open", owner: { login: "someone" }, isPrivate: false, primaryLanguage: null }, contributions: { totalCount: 3 } },
                { repository: { name: "secret", owner: { login: "someone" }, isPrivate: true, primaryLanguage: null }, contributions: { totalCount: 9 } },
              ],
            },
          },
        };
      if (query.includes("repositories("))
        return {
          user: {
            repositories: {
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: repos.map((r) => ({ name: r.name, stargazerCount: 0, releases: page(r.releases, 0) })),
            },
          },
        };
      const repo = repos.find((r) => r.name === vars.name);
      return { repository: { releases: page(repo.releases, Number(vars.releases)) } };
    },
    async image() {
      return null;
    },
  };
}

/** Releases newest first, one a day back from `from`. */
const daily = (n, from) =>
  Array.from({ length: n }, (_, i) => {
    const at = new Date(Date.parse(from) - i * 864e5).toISOString();
    return { createdAt: at, publishedAt: at, isDraft: false };
  });

test("the year's fetch leaves private repositories and drafts out, and pages a busy repository to the year's start", async () => {
  const asked = [];
  const busy = daily(250, "2026-12-10T12:00:00Z"); // 250 days back reaches April
  const repos = [
    { name: "busy", releases: busy },
    { name: "quiet", releases: [{ createdAt: "2026-05-01T00:00:00Z", publishedAt: null, isDraft: true }, ...daily(2, "2026-02-01T00:00:00Z")] },
  ];
  const data = await fetchYear(fakeClient(repos, asked), "someone", { year: 2026, stars: false, now: new Date("2026-12-15T10:00:00Z") });
  assert.deepEqual(
    data.repositories.map((r) => r.name),
    ["open"],
  );
  assert.equal(data.releases.filter((r) => r.repo === "busy").length, 250);
  assert.equal(data.releases.filter((r) => r.repo === "quiet").length, 2);
  assert.equal(asked.filter((v) => v.name === "busy").length, 2, "two more pages of busy's releases");
  assert.equal(data.stars, null);
});

test("a release drafted before the year and published in it is counted from a later page", async () => {
  // 100 releases of 2026 on the first page; on the second, one drafted on 20 December
  // and published on 3 January, then older ones.
  const late = { createdAt: "2025-12-20T10:00:00Z", publishedAt: "2026-01-03T10:00:00Z", isDraft: false };
  const releases = [...daily(100, "2026-12-01T12:00:00Z").map((r) => ({ ...r, createdAt: "2025-12-28T00:00:00Z" })), late, ...daily(5, "2025-11-01T00:00:00Z")];
  const data = await fetchYear(fakeClient([{ name: "r", releases }]), "someone", { year: 2026, stars: false, now: new Date("2026-12-15T10:00:00Z") });
  assert.ok(data.releases.some((r) => r.publishedAt === late.publishedAt));
});

test("renderCards writes the year as year-<theme>.svg, and once it is over as that year's own file too", async () => {
  const render = (dir, now) => renderCards({ client: fakeClient([]), year: "someone", outDir: path.join(tmpdir(), `glancecard-year-${dir}-${process.pid}`), sections: ["hero"], timeZone: TZ, now: new Date(now) });
  const running = await render("running", "2026-12-15T10:00:00Z");
  assert.deepEqual(running.failures, []);
  assert.deepEqual(running.files.map((f) => path.basename(f)).sort(), ["year-dark.svg", "year-light.svg"]);
  const over = await render("over", "2027-01-05T10:00:00Z");
  assert.deepEqual(over.failures, []);
  const names = ["year-2026-dark.svg", "year-2026-light.svg", "year-dark.svg", "year-light.svg"];
  assert.deepEqual(over.files.map((f) => path.basename(f)).sort(), names);
  assert.deepEqual(readdirSync(path.dirname(over.files[0])).sort(), names);
});

test("the year moves on a screen, never on paper or on the Workbench", () => {
  const m = yearModel(fixture("year-gfazioli"), { timeZone: TZ });
  for (const look of ["midnight", "aurora", "phosphor-green"]) {
    const svg = renderYear(m, { theme: theme(look) });
    assert.match(svg, /@keyframes gc-comet/, look);
    assert.match(svg, /<path d="[^"]+" class="comet" pathLength="1"/, look);
    assert.match(svg, /class="shine" style="--to: \d+px"/, look);
    assert.match(svg, /<circle [^>]*class="live"/, look);
    assert.match(svg, /prefers-reduced-motion: reduce/, look);
    const grid = renderYear(m, { theme: theme(look), calendar: "grid" });
    assert.match(grid, /<g class="wk" style="--d: 0ms">/, look);
  }
  for (const look of ["printout-green", "workbench"]) {
    const svg = renderYear(m, { theme: theme(look) });
    assert.doesNotMatch(svg, /@keyframes|class="(comet|shine|live|bounce|wk)"/, look);
  }
});

test("the grid draws no square after the last day counted", () => {
  const m = yearModel(fixture("year-gfazioli"), { timeZone: TZ });
  const squares = renderYear(m, { calendar: "grid" }).match(/<rect x="[\d.]+" y="[\d.]+" width="11" height="11"/g);
  // The year's days so far, and the legend's five.
  assert.equal(squares.length, m.elapsed + 5);
});
