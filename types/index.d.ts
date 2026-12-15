// Types for glancecard's library entry (src/index.js). The data a fetcher returns is GitHub's,
// passed on to the models as it is, so it stays opaque; the models are typed as far as a
// program reads them.

export interface Client {
  graphql<T = unknown>(query: string, variables?: Record<string, unknown>): Promise<T>;
  rest<T = unknown>(path: string): Promise<{ data: T; link: string }>;
  /** An image as a data URI, or null. */
  image(url: string): Promise<string | null>;
}

export function createClient(options: {
  token: string;
  userAgent?: string;
  apiUrl?: string;
  timeoutMs?: number;
  imageTimeoutMs?: number;
  retryDelayMs?: number;
}): Client;

/** Avatars as data URIs keyed by URL, asked for at `px` pixels. */
export function loadImages(client: Client, urls: (string | null | undefined)[], px: number): Promise<Record<string, string>>;

/** A repository's starred weeks, oldest first. */
export type StarWeeks = { week: string; days: number[] }[];

export interface StarStore {
  load(): Promise<void>;
  /** Writes the file and returns its path; null without a file. */
  save(): Promise<string | null>;
  history(client: Client, full: string, count: number): Promise<StarWeeks | null>;
}

export function starStore(options?: { file?: string | null; now?: Date }): StarStore;
export function fetchStars(client: Client, full: string, count?: number): Promise<StarWeeks | null>;
export function mergeStars(histories: (StarWeeks | null)[]): StarWeeks | null;

/** What a fetcher returns: GitHub's answers as plain JSON, for a model. */
export interface CardData {
  kind: "profile" | "repo" | "year";
  fetchedAt: string;
  [field: string]: unknown;
}

export function fetchRepo(
  client: Client,
  full: string,
  options?: { now?: Date; timeZone?: string; maxCommits?: number; allowPrivate?: boolean; stars?: StarStore | boolean },
): Promise<CardData>;

export function fetchProfile(client: Client, login: string, options?: { now?: Date; stars?: StarStore | boolean }): Promise<CardData>;

/** A login's calendar `year`, its star histories read through `stars` (a store, or true for one of its own, or false). */
export function fetchYear(client: Client, login: string, options: { year: number; now?: Date; stars?: StarStore | boolean }): Promise<CardData>;

export interface StarHistory {
  points: { day: string; total: number }[];
  total: number;
  last30: number;
  lastYear: number;
  best: { day: string; count: number } | null;
  first: string | null;
}

export interface ProfileModel {
  user: {
    login: string;
    name: string | null;
    bio: string | null;
    company: string | null;
    location: string | null;
    websiteUrl: string | null;
    createdAt: string;
    avatarUrl: string;
    followers: { totalCount: number };
    following: { totalCount: number };
  };
  counts: { prs: number; merged: number; issues: number };
  today: string;
  repoCount: number;
  stars: number;
  forks: number;
  topRepos: { name: string; stargazerCount: number; forkCount: number; primaryLanguage: { name: string; color: string | null } | null }[];
  languages: { name: string; color: string; count: number }[];
  years: number;
  joinedYear: number;
  calendar: { totalContributions: number };
  days: { day: string; count: number }[];
  commits: number;
  contributedRepos: number;
  starHistory: StarHistory | null;
}

export interface RepoModel {
  repo: {
    name: string;
    nameWithOwner: string;
    description: string | null;
    homepageUrl: string | null;
    createdAt: string;
    pushedAt: string;
    isArchived: boolean;
    isPrivate: boolean;
    stargazerCount: number;
    forkCount: number;
    watchers: { totalCount: number };
    licenseInfo: { spdxId: string } | null;
    repositoryTopics: { nodes: { topic: { name: string } }[] };
    openIssues: { totalCount: number };
    closedIssues: { totalCount: number };
    openPRs: { totalCount: number };
    mergedPRs: { totalCount: number };
    defaultBranchRef: { name: string };
  };
  today: string;
  now: string;
  idleDays: number;
  latestTag: string | null;
  /** 53 weeks of 7 days, null past today. */
  grid: ({ day: string; count: number } | null)[][];
  days: { day: string; count: number }[];
  /** The 25th, 50th and 75th percentiles of the days with commits, for the calendar's shades. */
  quartiles: [number, number, number];
  yearCommits: number;
  capped: boolean;
  streak: number;
  longest: number;
  activeDays: number;
  busiestDay: string;
  peakHour: number;
  /** Commits by weekday (Monday first) and hour. */
  punch: number[][];
  weekly: number[];
  last30: number;
  languages: { name: string; color: string; share: number }[];
  /** Files on the default branch. */
  files: number;
  essentials: { label: string; ok: boolean }[];
  commits: { abbreviatedOid: string; messageHeadline: string; authoredDate: string; day: string; author: { name: string; user: { login: string } | null } }[];
  totalCommits: number;
  releases: { tagName: string; publishedAt: string; day: string }[];
  releaseCount: number;
  /** "One every 3 days", or null under two releases. */
  cadence: string | null;
  downloads: number;
  contributors: { login: string; contributions: number; type: string; avatarUrl: string }[];
  contributorCount: number;
  bots: number;
  stars: StarHistory | null;
}

