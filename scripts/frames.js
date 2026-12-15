#!/usr/bin/env node
// Screenshots a card's motion at chosen instants, so it can be looked at
// frame by frame: a headless screenshot of the SVG itself is taken as it
// loads, before any animation has run.
//
//   node scripts/frames.js card.svg 0,0.5,1,2,4
//
// Each frame is the card inline in a page whose script holds every animation
// at that second, written beside the SVG as card-t<seconds>.png.

import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { findChrome, screenshot } from "./screenshot.js";

const [svgPath, at = "0,0.5,1,2,4"] = process.argv.slice(2);
if (!svgPath) {
  console.error("usage: frames.js <card.svg> [seconds,comma,separated]");
  process.exit(1);
}
const chrome = findChrome();
if (!chrome) {
  console.error("Chrome not found: set CHROME_PATH");
  process.exit(1);
}
const svg = readFileSync(svgPath, "utf8");
const height = svg.match(/<svg[^>]* height="(\d+)"/)?.[1] ?? "1200";
const dir = mkdtempSync(path.join(tmpdir(), "glancecard-frames-"));
for (const t of at.split(",").map(Number)) {
  const page = path.join(dir, `t${t}.svg`);
  // An SVG document runs its own script: the card with one more element.
  writeFileSync(
    page,
    svg.replace(
      /<\/svg>\s*$/,
      `<script>document.getAnimations().forEach((a) => { a.pause(); a.currentTime = ${t * 1000}; });</script>\n</svg>\n`,
    ),
  );
  const png = svgPath.replace(/\.svg$/, `-t${t}.png`);
  screenshot(chrome, page, png);
  console.log(`${png} (${height}px tall)`);
}
