// From a fetched year to what the year-in-review card draws. Pure.

import { longestStreak } from "../repo/model.js";
import { addDays, clock, daysBetween, weekday } from "../time.js";

/**
 * The year a review shows on `day` (YYYY-MM-DD): from 1 December the year
 * that is ending, so far; until then the last finished one.
 */
export const reviewYear = (day) => Number(day.slice(0, 4)) - (day.slice(5, 7) === "12" ? 0 : 1);

/** The busiest of `entries` ([key, count]), the earliest on a tie; null when none has any. */
const busiest = (entries) => entries.reduce((a, e) => (e[1] > 0 && (!a || e[1] > a[1]) ? e : a), null);

/** Repositories by commits, and their languages weighted by those commits: the top five and Other. */
function byCommits(repositories, login) {
  const repos = [...repositories]
    .sort((a, b) => b.commits - a.commits || a.name.localeCompare(b.name))
    .map((r) => ({ ...r, label: r.owner.toLowerCase() === login.toLowerCase() ? r.name : `${r.owner}/${r.name}` }));
  const byLanguage = new Map();
  for (const r of repos) {
    if (!r.primaryLanguage) continue;
    const l = byLanguage.get(r.primaryLanguage.name) ?? { ...r.primaryLanguage, count: 0 };
    l.count += r.commits;
    byLanguage.set(l.name, l);
  }
  const ranked = [...byLanguage.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const languages = ranked.slice(0, 5).map((l) => ({ ...l, color: l.color ?? "#6e7681" }));
  const rest = ranked.slice(5).reduce((s, l) => s + l.count, 0);
  if (rest > 0) languages.push({ name: "Other", color: "#6e7681", count: rest });
  return { topRepos: repos.slice(0, 6), languages };
}

export function yearModel(data, { now = new Date(data.fetchedAt), timeZone = "UTC" } = {}) {
  const { year, user, collection: c } = data;
  const local = clock(timeZone);
  const today = local.day(now);
  const first = `${year}-01-01`;
  const last = `${year}-12-31`;
  const finished = today > last;
  // The last day counted: the year's, or today while it runs.
  const through = finished ? last : today;

  const days = c.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .filter((d) => d.date >= first && d.date <= through)
    .map((d) => ({ day: d.date, count: d.contributionCount }));
  const perDay = new Map(days.map((d) => [d.day, d.count]));

  const longest = longestStreak(perDay, first, through);
  // Where the longest run ends: the first day after which it is broken.
  let run = 0;
  let longestEnd = null;
  for (let d = first; d <= through && !longestEnd; d = addDays(d, 1)) {
    run = perDay.get(d) ? run + 1 : 0;
    if (longest && run === longest) longestEnd = d;
  }

  const months = Array.from({ length: 12 }, (_, i) => ({ month: i, count: 0, future: `${year}-${String(i + 1).padStart(2, "0")}-01` > through }));
  const weekdays = [0, 0, 0, 0, 0, 0, 0];
  for (const d of days) {
    months[Number(d.day.slice(5, 7)) - 1].count += d.count;
    weekdays[weekday(d.day)] += d.count;
  }
  const busiestDay = busiest(days.map((d) => [d.day, d.count]));
  const busiestMonth = busiest(months.map((m) => [m.month, m.count]));
  const busiestWeekday = busiest(weekdays.map((n, i) => [i, n]));

  const releases = data.releases.filter((r) => {
    const day = local.day(r.publishedAt);
    return day >= first && day <= through;
  });

  // The stars of the year, by the day GitHub's history puts them on.
  let stars = null;
  if (data.stars) {
    stars = 0;
    for (const { week, days: counts } of data.stars) {
      counts.forEach((n, i) => {
        const day = addDays(week, i);
        if (day >= first && day <= through) stars += n;
      });
    }
  }

  return {
    user,
    year,
    today,
    finished,
    through,
    elapsed: daysBetween(first, through) + 1,
    weeks: c.contributionCalendar.weeks,
    days,
    total: days.reduce((s, d) => s + d.count, 0),
    commits: c.totalCommitContributions,
    prs: c.totalPullRequestContributions,
    issues: c.totalIssueContributions,
    reviews: c.totalPullRequestReviewContributions,
    newRepos: c.totalRepositoryContributions,
    contributedRepos: c.totalRepositoriesWithContributedCommits,
    activeDays: days.filter((d) => d.count > 0).length,
    longest: longest ? { days: longest, from: addDays(longestEnd, 1 - longest), to: longestEnd } : null,
    busiestDay: busiestDay && { day: busiestDay[0], count: busiestDay[1] },
    busiestMonth: busiestMonth && { month: busiestMonth[0], count: busiestMonth[1] },
    busiestWeekday: busiestWeekday && { weekday: busiestWeekday[0], count: busiestWeekday[1] },
    months,
    releases: { count: releases.length, repos: new Set(releases.map((r) => r.repo)).size },
    stars,
    ...byCommits(data.repositories, user.login),
  };
}