export function profileModel(data: CardData, options?: { now?: Date; timeZone?: string }): ProfileModel;

/** What the year-in-review card draws; its JSON is what `glancecard year <login> --json` prints. */
export interface YearModel {
  user: { login: string; name: string | null; avatarUrl: string };
  year: number;
  today: string;
  /** Whether the year is over; until then the card says "so far". */
  finished: boolean;
  /** The last day counted: 31 December once the year is over; while it runs today, or the day GitHub's calendar has already reached where the card's zone is behind it. */
  through: string;
  elapsed: number;
  weeks: { contributionDays: { date: string; weekday: number; contributionCount: number; contributionLevel: string }[] }[];
  days: { day: string; count: number }[];
  total: number;
  commits: number;
  prs: number;
  issues: number;
  reviews: number;
  newRepos: number;
  contributedRepos: number;
  activeDays: number;
  longest: { days: number; from: string; to: string } | null;
  busiestDay: { day: string; count: number } | null;
  busiestMonth: { month: number; count: number } | null;
  busiestWeekday: { weekday: number; count: number } | null;
  months: { month: number; count: number; future: boolean }[];
  releases: { count: number; repos: number };
  /** Stars earned in the year, or null when the star histories were left out. */
  stars: number | null;
  topRepos: { name: string; owner: string; label: string; color: string; primaryLanguage: { name: string; color: string | null } | null; commits: number }[];
  languages: { name: string; color: string; count: number }[];
}

/** The year a review shows on `day` (YYYY-MM-DD): the current one from 1 December, the last one before. */
export function reviewYear(day: string): number;
export function yearModel(data: CardData, options?: { now?: Date; timeZone?: string }): YearModel;
/** The year-in-review card's model for `login` on `now`: what `glancecard year <login> --json` prints. */
export function yearOf(client: Client, login: string, options?: { now?: Date; timeZone?: string; stars?: StarStore | boolean }): Promise<YearModel>;
export function repoModel(data: CardData, options?: { now?: Date; timeZone?: string }): RepoModel;

/** Everything a renderer draws with, for one look. */
export type Theme = { readonly name: string; readonly isDark: boolean } & Record<string, unknown>;

export const LOOK_NAMES: string[];
/** The looks, and `dark` and `light` (Midnight and Daylight under the names the Action writes). */
export const THEME_NAMES: string[];
export function theme(look: string): Theme;
export function lightOf(look: string): string;
export function inSeason(name: string, day: string): boolean;
export function resolveLook(name: string, options?: { now?: Date; timeZone?: string; allSeasons?: boolean }): string;

export const REPO_SECTIONS: string[];
export const CALENDARS: string[];
export const STARS_CHARTS: string[];

export function renderRepo(
  model: RepoModel,
  options?: { theme?: Theme; sections?: string[]; images?: Record<string, string>; calendar?: string; starsChart?: string },
): string;

export function renderProfile(
  model: ProfileModel,
  options?: { theme?: Theme; images?: Record<string, string>; calendar?: string; stars?: boolean; starsChart?: string },
): string;

export function renderYear(model: YearModel, options?: { theme?: Theme; images?: Record<string, string>; calendar?: string }): string;

/** The file name of each repository's cards: its name, or owner-name where another in the list shares it. */
export function fileBases(repos: string[]): Map<string, string>;
export function fileNames(base: string, themes: string[]): [string, string][];

/** What the Action and the CLI do: every card, written to `outDir`. */
export function renderCards(options: {
  client: Client;
  repos?: string[];
  profile?: string | null;
  /** A login whose year in review is drawn too, as year.svg and year-<YYYY>.svg. */
  year?: string | null;
  outDir?: string;
  themes?: string[];
  timeZone?: string;
  sections?: string[];
  calendar?: string;
  starsChart?: string;
  maxCommits?: number;
  allowPrivate?: boolean;
  allSeasons?: boolean;
  now?: Date;
  log?: (line: string) => void;
}): Promise<{ files: string[]; failures: { target: string; error: Error }[]; state: string[] }>;

/** Days and hours in a time zone. */
export function clock(timeZone: string): { day(at: Date | string): string; hour(at: Date | string): number };
