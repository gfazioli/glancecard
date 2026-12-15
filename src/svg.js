// Drawing primitives shared by both cards, bound to a look: the frame and
// its decorations, panels and their titles, pills that flow and wrap, icons,
// the sparkline, the year chart, and the Stars panel.

import { decorate } from "./decor.js";
import { OCTICONS } from "./icons.js";
import { alpha, display, rgb, styles } from "./theme.js";
import { compact, esc, fit, full, plural, textWidth, wrap } from "./text.js";
import { addDays, daysBetween, MONTHS } from "./time.js";

export const W = 880;
export const PAD = 24;
export const IW = W - PAD * 2;
export const GAP = 12;
export const SECTION = 16;
export const HALF = (IW - SECTION) / 2;
// The credit's row, added under every card's content above its bottom band,
// and what it says: where the card was made and the address to find it.
const CREDIT = 26;
const SITE = "https://gfazioli.github.io/glancecard/";
const CREDIT_TEXT = "Created with glancecard by Undolog · gfazioli.github.io/glancecard";

/** How a year of days is drawn: a line of daily counts, or GitHub's calendar of squares. */
export const CALENDARS = ["chart", "grid"];

/** GitHub's contribution levels, the calendar's shades in order. */
const LEVELS = ["NONE", "FIRST_QUARTILE", "SECOND_QUARTILE", "THIRD_QUARTILE", "FOURTH_QUARTILE"];

/**
 * A card's motion, in CSS alone, played once as it loads: `ripple` swells a
 * week of the calendar (`.wk`, its delay in `--d`), `comet` runs a bright
 * dash along a line (`pathLength="1"`), `bounce` lifts a bar from its foot,
 * `shine` sweeps a light across a figure (as far as `--to`); and `live`, a
 * ring that keeps widening from the day the card was drawn on, for as long
 * as it is shown. Each starts and ends where the part is drawn, so a reader
 * who catches the card at any instant, in a viewer that plays nothing or
 * with less motion asked for, sees all of it.
 */
const MOTION = `
  .wk > rect { transform-box: fill-box; transform-origin: center; animation: gc-ripple 0.5s ease-in-out var(--d) both; }
  .comet { animation: gc-comet 2.6s ease-in-out 0.2s both; }
  .bounce { transform-box: fill-box; transform-origin: 50% 100%; animation: gc-bounce 0.7s ease-in-out both; }
  .shine { animation: gc-shine 1.2s ease-in-out 0.4s both; }
  .live { transform-box: fill-box; transform-origin: center; animation: gc-live 2.4s ease-out 3s infinite; }
  @keyframes gc-ripple { 0%, 100% { transform: none; } 45% { transform: scale(1.3); } }
  @keyframes gc-comet { from { stroke-dashoffset: 0.06; } to { stroke-dashoffset: -1.1; } }
  @keyframes gc-bounce { 0%, 100% { transform: none; } 50% { transform: scaleY(1.1); } }
  @keyframes gc-shine { to { transform: translateX(var(--to)); } }
  @keyframes gc-live { from { transform: scale(1); opacity: 0.9; } to { transform: scale(3.4); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .wk > rect, .comet, .bounce, .shine, .live { animation: none; } }`;

/**
 * How the stars are drawn: their running total exactly, flat between the
 * days they came on (steps), as a soft line through it (smooth), or the new
 * ones of each month or week as bars.
 */
export const STARS_CHARTS = ["steps", "smooth", "bars"];

/**
 * A value axis for counts up to `max`: a round step (1, 2 or 5 times a power
 * of ten, never under 1) and the first multiple of it at or above `max`.
 */
export function ticks(max, count = 4) {
  if (max <= 0) return { step: 1, top: 1 };
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 5, 10].map((f) => f * mag).find((s) => s >= raw));
  return { step, top: Math.ceil(max / step) * step };
}

/** A smooth path through `pts`, its control points held between `top` and `bottom`. */
function smooth(pts, top, bottom) {
  const clamp = (v) => Math.min(bottom, Math.max(top, v));
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, clamp(p1[1] + (p2[1] - p0[1]) / 6)];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, clamp(p2[1] - (p3[1] - p1[1]) / 6)];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/**
 * A path through `pts` (x increasing) that never turns back on itself: a
 * running total drawn with it rises or holds, where a smooth curve would dip
 * before a jump and overshoot after it (Steffen's monotone cubic).
 */
function monotone(pts) {
  const n = pts.length;
  const slope = (i) => (pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0] || 1);
  const tangents = pts.map((p, i) => {
    if (i === 0 || i === n - 1) return null;
    const h0 = p[0] - pts[i - 1][0];
    const h1 = pts[i + 1][0] - p[0];
    const s0 = slope(i - 1);
    const s1 = slope(i);
    const mid = (s0 * h1 + s1 * h0) / (h0 + h1 || 1);
    return (Math.sign(s0) + Math.sign(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(mid)) || 0;
  });
  // The ends lean as far as the curve next to them allows.
  if (n > 2) {
    tangents[0] = (3 * slope(0) - tangents[1]) / 2;
    tangents[n - 1] = (3 * slope(n - 2) - tangents[n - 2]) / 2;
  } else {
    tangents[0] = tangents[n - 1] = slope(0);
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const dx = (pts[i + 1][0] - pts[i][0]) / 3;
    d += ` C${(pts[i][0] + dx).toFixed(1)} ${(pts[i][1] + dx * tangents[i]).toFixed(1)} ${(pts[i + 1][0] - dx).toFixed(1)} ${(pts[i + 1][1] - dx * tangents[i + 1]).toFixed(1)} ${pts[i + 1][0].toFixed(1)} ${pts[i + 1][1].toFixed(1)}`;
  }
  return d;
}

