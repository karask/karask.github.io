const fs = require("fs");

const html = fs.readFileSync("index.html", "utf8");
const css = fs.readFileSync("css/main.css", "utf8");
const cards = [...html.matchAll(/<article [^>]*class="pane(?: wide)?">([\s\S]*?)<\/article>/g)];

if (cards.length === 0) {
  throw new Error("No project cards found");
}

for (const [index, cardMatch] of cards.entries()) {
  const card = cardMatch[1];
  const title = card.match(/<a class="name" href="([^"]+)">([^<]+)<\/a>/);
  const firstFooterLink = card.match(/<p class="links">[\s\S]*?<a href="([^"]+)"/);

  if (!title) {
    throw new Error(`Card ${index + 1} does not have a linked title`);
  }
  if (!firstFooterLink) {
    throw new Error(`Card ${index + 1} does not have a footer link`);
  }
  if (title[1] !== firstFooterLink[1]) {
    throw new Error(`Card "${title[2]}" does not target its first footer link`);
  }
}

if (!/\.pane-title \.name::after\s*{[^}]*position:\s*absolute;[^}]*inset:\s*0;/s.test(css)) {
  throw new Error("Project title links do not stretch across their cards");
}

if (!/\.pane-body \.links\s*{[^}]*position:\s*relative;[^}]*z-index:\s*2;/s.test(css)) {
  throw new Error("Project footer links are not layered above the card link");
}

const rows = [...html.matchAll(/<details class="row" data-project="([^"]+)" data-dir="([^"]+)">([\s\S]*?)<\/details>/g)];

if (rows.length === 0) {
  throw new Error("No project rows found");
}

for (const [, project, dir, row] of rows) {
  if (!row.includes(`<span class="name">${project}</span>`)) {
    throw new Error(`Row "${project}" does not show its own name`);
  }
  if (!html.includes(`id="${dir}"`)) {
    throw new Error(`Row "${project}" is in "${dir}", which has no section`);
  }
  if (!/<p class="links">[\s\S]*?<a href="[^"]+"/.test(row)) {
    throw new Error(`Row "${project}" does not have a link`);
  }
}

for (const [, card] of html.matchAll(/<article ([^>]*)>/g)) {
  if (!/data-project="[^"]+" data-dir="[^"]+"/.test(card)) {
    throw new Error("A project card is missing data-project or data-dir, so the terminal cannot list it");
  }
}

console.log(`Validated ${cards.length} clickable project cards and ${rows.length} project rows`);
