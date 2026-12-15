// Everything a year-in-review card needs from GitHub, as plain JSON.
//
// Like the profile card's, every number is the public one whatever token
// asks, except the contribution calendar and its totals, which GitHub
// computes per viewer: a workflow's GITHUB_TOKEN sees what an anonymous
// visitor sees. The year's repositories are read public only, and so are the
// releases.

import { pool } from "../profile/fetch.js";
import { mergeStars, starStore } from "../stars.js";
import { DAY } from "../time.js";

const YEAR_QUERY = `
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    login name
    avatarUrl(size: 160)
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      totalIssueContributions
      totalPullRequestContributions
      totalPullRequestReviewContributions
      totalRepositoryContributions
      totalRepositoriesWithContributedCommits
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date weekday contributionCount contributionLevel } }
      }
      commitContributionsByRepository(maxRepositories: 100) {
        repository { name owner { login } isPrivate primaryLanguage { name color } }
        contributions { totalCount }
      }
    }
  }
}`;

const RELEASES = `releases(first: 100, after: $releases, orderBy: { field: CREATED_AT, direction: DESC }) {
        pageInfo { hasNextPage endCursor }
        nodes { createdAt publishedAt isDraft }
      }`;

const REPOS_QUERY = `
query($login: String!, $after: String, $releases: String) {
  user(login: $login) {
    repositories(first: 100, after: $after, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false) {
      pageInfo { hasNextPage endCursor }
      nodes {
        name stargazerCount
        ${RELEASES}
      }
    }
  }
}`;

const MORE_RELEASES_QUERY = `
query($owner: String!, $name: String!, $releases: String) {
  repository(owner: $owner, name: $name) {
    ${RELEASES}
  }
}`;

/**
 * The public releases of a repository published from `since` on: its first
 * page of releases, newest first, and the next ones while a page still ends
 * less than a month before `since`. GitHub orders them by when they were
 * created, not published, and a release is often drafted days before it goes
 * out; one drafted more than a month before the year and published in it is
 * missed when it sits on a later page.
 */
async function releasesSince(client, login, repo, since) {
  const drafted = new Date(Date.parse(since) - 31 * DAY).toISOString();
  const out = [];
  let page = repo.releases;
  for (;;) {
    for (const r of page.nodes) if (!r.isDraft && r.publishedAt && r.publishedAt >= since) out.push(r.publishedAt);
    const last = page.nodes.at(-1);
    if (!page.pageInfo.hasNextPage || !last || last.createdAt < drafted) return out;
    page = (await client.graphql(MORE_RELEASES_QUERY, { owner: login, name: repo.name, releases: page.pageInfo.endCursor })).repository.releases;
  }
}

/**
 * Fetches a login's calendar year `year`. `stars` is the store the star
 * histories are read through (`src/stars.js`), true for one of its own, or
 * false to leave them out: a store the profile card has just read from
 * answers again without a request.
 */
export async function fetchYear(client, login, { year, now = new Date(), stars = true } = {}) {
  if (!/^[A-Za-z0-9-]+$/.test(String(login))) throw new Error(`"${login}" is not a GitHub login`);
  if (!Number.isInteger(year)) throw new Error(`"${year}" is not a year`);
  const data = await client.graphql(YEAR_QUERY, { login, from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` });
  if (!data.user) throw new Error(`No GitHub user "${login}"`);

  // A day's margin either side of the year: the card counts a release on the
  // day it fell on in its own time zone.
  const since = new Date(Date.UTC(year, 0, 1) - DAY).toISOString();
  const until = new Date(Date.UTC(year + 1, 0, 2)).toISOString();
  const repos = [];
  let after = null;
  do {
    const page = (await client.graphql(REPOS_QUERY, { login, after, releases: null })).user.repositories;
    repos.push(...page.nodes);
    after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after);
  // Only a repository with a page of releases still in the year asks for more.
  const published = await pool(repos, 6, (repo) => releasesSince(client, login, repo, since));
  const releases = repos.flatMap((repo, i) => published[i].filter((at) => at < until).map((at) => ({ repo: repo.name, publishedAt: at })));

  let history = null;
  if (stars) {
    const store = stars === true ? starStore() : stars;
    const starred = repos.filter((r) => r.stargazerCount > 0);
    history = mergeStars(await pool(starred, 6, (r) => store.history(client, `${login}/${r.name}`, r.stargazerCount)));
  }

  const { commitContributionsByRepository: byRepo, ...collection } = data.user.contributionsCollection;
  return {
    kind: "year",
    fetchedAt: new Date(now).toISOString(),
    year,
    user: { login: data.user.login, name: data.user.name, avatarUrl: data.user.avatarUrl },
    collection,
    repositories: byRepo
      .filter((r) => !r.repository.isPrivate)
      .map((r) => ({ name: r.repository.name, owner: r.repository.owner.login, primaryLanguage: r.repository.primaryLanguage, commits: r.contributions.totalCount })),
    releases,
    stars: history,
  };
}
