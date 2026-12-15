// The year-in-review card: who and which year, ten stat tiles, the year's
// contributions (a chart of daily counts, or GitHub's calendar), month by
// month, the repositories the commits went to and their languages. As it
// loads, the year runs once from January to December (`MOTION`), except on
// paper and on the Workbench, where nothing moves.

import { HALF, IW, kit, MOTION, PAD, SECTION } from "../svg.js";
import { THEMES } from "../theme.js";
import { compact, esc, full, plural } from "../text.js";
import { DAYS, formatDay, MONTHS } from "../time.js";

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "Mar 3" for a YYYY-MM-DD. */
const short = (day) => `${MONTHS[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}`;

export function renderYear(m, { theme = THEMES.dark, images = {}, calendar = "chart" } = {}) {
  const k = kit(theme);
  const A = theme.accent;
  const u = m.user;
  const motion = !theme.paper && !theme.bench;
  const soFar = m.finished ? "" : " so far";

  function header(y) {
    const h = 104;
    const cx = PAD + 20 + 36;
    const cy = y + h / 2;
    const tx = cx + 56;
    // The year, large on the right, and under it whether it is over.
    const right = PAD + IW - 20;
    const yearText = k.disp(String(m.year));
    const yearPx = 44;
    const yearW = k.textWidth(yearText, yearPx, 700) + theme.type.tracking * yearText.length;
    const cap = k.disp(m.finished ? "Year in review" : `So far · to ${short(m.through)}`);
    const textW = right - Math.max(yearW, k.textWidth(cap, 12, 600)) - 24 - tx;
    const name = k.shrink(k.disp(u.name || u.login), Math.max(120, textW - 8 - k.textWidth(`@${u.login}`, 13)), 20, 700, 14);
    const style = [theme.nameInk && `fill: ${theme.nameInk}`, name.px !== 20 && `font-size: ${name.px}px`].filter(Boolean).join("; ");
    const ink = `${style ? ` style="${style}"` : ""}${theme.nameGlow ? ` filter="url(#name-glow)"` : ""}`;
    const line = m.finished ? `My ${m.year} on GitHub, at a glance` : `My ${m.year} on GitHub so far, at a glance`;
    const meta = `${short(`${m.year}-01-01`)} – ${short(m.through)}, ${m.year}  ·  ${plural(m.elapsed, "day")}`;
    // A light sweeps across the year once, inside its letters.
    const yearAt = `x="${right}" y="${y + 60}" class="big disp" text-anchor="end" style="font-size: ${yearPx}px`;
    const shine = motion
      ? `
  <clipPath id="year-ink"><text ${yearAt}">${esc(yearText)}</text></clipPath>
  <g clip-path="url(#year-ink)"><rect x="${(right - yearW - 48).toFixed(1)}" y="${y + 18}" width="48" height="52" fill="url(#shine)" class="shine" style="--to: ${Math.ceil(yearW + 56)}px"/></g>`
      : "";
    return {
      h,
      svg: `
  ${k.box(PAD, y, IW, h, theme.corner, "url(#hero)", theme.headerOutline)}
  ${k.avatar("avatar", images[u.avatarUrl], cx, cy, 36, "url(#ring)", 3)}
  <text x="${tx}" y="${y + 38}"><tspan class="name disp"${ink}>${esc(name.text)}</tspan><tspan dx="8" class="login">@${esc(u.login)}</tspan></text>
  <text x="${tx}" y="${y + 60}" class="bio">${esc(k.fit(line, textW, 13))}</text>
  <text x="${tx}" y="${y + 84}" class="h-meta">${esc(k.fit(meta, textW, 11.5))}</text>
  <text ${yearAt}; fill: ${A.contributions}">${esc(yearText)}</text>${shine}
  <text x="${right}" y="${y + 84}" class="big-cap disp" text-anchor="end">${esc(cap)}</text>`,
    };
  }

  const streak = m.longest;
  const tileItems = [
    { icon: "flame", color: A.contributions, value: compact(m.total), label: "Contributions", sub: `in ${m.year}${soFar}` },
    { icon: "git-commit", color: A.orange, value: compact(m.commits), label: "Commits", sub: `in ${plural(m.contributedRepos, "repository", "repositories")}` },
    { icon: "git-pull-request", color: A.purple, value: compact(m.prs), label: "Pull requests", sub: "opened" },
    { icon: "issue-opened", color: A.green, value: compact(m.issues), label: "Issues", sub: "opened" },
    { icon: "eye", color: A.cyan, value: compact(m.reviews), label: "Reviews", sub: "of pull requests" },
    { icon: "tag", color: A.teal, value: compact(m.releases.count), label: "Releases", sub: m.releases.count ? `in ${plural(m.releases.repos, "repository", "repositories")}` : "published" },
    { icon: "repo", color: A.indigo, value: compact(m.newRepos), label: "New repos", sub: "created" },
    m.stars === null
      ? { icon: "sun", color: A.yellow, value: compact(m.busiestDay?.count ?? 0), label: "Busiest day", sub: m.busiestDay ? formatDay(m.busiestDay.day) : "none yet" }
      : { icon: "star", color: A.yellow, value: `+${compact(m.stars)}`, label: "Stars", sub: "earned" },
    { icon: "calendar", color: A.blue, value: compact(m.activeDays), label: "Active days", sub: `of ${full(m.elapsed)}` },
    { icon: "trophy", color: A.rose, value: String(streak?.days ?? 0), unit: streak?.days === 1 ? "day" : "days", label: "Longest streak", sub: streak ? `${short(streak.from)} – ${short(streak.to)}` : "none yet" },
  ];

  function contributions(y) {
    const h = 214;
    const right = m.busiestDay ? { x: PAD + IW - 18, text: `Busiest day ${short(m.busiestDay.day)} · ${full(m.busiestDay.count)}` } : undefined;
    const head = `
  ${k.panel(PAD, y, IW, h)}
  ${k.panelTitle(PAD, y, IW, "flame", A.contributions, "Contributions", right)}
  <text x="${PAD + 18}" y="${y + 52}" class="headline">${full(m.total)} contributions in ${m.year}${soFar}</text>`;
    if (calendar === "chart") return { h, svg: `${head}${k.yearChart(m.days, PAD + 18, y + 76, IW - 36, h - 76 - 38, A.contributions, { comet: motion, live: motion && !m.finished })}` };
    return { h, svg: `${head}
  ${k.contributionGrid(m.weeks, y, h, { until: m.through, ripple: motion, live: motion && !m.finished })}` };
  }

  function monthly(y) {
    const h = 176;
    const x0 = PAD + 18;
    const slot = (IW - 36) / 12;
    const barW = Math.round(slot * 0.56);
    const top = y + 62;
    const base = y + h - 34;
    const max = Math.max(1, ...m.months.map((mo) => mo.count));
    const best = m.busiestMonth?.month;
    const bars = m.months
      .map((mo, i) => {
        const bx = (x0 + i * slot + (slot - barW) / 2).toFixed(1);
        const mid = (x0 + i * slot + slot / 2).toFixed(1);
        const track = `<rect x="${bx}" y="${top}" width="${barW}" height="${base - top}" rx="${theme.cell}" fill="${theme.track}"/>`;
        const label = `<text x="${mid}" y="${base + 18}" class="axis" text-anchor="middle">${MONTHS[i]}</text>`;
        if (mo.future || !mo.count) return track + label;
        const bh = Math.max(2, (mo.count / max) * (base - top));
        // The months bounce after the year has run through the calendar.
        const grow = motion ? ` class="bounce" style="animation-delay: ${1300 + i * 90}ms"` : "";
        const bar = `<rect x="${bx}" y="${(base - bh).toFixed(1)}" width="${barW}" height="${bh.toFixed(1)}" rx="${theme.cell}" fill="${i === best ? A.orange : A.contributions}"${grow}/>`;
        const value = `<text x="${mid}" y="${(base - bh - 6).toFixed(1)}" class="count" text-anchor="middle">${compact(mo.count)}</text>`;
        return track + bar + value + label;
      })
      .join("");
    const right = m.busiestMonth ? { x: PAD + IW - 18, text: `Busiest ${MONTH_NAMES[best]} · ${full(m.busiestMonth.count)}` } : undefined;
    return {
      h,
      svg: `
  ${k.panel(PAD, y, IW, h)}
  ${k.panelTitle(PAD, y, IW, "graph", A.blue, "Month by month", right)}
  ${bars}`,
    };
  }

  // A language's place in the Languages panel: on a one-colour terminal its
  // shade, the same on a repository's dot; one not among them is Other's.
  const shade = (name) => {
    const i = m.languages.findIndex((l) => l.name === name);
    return i < 0 ? 5 : i;
  };

  function topRepos(x, y, w, h) {
    const rows = m.topRepos
      .map((r, i) => {
        const ry = y + 80 + i * 21;
        const icon = Math.min(x + w - 66, x + w - 18 - k.textWidth(full(r.commits), 12, 700) - 6 - 13);
        return `
    <circle cx="${x + 23}" cy="${ry - 4}" r="4.5" fill="${theme.hue(r.primaryLanguage?.color ?? "#6e7681", shade(r.primaryLanguage?.name))}"/>
    <text x="${x + 36}" y="${ry}" class="row">${esc(k.fit(r.label, icon - 8 - (x + 36), 12.5, 500))}</text>
    ${k.icon("git-commit", icon, ry - 11, A.orange, 13)}
    <text x="${x + w - 18}" y="${ry}" class="count" text-anchor="end">${full(r.commits)}</text>`;
      })
      .join("");
    const headline = m.topRepos.length ? `Most commits in ${m.year}${soFar}` : `No public commits in ${m.year}${soFar}`;
    return `
  ${k.panel(x, y, w, h)}
  ${k.panelTitle(x, y, w, "repo", A.orange, "Top repositories")}
  <text x="${x + 18}" y="${y + 52}" class="headline">${headline}</text>
  ${rows}`;
  }

  function languages(x, y, w, h) {
    const total = m.languages.reduce((s, l) => s + l.count, 0) || 1;
    const barX = x + 18;
    const barW = w - 36;
    const barY = y + 46;
    let cursor = barX;
    const segments = m.languages
      .map((l, i) => {
        const sw = (l.count / total) * barW;
        const seg = `<rect x="${cursor.toFixed(2)}" y="${barY}" width="${sw.toFixed(2)}" height="8" fill="${theme.hue(l.color, i)}"/>`;
        cursor += sw;
        return seg;
      })
      .join("");
    const rows = m.languages
      .map((l, i) => {
        const ry = y + 80 + i * 21;
        return `
    <circle cx="${x + 23}" cy="${ry - 4}" r="4.5" fill="${theme.hue(l.color, i)}"/>
    <text x="${x + 36}" y="${ry}" class="row">${esc(k.fit(l.name, w - 130, 12.5, 500))}</text>
    <text x="${x + w - 54}" y="${ry}" class="pct" text-anchor="end">${Math.round((l.count / total) * 100)}%</text>
    <text x="${x + w - 18}" y="${ry}" class="count" text-anchor="end">${compact(l.count)}</text>`;
      })
      .join("");
    return `
  ${k.panel(x, y, w, h)}
  ${k.panelTitle(x, y, w, "code", A.languages, "Languages", { x: x + w - 18, text: "by commits" })}
  <clipPath id="langbar"><rect x="${barX}" y="${barY}" width="${barW}" height="8" rx="4"/></clipPath>
  <g clip-path="url(#langbar)"><rect x="${barX}" y="${barY}" width="${barW}" height="8" fill="${theme.track}"/>${segments}</g>
  ${rows}`;
  }

  const contentTop = PAD + theme.topBand;
  let y = contentTop;
  const parts = [];
  const top = header(y);
  parts.push(top.svg);
  y += top.h + SECTION;
  const grid = k.tiles(tileItems, y, 5);
  parts.push(grid.svg);
  y += grid.h + SECTION;
  const cal = contributions(y);
  parts.push(cal.svg);
  y += cal.h + SECTION;
  const months = monthly(y);
  parts.push(months.svg);
  y += months.h + SECTION;
  const bottomH = 80 + (Math.max(m.topRepos.length, m.languages.length, 1) - 1) * 21 + 17;
  parts.push(topRepos(PAD, y, HALF, bottomH));
  parts.push(languages(PAD + HALF + SECTION, y, HALF, bottomH));
  y += bottomH + PAD + theme.bottomBand;

  const name = u.name || u.login;
  const busiestWeekday = m.busiestWeekday ? `, busiest on ${DAYS[m.busiestWeekday.weekday]}s` : "";
  const desc =
    `${full(m.total)} contributions in ${m.year}${soFar}: ${full(m.commits)} commits, ${full(m.prs)} pull requests, ` +
    `${full(m.releases.count)} releases${m.stars === null ? "" : `, ${full(m.stars)} stars earned`}; ` +
    `${full(m.activeDays)} active days${streak ? `, a longest streak of ${plural(streak.days, "day")}` : ""}${busiestWeekday}.`;
  const defs = `
  <linearGradient id="hero" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${theme.header[0]}"/>
    <stop offset="1" stop-color="${theme.header[1]}"/>
  </linearGradient>
  <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${theme.avatarRing[0]}"/>
    <stop offset="1" stop-color="${theme.avatarRing[1]}"/>
  </linearGradient>
  <linearGradient id="spark" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${theme.area ?? A.contributions}" stop-opacity="${theme.spark}"/>
    <stop offset="1" stop-color="${theme.area ?? A.contributions}" stop-opacity="0"/>
  </linearGradient>${
    motion
      ? `
  <linearGradient id="shine" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#fff" stop-opacity="0"/>
    <stop offset="0.5" stop-color="#fff" stop-opacity="0.7"/>
    <stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </linearGradient>`
      : ""
  }${k.tileGradients(tileItems.map((t) => t.color))}`;

  return k.frame({
    height: y,
    title: `${name}'s ${m.year} on GitHub`,
    desc,
    defs,
    css: motion ? MOTION : "",
    body: parts.join("\n"),
    contentTop,
    ledge: contentTop,
    prompt: { user: u.login, command: `glancecard year ${u.login}`, day: m.today },
  });
}
