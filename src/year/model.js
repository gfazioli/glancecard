// From a fetched year to what the year-in-review card draws. Pure.

import { NEUTRAL, rankLanguages } from "../profile/model.js";
import { longestRun } from "../repo/model.js";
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
  const topRepos = [...repositories]
    .sort((a, b) => b.commits - a.commits || a.name.localeCompare(b.name))
    .slice(0, 6)
    .map((r) => ({ ...r, label: r.owner.toLowerCase() === login.toLowerCase() ? r.name : `${r.owner}/${r.name}`, color: r.primaryLanguage?.color ?? NEUTRAL }));
  return { topRepos, languages: rankLanguages(repositories, (r) => r.commits) };
}

export function yearModel(data, { now = new Date(data.fetchedAt), timeZone = "UTC" } = {}) {
  const { year, user, collection: c } = data;
  const local = clock(timeZone);
  const today = local.day(now);
  const first = `${year}-01-01`;
  const last = `${year}-12-31`;
  const finished = today > last;
  const calendar = c.contributionCalendar.weeks.flatMap((w) => w.contributionDays).filter((d) => d.date >= first && d.date <= last);
  // The last day counted: the year's once it is over; while it runs today,
  // or the day GitHub's calendar has already reached where the card's zone
  // is behind it, so the days add up to the totals GitHub gives the year.
  const reached = calendar.reduce((at, d) => (d.contributionCount && d.date > at ? d.date : at), first);
  const through = finished ? last : today > reached ? today : reached;

  const days = calendar.filter((d) => d.date <= through).map((d) => ({ day: d.date, count: d.contributionCount }));
  const perDay = new Map(days.map((d) => [d.day, d.count]));

  const longest = longestRun(perDay, first, through);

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
    longest: longest.days ? { days: longest.days, from: addDays(longest.end, 1 - longest.days), to: longest.end } : null,
    busiestDay: busiestDay && { day: busiestDay[0], count: busiestDay[1] },
    busiestMonth: busiestMonth && { month: busiestMonth[0], count: busiestMonth[1] },
    busiestWeekday: busiestWeekday && { weekday: busiestWeekday[0], count: busiestWeekday[1] },
    months,
    releases: { count: releases.length, repos: new Set(releases.map((r) => r.repo)).size },
    stars,
    ...byCommits(data.repositories, user.login),
  };
}