export function kit(t) {
  const icon = (name, x, y, fill, size = 16) => {
    const paths = OCTICONS[name].map((d) => `<path d="${d}"/>`).join("");
    return `<g transform="translate(${x} ${y}) scale(${size / 16})" fill="${fill}">${paths}</g>`;
  };

  // Widths in the look's letters: a terminal's are monospaced.
  const tw = (s, size, weight = 400) => textWidth(s, size, weight, t.mono);
  const fitT = (s, max, size, weight = 400, mono = t.mono) => fit(s, max, size, weight, mono);
  const wrapT = (s, max, size, weight, lines) => wrap(s, max, size, weight, lines, t.mono);

  // ─── The Workbench's chrome: windows and bevels in its four colours ───
  //
  // Its pixels are square: frames, bevels and stripes are drawn with crisp
  // edges in the inks the screen's stylesheet names (`screen`: `px`, `hi`,
  // `lo`), and the gadgets are drawn once in its defs and placed by `use`.

  const B = t.bench;
  const BAR = 24;
  const SHADOW = 6;
  // On whole pixels, so a 2 px line stays 2 px with crisp edges.
  const snap = Math.round;

  /**
   * A box raised from the screen (pressed into it with `pressed`): white
   * light on top and left, black shade under and right. Its face is the
   * blue it sits on.
   */
  const bevel = (x, y, w, h, pressed = false) => {
    const [x0, y0, x1, y1] = [x, y, x + w, y + h].map(snap);
    const [lit, shade] = pressed ? ["lo", "hi"] : ["hi", "lo"];
    return `<path class="${lit}" d="M${x0 + 1} ${y1}V${y0 + 1}H${x1}"/><path class="${shade}" d="M${x1 - 1} ${y0 + 2}V${y1 - 1}H${x0 + 2}"/>`;
  };

  /** A window: its hard shadow, its frame, and with `bar` its orange title bar. */
  const pane = (x, y, w, h, bar, fill = B.blue) =>
    `<g class="px"><rect x="${x + SHADOW}" y="${y + SHADOW}" width="${w}" height="${h}" fill="${B.black}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${B.black}" stroke-width="2"/>${
      bar ? `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${BAR - 1}" fill="${B.orange}"/><path class="lo" d="M${x} ${y + BAR}H${x + w}"/>` : ""
    }</g>`;

  /** The depth gadget, two windows stacked, on `ground`; 22 × 24, as a title bar is tall. */
  const depthGadget = (ground) =>
    `<g stroke="${B.black}" stroke-width="2" shape-rendering="crispEdges"><rect y="3" width="22" height="18" fill="${ground}"/><rect x="4" y="6" width="9" height="7" fill="${ground}"/><rect x="9" y="11" width="9" height="7" fill="${B.white}"/></g>`;

  /** The drag bar's four pinstripes, from `x0` to `x1`. */
  const pinstripes = (x0, x1, y) => (x1 - x0 < 8 ? "" : `<path class="lo" d="${[6, 10, 14, 18].map((dy) => `M${snap(x0)} ${y + dy}H${snap(x1)}`).join("")}"/>`);

  const panel = (x, y, w, h) => (B ? pane(x, y, w, h, true) : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${t.corner}" class="panel"/>`);

  /** The hero's box (`fill`, `stroke`): on the Workbench a window with no title bar. */
  const box = (x, y, w, h, rx, fill, stroke) =>
    B ? pane(x, y, w, h, false, fill) : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}"/>`;

  /** Display text in the look's lettering. */
  const disp = (s) => display(t, s);

  // The glyph tables are the system font's; the serif and rounded faces run
  // wider, in Chrome on macOS New York by up to 9% at 26 px and SF Rounded by
  // up to 7%. A compressed look is measured at full width, since a reader
  // without a condensed face gets full-width letters.
  const wider = { serif: 1.1, rounded: 1.08 }[t.type.design] ?? 1;

  /**
   * Display text `s`, already in the look's lettering, set to fit `max` px:
   * at `size` when it can, else at the largest half pixel down to `min`, and
   * clipped there if even that is too wide. `style` sets the smaller size.
   */
  const shrink = (s, max, size, weight, min) => {
    const room = (max - t.type.tracking * Array.from(s).length) / wider;
    let px = size;
    while (px > min && tw(s, px, weight) > room) px -= 0.5;
    return { text: fitT(s, room, px, weight), px, style: px === size ? "" : ` style="font-size: ${px}px"` };
  };

  // The title's colour goes in style=, not fill=: the stylesheet's `text`
  // rule outranks a presentation attribute and would paint every title grey.
  // The caption on the right gets what the title leaves it: a terminal's
  // wide letters would run it into the title.
  const panelTitle = (x, y, w, name, color, title, right) => {
    const shown = disp(title);
    if (B) return windowTitle(x, y, w, shown, right);
    const room = right ? right.x - (x + 42) - tw(shown, 14, 700) - t.type.tracking * Array.from(shown).length - 16 : 0;
    return `
  ${icon(name, x + 18, y + 16, color)}
  <text x="${x + 42}" y="${y + 29}" class="title disp" style="fill: ${color}">${esc(shown)}</text>${
    right ? `\n  <text x="${right.x}" y="${y + 29}" class="caption" text-anchor="end">${esc(fitT(right.text, room, 12, 600))}</text>` : ""
  }`;
  };

  /**
   * A window's title bar, in black on its orange: the close gadget, the
   * title, the drag bar's pinstripes, the caption and the depth gadget. The
   * caption leaves the drag bar 24 px at least.
   */
  function windowTitle(x, y, w, shown, right) {
    const tx = x + 32;
    const titleEnd = tx + tw(shown, 14, 700) + t.type.tracking * Array.from(shown).length;
    const depthX = x + w - 28;
    const capX = depthX - 8;
    const caption = right ? fitT(right.text, capX - titleEnd - 40, 12, 600) : "";
    const dragEnd = right ? capX - tw(caption, 12, 600) - 8 : depthX - 6;
    return `
  <use href="#gadget-close" x="${x + 4}" y="${y}"/>
  <text x="${tx}" y="${y + 17}" class="title disp bar">${esc(shown)}</text>
  ${pinstripes(titleEnd + 8, dragEnd, y)}${right ? `\n  <text x="${capX}" y="${y + 17}" class="caption bar" text-anchor="end">${esc(caption)}</text>` : ""}
  <use href="#gadget-depth" x="${depthX}" y="${y}"/>`;
  }

  /** A pill tinted with `tint` (an accent), or neutral: on the Workbench raised, or pressed in when it is off. */
  function pill(x, y, { label: full, value, icon: name, color = t.text.faint, tint, fill, stroke, labelClass = "pill" }, max = Infinity) {
    const h = 22;
    const padX = 9;
    const iconW = name ? 18 : 0;
    const valueW = value ? 5 + tw(value, 11.5, 700) : 0;
    // A pill wider than its row (a long URL in a terminal's letters) is clipped to it.
    const label = fitT(full, max - padX * 2 - iconW - valueW, 11.5, value ? 400 : 600);
    const labelW = tw(label, 11.5, value ? 400 : 600);
    const w = padX * 2 + iconW + labelW + valueW;
    const bg = fill ?? (tint ? alpha(tint, t.chip.tint) : t.chip.fill);
    const line = stroke ?? (tint ? alpha(tint, t.chip.tintStroke) : t.chip.stroke);
    const svg = `
  ${B ? bevel(x, y, w, h, labelClass === "pill-off") : `<rect x="${x}" y="${y}" width="${w.toFixed(1)}" height="${h}" rx="${t.pill ?? h / 2}" fill="${bg}" stroke="${line}"/>`}
  ${name ? icon(name, x + padX - 1, y + 4, color, 14) : ""}
  <text x="${(x + padX + iconW).toFixed(1)}" y="${y + 15}" class="${value ? "pill-k" : labelClass}">${esc(label)}${
    value ? `<tspan dx="5" class="pill-v">${esc(value)}</tspan>` : ""
  }</text>`;
    return { svg, w };
  }

  /** Pills flowed left to right, wrapping within `maxW`, at most `rows` rows. */
  function flow(x, y, maxW, items, rows = Infinity, rowStep = 30) {
    let cx = x;
    let row = 0;
    const out = [];
    for (const item of items) {
      const { w } = pill(0, 0, item, maxW);
      if (cx > x && cx + w > x + maxW) {
        if (row + 1 >= rows) break;
        row += 1;
        cx = x;
      }
      out.push(pill(cx, y + row * rowStep, item, maxW).svg);
      cx += w + 8;
    }
    return { svg: out.join(""), h: (row + 1) * rowStep - (rowStep - 22) };
  }

  /** A smooth line over `values`, filled down to its baseline. */
  function sparkline(values, x, y, w, h, color) {
    const max = Math.max(1, ...values);
    const pts = values.map((v, i) => [x + (i * w) / (values.length - 1), y + h - (v / max) * (h - 4)]);
    const d = smooth(pts, y, y + h);
    return `
  <path d="${d} L${x + w} ${y + h} L${x} ${y + h} Z" fill="url(#spark)"/>
  <path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  /**
   * A year of `days` ({ day, count }, oldest first) as a smooth line over its
   * area: the counts on a left axis with a rule at every step, and each month
   * named over its days, from a dashed rule at its first. The plot fills
   * x…x+w and y…y+h; the month names hang 18 px below it. With `motion` a
   * bright dash runs along the line once, and with `live` its last day is a
   * dot with a ring widening from it (`MOTION`).
   */
  function yearChart(days, x, y, w, h, color, { motion = false, live = false } = {}) {
    const { step, top } = ticks(Math.max(0, ...days.map((d) => d.count)));
    const values = Array.from({ length: top / step + 1 }, (_, i) => i * step);
    const labelW = Math.max(...values.map((v) => tw(compact(v), 10))) + 8;
    const px = x + labelW;
    const pw = w - labelW;
    const at = (i) => px + (i * pw) / Math.max(1, days.length - 1);
    const level = (v) => y + h - (v / top) * h;

    const rules = values
      .map((v) => {
        const ry = level(v).toFixed(1);
        return `<line x1="${px}" y1="${ry}" x2="${x + w}" y2="${ry}" stroke="${t.track}"/><text x="${px - 8}" y="${(level(v) + 3.5).toFixed(1)}" class="axis" text-anchor="end">${compact(v)}</text>`;
      })
      .join("");

    // A month is named in the middle of its days, when they leave room for
    // its name: the first, partial month of the year usually does not.
    const firsts = days.flatMap((d, i) => (d.day.endsWith("-01") ? [i] : []));
    const months = firsts
      .map((i, n) => {
        const from = at(i);
        const to = at(firsts[n + 1] ?? days.length - 1);
        const name = MONTHS[Number(days[i].day.slice(5, 7)) - 1];
        const rule = i > 0 ? `<line x1="${from.toFixed(1)}" y1="${y}" x2="${from.toFixed(1)}" y2="${y + h}" stroke="${t.track}" stroke-dasharray="2 3"/>` : "";
        const label = to - from >= tw(name, 10) + 4 ? `<text x="${((from + to) / 2).toFixed(1)}" y="${y + h + 18}" class="axis" text-anchor="middle">${name}</text>` : "";
        return rule + label;
      })
      .join("");

    const d = smooth(
      days.map((day, i) => [at(i), level(day.count)]),
      y,
      y + h,
    );
    return `
  ${rules}${months}
  <path d="${d} L${at(days.length - 1).toFixed(1)} ${y + h} L${px} ${y + h} Z" fill="url(#spark)"/>
  <path d="${d}" class="chart-line" fill="none" stroke="${color}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>${
    motion ? `\n  <path d="${d}" class="comet" pathLength="1" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-dasharray="0.06 2" stroke-dashoffset="0.06"/>` : ""
  }${live ? liveDot(at(days.length - 1), level(days.at(-1).count), color) : ""}`;
  }

  /**
   * GitHub's calendar of squares for `weeks` (a contributionCalendar's), in a
   * full-width panel at `y` that is `h` tall: the month names over it, Mon,
   * Wed and Fri beside it, the Less–More legend in its bottom right. Days
   * after `until` are left out; with `motion` the weeks swell one after the
   * other, January to December, and with `live` a ring widens from `until`'s
   * square (`MOTION`).
   */
  function contributionGrid(weeks, y, h, { until = null, motion = false, live = false } = {}) {
    const step = 14;
    const cell = 11;
    const gridW = weeks.length * step - (step - cell);
    const labelW = 30;
    const gx = PAD + (IW - gridW - labelW) / 2 + labelW;
    const gy = y + 82;
    const levels = t.levels;
    const fillOf = (level) => levels[Math.max(0, LEVELS.indexOf(level))];
    const cells = weeks
      .map((week, wi) => {
        const days = week.contributionDays
          .filter((d) => !until || d.date <= until)
          .map((d) => `<rect x="${gx + wi * step}" y="${gy + d.weekday * step}" width="${cell}" height="${cell}" rx="${t.cell}" fill="${fillOf(d.contributionLevel)}"/>`)
          .join("");
        return motion && days ? `<g class="wk" style="--d: ${wi * 28}ms">${days}</g>` : days;
      })
      .join("");
    const wi = weeks.findIndex((w) => w.contributionDays.some((d) => d.date === until));
    const last = wi < 0 ? null : weeks[wi].contributionDays.find((d) => d.date === until);
    const ring = live && last ? liveDot(gx + wi * step + cell / 2, gy + last.weekday * step + cell / 2, t.accent.contributions, false) : "";

    // A month label sits over the first week that starts in that month; labels
    // closer than three weeks apart would overlap, so the earlier one is dropped.
    const marks = [];
    weeks.forEach((week, wi) => {
      const mo = Number(week.contributionDays[0].date.slice(5, 7)) - 1;
      const prev = wi > 0 ? Number(weeks[wi - 1].contributionDays[0].date.slice(5, 7)) - 1 : -1;
      if (mo !== prev) marks.push({ wi, mo });
    });
    const months = marks
      .filter((mk, i) => !(marks[i + 1] && marks[i + 1].wi - mk.wi < 3))
      .map((mk) => `<text x="${gx + mk.wi * step}" y="${gy - 8}" class="axis">${MONTHS[mk.mo]}</text>`)
      .join("");
    const days = [
      [1, "Mon"],
      [3, "Wed"],
      [5, "Fri"],
    ]
      .map(([row, n]) => `<text x="${gx - 8}" y="${gy + row * step + 9}" class="axis" text-anchor="end">${n}</text>`)
      .join("");
    const lx = gx + gridW - levels.length * step - 30;
    const legend = `
  <text x="${lx - 8}" y="${y + h - 18}" class="axis" text-anchor="end">Less</text>
  ${levels.map((f, i) => `<rect x="${lx + i * step}" y="${y + h - 27}" width="${cell}" height="${cell}" rx="${t.cell}" fill="${f}"/>`).join("")}
  <text x="${lx + levels.length * step + 5}" y="${y + h - 18}" class="axis">More</text>`;
    return `${months}${days}${cells}${ring}${legend}`;
  }

  /** The `live` ring at cx, cy, around a dot of its own unless `dot` is false. */
  const liveDot = (cx, cy, color, dot = true) => {
    const at = `cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}"`;
    return `${dot ? `\n  <circle ${at} r="3.5" fill="${color}"/>` : ""}\n  <circle ${at} r="5" class="live" fill="none" stroke="${color}" stroke-width="1.5"/>`;
  };

  /**
   * A running total over time (`points` of { day, total }, oldest first),
   * drawn as `chart` (STARS_CHARTS): a rising line over its area, filled
   * with `fill`, or the new stars of each month (each week, under half a
   * year) as bars on their own axis. The values sit on a left axis, and the
   * years are named over their days (the months, under two years), from a
   * dashed rule at their first day. At most one point per 4 px is drawn.
   * The plot fills x…x+w and y…y+h; the names hang 18 px below it.
   */
  function growthChart(points, x, y, w, h, color, fill, chart = "steps") {
    const start = points[0].day;
    const last = points.at(-1).day;
    const span = Math.max(1, daysBetween(start, last));
    // The running total at the end of `day`: the points hold flat between them.
    const totalAt = (day) => {
      let v = 0;
      for (const p of points) {
        if (p.day > day) break;
        v = p.total;
      }
      return v;
    };
    // Months over half a year, weeks under it: the bars' bins, and the smooth line's samples.
    const bins = [];
    if (span > 180) {
      for (let d = `${start.slice(0, 7)}-01`; d <= last; ) {
        const [yr, mo] = d.split("-").map(Number);
        const next = `${mo === 12 ? yr + 1 : yr}-${String((mo % 12) + 1).padStart(2, "0")}-01`;
        bins.push({ from: d < start ? start : d, to: next > last ? last : addDays(next, -1) });
        d = next;
      }
    } else {
      for (let d = start; d <= last; d = addDays(d, 7)) bins.push({ from: d, to: addDays(d, 6) > last ? last : addDays(d, 6) });
    }
    const counts = bins.map((b) => totalAt(b.to) - totalAt(addDays(b.from, -1)));

    const { step, top } = ticks(chart === "bars" ? Math.max(0, ...counts) : points.at(-1).total);
    const values = Array.from({ length: top / step + 1 }, (_, i) => i * step);
    const labelW = Math.max(...values.map((v) => tw(compact(v), 10))) + 8;
    const px = x + labelW;
    const pw = w - labelW;
    const at = (day) => px + (daysBetween(start, day) / span) * pw;
    const level = (v) => y + h - (v / top) * h;

    const rules = values
      .map((v) => {
        const ry = level(v).toFixed(1);
        return `<line x1="${px}" y1="${ry}" x2="${x + w}" y2="${ry}" stroke="${t.track}"/><text x="${px - 8}" y="${(level(v) + 3.5).toFixed(1)}" class="axis" text-anchor="end">${compact(v)}</text>`;
      })
      .join("");

    // Each period is named in the middle of its days, when they leave room
    // for its name.
    const years = span >= 730;
    const firsts = [];
    for (let d = start; d <= last; ) {
      const [yr, mo] = d.split("-").map(Number);
      const next = years ? `${yr + 1}-01-01` : `${mo === 12 ? yr + 1 : yr}-${String((mo % 12) + 1).padStart(2, "0")}-01`;
      firsts.push({ day: d, name: years ? String(yr) : MONTHS[mo - 1] });
      d = next;
    }
    const end = px + pw;
    const periods = firsts
      .map((f, n) => {
        const from = at(f.day);
        const to = n + 1 < firsts.length ? at(firsts[n + 1].day) : end;
        const rule = n > 0 ? `<line x1="${from.toFixed(1)}" y1="${y}" x2="${from.toFixed(1)}" y2="${y + h}" stroke="${t.track}" stroke-dasharray="2 3"/>` : "";
        const label = to - from >= tw(f.name, 10) + 4 ? `<text x="${((from + to) / 2).toFixed(1)}" y="${y + h + 18}" class="axis" text-anchor="middle">${f.name}</text>` : "";
        return rule + label;
      })
      .join("");

    if (chart === "bars") {
      const bars = bins
        .map((b, i) => {
          if (!counts[i]) return "";
          // The last bin ends a day past the plot's last day: held to its edge.
          const bx = at(b.from);
          const bw = Math.max(1.5, Math.min(at(addDays(b.to, 1)), end) - bx - 1.5);
          const bh = Math.max(1.5, (counts[i] / top) * h);
          return `<rect x="${bx.toFixed(1)}" y="${(y + h - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="${Math.min(2, bw / 2).toFixed(1)}" fill="${color}"/>`;
        })
        .join("");
      return `
  ${rules}${periods}
  <text x="${px}" y="${y - 10}" class="axis">stars a ${span > 180 ? "month" : "week"}</text>
  <g class="growth-bars">${bars}</g>`;
    }

    // steps: every point, flat between starred days; smooth: the total at
    // about 48 even steps across the history, so even a sparse one bends
    // instead of stepping. Points beyond one per 4 px are folded into the
    // last of their group, the running total at its end.
    let source = points;
    if (chart === "smooth") {
      const every = Math.max(7, Math.ceil(span / 48));
      source = [{ day: start, total: 0 }];
      for (let d = addDays(start, every); d < last; d = addDays(d, every)) source.push({ day: d, total: totalAt(d) });
      source.push({ day: last, total: totalAt(last) });
    }
    const group = Math.max(1, Math.ceil(source.length / Math.floor(pw / 4)));
    const kept = source.filter((_, i) => i === 0 || i === source.length - 1 || i % group === 0);
    const d = monotone(kept.map((p) => [at(p.day), level(p.total)]));
    return `
  ${rules}${periods}
  <path d="${d} L${end.toFixed(1)} ${y + h} L${px} ${y + h} Z" fill="url(#${fill})"/>
  <path d="${d}" class="growth-line" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  /**
   * The Stars panel at `y`, across the card: the running total of `s` (a star
   * history) under the `count` stars it ends at, with the stars of the last
   * 30 days, of the last year once the history is a year old (younger, it
   * would repeat the total), and of the best week; or a line saying why
   * there is none, drawn as `chart` (STARS_CHARTS). Its line is filled with
   * `starsFill`.
   */
  function starsPanel(s, count, y, today, chart = "steps") {
    const A = t.accent;
    const month = (day) => `${MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`;
    const head = (h) => `
  ${panel(PAD, y, IW, h)}
  ${panelTitle(PAD, y, IW, "star", A.yellow, "Stars", { x: PAD + IW - 18, text: `${plural(count, "star")}${s?.first ? ` since ${month(s.first)}` : ""}` })}`;
    if (!s?.total) {
      const h = 96;
      return { h, svg: `${head(h)}
  <text x="${PAD + 18}" y="${y + 70}" class="excerpt">${s ? "No stars yet." : "GitHub returned no star history."}</text>` };
    }
    const chips = flow(PAD + 18, y + 44, IW - 36, [
      { label: "Last 30 days", value: `+${full(s.last30)}`, icon: "star", color: A.yellow },
      ...(daysBetween(s.points[0].day, today) >= 365 ? [{ label: "Last year", value: `+${full(s.lastYear)}`, icon: "calendar", color: A.blue }] : []),
      { label: "Best week", value: `+${full(s.best.count)} · ${month(s.best.day)}`, icon: "trophy", color: A.orange },
    ]);
    const h = 232;
    return { h, svg: `${head(h)}
  ${chips.svg}${growthChart(s.points, PAD + 18, y + 92, IW - 36, 102, A.yellow, "stars-fill", chart)}` };
  }

  /** The gradient under the Stars panel's line, for a history that draws one. */
  const starsFill = (s, chart = "steps") =>
    s?.total && chart !== "bars"
      ? `
  <linearGradient id="stars-fill" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${t.area ?? t.accent.yellow}" stop-opacity="${t.spark}"/>
    <stop offset="1" stop-color="${t.area ?? t.accent.yellow}" stop-opacity="0"/>
  </linearGradient>`
      : "";

  /** A round avatar, or a disc when the image could not be fetched. */
  function avatar(id, data, cx, cy, r, ring, ringWidth = 1) {
    const face = data
      ? `<clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><image href="${data}" x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" clip-path="url(#${id})" preserveAspectRatio="xMidYMid slice"/>`
      : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${t.placeholder}"/>`;
    // On a terminal the photograph is drawn in the look's own ink.
    const shown = data && (t.crt || t.paper || B) ? `<g filter="url(#photo)">${face}</g>` : face;
    return `${shown}
    <circle cx="${cx}" cy="${cy}" r="${r + ringWidth / 2}" fill="none" stroke="${ring}" stroke-width="${ringWidth}"/>`;
  }

  // ─── The terminal looks: a tube, or a sheet off a line printer ───

  const BEZEL = 9;
  const n3 = (v) => Number(v.toFixed(3));

  /**
   * The prompt a terminal look writes above the card and again under it, and
   * the cursor after that one, drawn apart from the glowing body: a blink
   * inside the bloom would blur the whole card again twice a second.
   */
  function promptLines(height, prompt) {
    const who = t.monochrome
      ? `<tspan style="fill: ${t.text.strong}">${esc(prompt.user)}@github</tspan>:~$ `
      : `<tspan style="fill: ${t.accent.green}">${esc(prompt.user)}@github</tspan><tspan style="fill: ${t.accent.blue}">:~</tspan>$ `;
    const end = height - PAD - 8;
    // A long login or repository name is clipped at the glass's edge.
    const command = fitT(prompt.command, IW - tw(`${prompt.user}@github:~$ `, 12.5), 12.5);
    return {
      top: `<text x="${PAD}" y="${PAD + 12}" class="prompt">${who}${esc(command)}</text>`,
      bottom: `<text x="${PAD}" y="${end}" class="prompt">${who}</text>`,
      cursor: `<rect class="cursor" x="${(PAD + tw(`${prompt.user}@github:~$ `, 12.5)).toFixed(1)}" y="${end - 11}" width="7.5" height="14" fill="${t.text.base}" filter="url(#cursor-glow)"/>`,
    };
  }

  // A photograph's filters: its light as grey, and a table for each channel.
  const GREY = `<feColorMatrix type="matrix" values="${"0.2126 0.7152 0.0722 0 0 ".repeat(3)}0 0 0 1 0"/>`;
  const transfer = (r, g = r, b = r) =>
    `<feComponentTransfer><feFuncR type="discrete" tableValues="${r}"/><feFuncG type="discrete" tableValues="${g}"/><feFuncB type="discrete" tableValues="${b}"/></feComponentTransfer>`;
  const photo = (steps) => `<filter id="photo" color-interpolation-filters="sRGB">${steps}</filter>`;

  /**
   * A photograph in the look's own ink: grey, in five levels, tinted with
   * the phosphor; on paper, from the ink to the paper. A colour tube keeps
   * its colours, four levels a channel.
   */
  function photoFilter(colour, from, to) {
    const posterize = transfer(colour ? "0 0.34 0.67 1" : "0 0.25 0.5 0.75 1");
    if (colour) return photo(posterize);
    const [a, b] = [from, to].map((c) => rgb(c).map((v) => v / 255));
    const tint = [0, 1, 2].map((c) => [0, 1, 2].map((k) => (k === c ? n3(b[c] - a[c]) : 0)).join(" ") + ` 0 ${n3(a[c])}`).join(" ");
    return photo(`${GREY}${posterize}<feColorMatrix type="matrix" values="${tint} 0 0 0 1 0"/>`);
  }

  /** A photograph in the Workbench's four colours, by its light: black, blue, orange, white. */
  function benchPhoto() {
    const four = [B.black, B.blue, B.orange, B.white].map(rgb);
    return photo(GREY + transfer(...[0, 1, 2].map((c) => four.map((v) => n3(v[c] / 255)).join(" "))));
  }

  // Copper bars, as the demos ran them down the screen: each lit from a dark
  // edge to white in its middle.
  const COPPER = [
    ["#5C1A00", "#FF9F43"],
    ["#4A0A55", "#FF6EC7"],
    ["#05265E", "#6EE7FF"],
    ["#0B4A16", "#9BFF7A"],
  ];

  /**
   * A Workbench screen: its blue, the white screen bar along the top with
   * the program's title and the depth gadget, copper bars on black along
   * the bottom, and a black edge all round, which a white bar on a white
   * page would otherwise lack.
   */
  function screen(height, prompt) {
    const bar = 22;
    const strip = height - 30;
    const title = prompt ? `<text x="10" y="16" class="prompt">${esc(fitT(prompt.command, W - 10 - 44, 12.5))}</text>` : "";
    const gradients = COPPER.map(
      ([edge, lit], i) =>
        `\n  <linearGradient id="copper-${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${edge}"/><stop offset="0.3" stop-color="${lit}"/><stop offset="0.5" stop-color="#FFFFFF"/><stop offset="0.7" stop-color="${lit}"/><stop offset="1" stop-color="${edge}"/></linearGradient>`,
    );
    const coppers = COPPER.map((_, i) => `<rect y="${strip + 2 + i * 7}" width="${W}" height="6" fill="url(#copper-${i})"/>`);
    return {
      css: `
  .prompt { font-size: 12.5px; fill: ${B.blue}; }
  .px { shape-rendering: crispEdges; }
  .hi, .lo { fill: none; stroke-width: 2px; shape-rendering: crispEdges; }
  .hi { stroke: ${B.white}; }
  .lo { stroke: ${B.black}; }
  .bar { fill: ${B.black}; }`,
      defs: `${gradients.join("")}
  <g id="gadget-close" stroke="${B.black}" stroke-width="2" shape-rendering="crispEdges"><rect y="3" width="20" height="18" fill="${B.orange}"/><rect x="6" y="8" width="8" height="8" fill="${B.white}"/></g>
  <g id="gadget-depth">${depthGadget(B.orange)}</g>
  ${benchPhoto()}`,
      ground: `<g clip-path="url(#card)">
<rect width="${W}" height="${height}" fill="url(#bg)"/>
<g aria-hidden="true">
<g class="px"><rect width="${W}" height="${bar}" fill="${B.white}"/><rect y="${bar}" width="${W}" height="2" fill="${B.black}"/><rect y="${strip}" width="${W}" height="30" fill="${B.black}"/></g>
<g transform="translate(${W - 30} -2)">${depthGadget(B.white)}</g>
${coppers.join("")}
<rect class="px" x="1" y="1" width="${W - 2}" height="${height - 2}" rx="3" fill="none" stroke="${B.black}" stroke-width="2"/>
</g>
${title}
</g>`,
    };
  }

  /** A 1970s–80s monitor: a bezel, and the card on its glass, glowing, behind scanlines. */
  function tube(height, prompt, lit) {
    const colour = !t.monochrome;
    const p = t.text.base;
    const [sx, sy, sw, sh] = [BEZEL, BEZEL, W - BEZEL * 2, height - BEZEL * 2];
    const glass = `x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="14"`;
    // A colour tube's three guns never quite meet: red a little right, blue a little left.
    const guns = colour
      ? `
    <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="red"/>
    <feOffset in="red" dx="0.6" result="red-off"/>
    <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="green"/>
    <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="blue"/>
    <feOffset in="blue" dx="-0.6" result="blue-off"/>
    <feBlend in="red-off" in2="green" mode="screen" result="red-green"/>
    <feBlend in="red-green" in2="blue-off" mode="screen" result="beam"/>`
      : "";
    const beam = colour ? "beam" : "SourceGraphic";
    const lines = prompt ? promptLines(height, prompt) : { top: "", bottom: "", cursor: "" };
    return {
      css: `
  .prompt { font-size: 12.5px; }
  /* Under five seconds, once (WCAG 2.2.2): a card shown as an image cannot be paused. */
  .roll { animation: roll 4.5s linear 1; }
  .cursor { animation: blink 1.06s steps(1) 4; }
  @keyframes roll { to { transform: translateY(${height + 160}px); } }
  @keyframes blink { 50% { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .roll, .cursor { animation: none; } }`,
      defs: `
  <clipPath id="glass"><rect ${glass}/></clipPath>
  <linearGradient id="bezel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#36332E"/><stop offset="1" stop-color="#1A1917"/></linearGradient>
  <filter id="bloom" x="-3%" y="-3%" width="106%" height="106%" color-interpolation-filters="sRGB">${guns}
    <feGaussianBlur in="${beam}" stdDeviation="1.5" result="near"/>
    <feGaussianBlur in="${beam}" stdDeviation="7" result="far"/>
    <feComponentTransfer in="far" result="haze"><feFuncA type="linear" slope="0.55"/></feComponentTransfer>
    <feMerge><feMergeNode in="haze"/><feMergeNode in="near"/><feMergeNode in="${beam}"/></feMerge>
  </filter>
  <linearGradient id="scanline" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="0.5" stop-color="#000" stop-opacity="0.55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
  <pattern id="scan" width="8" height="3" patternUnits="userSpaceOnUse"><rect width="8" height="3" fill="url(#scanline)"/></pattern>
  <linearGradient id="roll" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p}" stop-opacity="0"/><stop offset="0.6" stop-color="${p}" stop-opacity="0.06"/><stop offset="1" stop-color="${p}" stop-opacity="0"/></linearGradient>
  <radialGradient id="vignette" cx="0.5" cy="0.5" r="0.72"><stop offset="0.66" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.5"/></radialGradient>
  <linearGradient id="glare" x1="0" y1="0" x2="0.5" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.06"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.015"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <filter id="edge" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="8"/></filter>
  <filter id="cursor-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="1.5" result="near"/><feMerge><feMergeNode in="near"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  ${photoFilter(colour, "#000000", p)}`,
      ground: `<g clip-path="url(#card)">
<rect width="${W}" height="${height}" fill="url(#bezel)"/>
<rect x="${sx - 2}" y="${sy - 2}" width="${sw + 4}" height="${sh + 4}" rx="16" fill="#050505"/>
<g clip-path="url(#glass)"><rect ${glass} fill="url(#bg)"/>
${lit}</g>
</g>
<rect x="0.5" y="0.5" width="${W - 1}" height="${height - 1}" rx="17.5" fill="none" stroke="rgba(255,255,255,0.1)"/>`,
      body: (body) => `<g filter="url(#bloom)">${lines.top}
${body}
${lines.bottom}</g>`,
      over: `
<g clip-path="url(#glass)" aria-hidden="true">${lines.cursor}
<rect ${glass} fill="url(#scan)"/>
<rect class="roll" x="${sx}" y="-160" width="${sw}" height="160" fill="url(#roll)"/>
<rect ${glass} fill="url(#vignette)"/>
<rect ${glass} fill="none" stroke="#000" stroke-opacity="0.65" stroke-width="16" filter="url(#edge)"/>
<path d="M${sx} ${sy}H${sx + sw}V${sy + 150}Q${W * 0.55} ${sy + 110} ${sx} ${sy + 250}Z" fill="url(#glare)"/>
</g>
<circle cx="${W - 34}" cy="${height - 4.5}" r="4" fill="${p}" opacity="0.25"/><circle cx="${W - 34}" cy="${height - 4.5}" r="1.6" fill="${p}"/>`,
    };
  }

  /** Fanfold paper off a line printer: bars, tractor holes, perforations, the ink struck in dots. */
  function sheet(height, prompt) {
    const ink = t.text.base;
    const paper = t.canvas[1];
    const bar = t.paper.bar;
    const edge = 20;
    let head = "";
    if (prompt) {
      // The heading leaves the date and the page their room: it is cut to
      // the characters that fit, each as wide as the next and 0.4 px apart.
      const meta = `${prompt.day}  PAGE 001`;
      const cell = tw("M", 12.5, 600) + 0.4;
      const fits = Math.floor((IW - 12 - 24) / cell) - Array.from(`*** ***${meta}`).length - 1;
      const chars = Array.from(prompt.command.toUpperCase());
      const command = chars.length <= fits ? chars.join("") : `${chars.slice(0, Math.max(1, fits - 1)).join("")}…`;
      head = `<text x="${PAD + 6}" y="${PAD + 12}" class="prompt">${esc(`*** ${command} ***`)}</text><text x="${W - PAD - 6}" y="${PAD + 12}" class="prompt" text-anchor="end">${esc(meta)}</text>`;
    }
    const foot = `<text x="${W / 2}" y="${height - PAD - 8}" class="prompt" text-anchor="middle">*** END OF LISTING ***</text>`;
    return {
      css: `
  .prompt { font-size: 12.5px; font-weight: 600; letter-spacing: 0.4px; }`,
      defs: `
  <pattern id="hole" width="${W}" height="24" patternUnits="userSpaceOnUse"><circle cx="10" cy="12" r="3.6"/><circle cx="${W - 10}" cy="12" r="3.6"/></pattern>
  <mask id="holes"><rect width="${W}" height="${height}" fill="#fff"/><rect width="${W}" height="${height}" fill="url(#hole)"/></mask>
  ${bar ? `<pattern id="bars" width="${W}" height="48" patternUnits="userSpaceOnUse"><rect width="${W}" height="24" fill="${bar}"/></pattern>` : ""}
  <filter id="ink" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="1" seed="7" result="noise"/>
    <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1.4 1.8" result="dots"/>
    <feComposite in="SourceGraphic" in2="dots" operator="in" result="struck"/>
    <feGaussianBlur in="struck" stdDeviation="0.25"/>
  </filter>
  ${photoFilter(!t.monochrome, ink, paper)}`,
      ground: `<g clip-path="url(#card)" mask="url(#holes)">
<rect width="${W}" height="${height}" fill="url(#bg)"/>
${bar ? `<rect x="${edge}" y="0" width="${W - edge * 2}" height="${height}" fill="url(#bars)"/>` : ""}
<path d="M${edge} 0V${height}M${W - edge} 0V${height}" stroke="${ink}" stroke-opacity="0.22" stroke-dasharray="2 3"/>
<rect x="0.5" y="0.5" width="${W - 1}" height="${height - 1}" rx="3.5" fill="none" stroke="rgba(0,0,0,0.14)"/>
</g>`,
      body: (body) => `<g filter="url(#ink)">${head}
${body}
${foot}</g>`,
      over: "",
    };
  }

  /**
   * The whole document: the look's ground and glows, the decorations behind,
   * the frame, `body`, then the decorations in front. `contentTop` is where
   * the content starts, `ledge` the first panel's top edge. A terminal look
   * writes `prompt` ({ user, command, day }) above and below the card.
   *
   * `content` is the height the card's content needs, its bottom margin and
   * band included; the credit's row is added here, right-aligned under the
   * last panel, so the bottom band's decorations keep their room. GitHub
   * shows a README's SVG as an image, where the link is inert: the address
   * is written out to be read.
   */
  function frame({ height: content, title, desc, defs = "", motion = false, body, contentTop = PAD, ledge = PAD, prompt = null }) {
    const height = content + CREDIT;
    const credit = `
  <a href="${SITE}"><text x="${W - PAD - 2}" y="${content - PAD - t.bottomBand + CREDIT - 6}" class="credit" text-anchor="end">${CREDIT_TEXT}</text></a>`;
    const decor = decorate(t.name, { width: W, height, contentTop, ledge });
    const glows = t.glows
      .map(
        ([color, opacity, x, y, r], i) => `
  <radialGradient id="glow-${i}" gradientUnits="userSpaceOnUse" cx="${(x * W).toFixed(1)}" cy="${(y * height).toFixed(1)}" r="${r}">
    <stop offset="0" stop-color="${color}" stop-opacity="${opacity}"/>
    <stop offset="1" stop-color="${color}" stop-opacity="0"/>
  </radialGradient>`,
      )
      .join("");
    const lit = t.glows.map((_, i) => `<rect width="${W}" height="${height}" rx="18" fill="url(#glow-${i})"/>`).join("\n");
    const nameGlow = t.nameGlow
      ? `
  <filter id="name-glow" x="-20%" y="-60%" width="140%" height="220%">
    <feGaussianBlur in="SourceAlpha" stdDeviation="5" result="blur"/>
    <feFlood flood-color="${t.nameGlow}" flood-opacity="0.85"/>
    <feComposite in2="blur" operator="in"/>
    <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>`
      : "";
    const term = t.crt ? tube(height, prompt, lit) : t.paper ? sheet(height, prompt) : B ? screen(height, prompt) : null;
    const layers = { css: "", defs: "", body: (b) => b, over: "", ...term };
    const ground = term
      ? term.ground
      : `<g clip-path="url(#card)">
<rect width="${W}" height="${height}" fill="url(#bg)"/>
${lit}${decor.behind ? `\n<g aria-hidden="true">${decor.behind}</g>` : ""}
</g>
<rect x="0.5" y="0.5" width="${W - 1}" height="${height - 1}" rx="17.5" fill="none" stroke="${t.frame}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${height}" viewBox="0 0 ${W} ${height}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title>
<desc id="d">${esc(desc)}</desc>
<style>${styles(t)}${layers.css}${motion && !t.still ? MOTION : ""}
</style>
<defs>
  <clipPath id="card"><rect width="${W}" height="${height}" rx="${t.paper || B ? 4 : 18}"/></clipPath>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${t.canvas[0]}"/>
    <stop offset="0.5" stop-color="${t.canvas[1]}"/>
    <stop offset="1" stop-color="${t.canvas[2]}"/>
  </linearGradient>${glows}${nameGlow}${decor.defs ? `\n  ${decor.defs}` : ""}${layers.defs}${defs}
</defs>
${ground}
${layers.body(body + credit)}${decor.front ? `\n<g clip-path="url(#card)" aria-hidden="true">${decor.front}</g>` : ""}${layers.over}
</svg>
`;
  }

  /** A person's card's gradients: its header's, the avatar's ring, and the area under a chart's line. */
  const portraitDefs = () => `
  <linearGradient id="hero" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${t.header[0]}"/>
    <stop offset="1" stop-color="${t.header[1]}"/>
  </linearGradient>
  <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${t.avatarRing[0]}"/>
    <stop offset="1" stop-color="${t.avatarRing[1]}"/>
  </linearGradient>
  <linearGradient id="spark" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${t.area ?? t.accent.contributions}" stop-opacity="${t.spark}"/>
    <stop offset="1" stop-color="${t.area ?? t.accent.contributions}" stop-opacity="0"/>
  </linearGradient>`;

  /**
   * The Languages panel: a bar of their shares, then a row each with its
   * share and its `count`, as `value` writes it; `right` is the title's caption.
   */
  function languagesPanel(x, y, w, h, languages, { right, value = String } = {}) {
    const total = languages.reduce((s, l) => s + l.count, 0) || 1;
    const barX = x + 18;
    const barW = w - 36;
    const barY = y + 46;
    let cursor = barX;
    const segments = languages
      .map((l, i) => {
        const sw = (l.count / total) * barW;
        const seg = `<rect x="${cursor.toFixed(2)}" y="${barY}" width="${sw.toFixed(2)}" height="8" fill="${t.hue(l.color, i)}"/>`;
        cursor += sw;
        return seg;
      })
      .join("");
    const rows = languages
      .map((l, i) => {
        const ry = y + 80 + i * 21;
        return `
    <circle cx="${x + 23}" cy="${ry - 4}" r="4.5" fill="${t.hue(l.color, i)}"/>
    <text x="${x + 36}" y="${ry}" class="row">${esc(fitT(l.name, w - 130, 12.5, 500))}</text>
    <text x="${x + w - 54}" y="${ry}" class="pct" text-anchor="end">${Math.round((l.count / total) * 100)}%</text>
    <text x="${x + w - 18}" y="${ry}" class="count" text-anchor="end">${value(l.count)}</text>`;
      })
      .join("");
    return `
  ${panel(x, y, w, h)}
  ${panelTitle(x, y, w, "code", t.accent.languages, "Languages", right && { x: x + w - 18, text: right })}
  <clipPath id="langbar"><rect x="${barX}" y="${barY}" width="${barW}" height="8" rx="4"/></clipPath>
  <g clip-path="url(#langbar)"><rect x="${barX}" y="${barY}" width="${barW}" height="8" fill="${t.track}"/>${segments}</g>
  ${rows}`;
  }

  /** Diagonal gradients for stat tiles, one per accent; the Workbench's are bevelled instead. */
  const tileGradients = (colors) =>
    B ? "" : colors
      .map(
        (c, i) => `
  <linearGradient id="tile-${i}" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${c}" stop-opacity="${t.tile.from}"/>
    <stop offset="1" stop-color="${c}" stop-opacity="${t.tile.to}"/>
  </linearGradient>`,
      )
      .join("");

  /** Stat tiles in rows of `cols`: icon, big value (with an optional unit), label, sub-line. */
  function tiles(items, y, cols) {
    const w = (IW - GAP * (cols - 1)) / cols;
    const h = 98;
    const svg = items
      .map((item, i) => {
        const x = (PAD + (i % cols) * (w + GAP)).toFixed(1);
        const ty = y + Math.floor(i / cols) * (h + GAP);
        const tx = (Number(x) + 14).toFixed(1);
        // A figure or a label too wide for the tile is set smaller before it
        // is clipped: a licence such as PostgreSQL, Bridge's capitals.
        const room = w - 28;
        const unitW = item.unit ? 4 + tw(item.unit, 14, 600) : 0;
        const value = shrink(String(item.value), room - unitW, 26, 700, 14);
        const label = shrink(disp(item.label), room, 12, 600, 9.5);
        return `
  <g>
    ${B ? bevel(Number(x), ty, w, h) : `<rect x="${x}" y="${ty}" width="${w.toFixed(1)}" height="${h}" rx="${t.corner}" fill="url(#tile-${i})" stroke="${alpha(item.color, t.tile.stroke)}"/>`}
    ${icon(item.icon, Number(tx), ty + 14, item.color)}
    <text x="${tx}" y="${ty + 60}" class="value disp"${value.style}>${esc(value.text)}${item.unit ? `<tspan dx="4" class="unit">${item.unit}</tspan>` : ""}</text>
    <text x="${tx}" y="${ty + 78}" class="label disp"${label.style}>${esc(label.text)}</text>
    <text x="${tx}" y="${ty + 91}" class="sub">${esc(fitT(item.sub, room, 10.5))}</text>
  </g>`;
      })
      .join("");
    return { svg, h: Math.ceil(items.length / cols) * (h + GAP) - GAP };
  }

  return { t, icon, panel, box, panelTitle, disp, shrink, pill, flow, sparkline, yearChart, contributionGrid, growthChart, starsPanel, starsFill, avatar, frame, portraitDefs, languagesPanel, tileGradients, tiles, textWidth: tw, fit: fitT, wrap: wrapT };
}
