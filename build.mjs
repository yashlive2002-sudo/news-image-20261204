// build.mjs — turns news.json into the front page entry.png.
//
//   node build.mjs            (Node 22, Windows with Microsoft Edge, or EDGE=<path to a Chromium browser>)
//
// It writes design/front.html from news.json, then has headless Edge screenshot it at exactly 1024x1024.
// The PNG it makes is committed; main.ts only copies those bytes, so every run of the entry gives the same image.

import { readFileSync, writeFileSync, mkdirSync, statSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
const news = JSON.parse(readFileSync(join(here, 'news.json'), 'utf8'));

const SIZE = 1024;
const MAX_BYTES = 1048576;

// Length limits from the brief: top summary up to ~150 chars, body ~100, index ~35.
const limits = [['top.summary', news.top.summary, 150], ['top.index', news.top.index, 38]];
news.stories.forEach((s, i) => limits.push([`stories[${i}].body`, s.body, 135], [`stories[${i}].index`, s.index, 38]));
for (const [name, text, max] of limits) if (text.length > max) throw new Error(`${name} is ${text.length} chars (max ${max})`);
if (news.top.numbers.length !== 3) throw new Error('the top story needs exactly 3 big numbers');
if (news.stories.length !== 5) throw new Error('the grid needs exactly 5 stories');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const top = news.top;
const numbers = top.numbers
  .map((n) => `<div class="num"><div class="v">${esc(n.value)}</div><div class="l">${esc(n.label)}</div></div>`)
  .join('');

const cells = news.stories
  .map(
    (s, i) => `<article class="cell">
      <div class="kick"><span class="no">${i + 2}</span>${esc(s.section)}</div>
      <h3>${esc(s.headline)}</h3>
      <p>${esc(s.body)}</p>
      <div class="src">${esc(s.source)}</div>
    </article>`,
  )
  .join('');

const indexRows = [top, ...news.stories]
  .map((s, i) => {
    const [where, what] = s.index.split(/:\s*/, 2);
    return `<li><span class="n">${i + 1}</span><b>${esc(where)}</b>${esc(what ?? '')}</li>`;
  })
  .join('');

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(news.masthead)} — ${esc(news.dateline)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: ${SIZE}px; height: ${SIZE}px; overflow: hidden; }
  body { background: #f4efe4; color: #16130f; font-family: Georgia, 'Times New Roman', serif; padding: 22px 30px 0; }
  .ears { display: flex; justify-content: space-between; align-items: center; font: 700 12px/1 Arial, sans-serif; letter-spacing: .14em; text-transform: uppercase; color: #5b5246; }
  .mast { text-align: center; font: 900 82px/0.95 'Times New Roman', Georgia, serif; letter-spacing: .02em; margin: 6px 0 8px; }
  .dateline { display: flex; justify-content: space-between; border-top: 3px solid #16130f; border-bottom: 1px solid #16130f; padding: 6px 2px 5px; font: 700 13px/1 Arial, sans-serif; letter-spacing: .12em; text-transform: uppercase; }
  .dateline .red { color: #b3261e; }

  .lead { display: grid; grid-template-columns: 1fr 268px; gap: 24px; padding: 16px 0 16px; border-bottom: 3px double #16130f; }
  .kick { font: 700 12px/1 Arial, sans-serif; letter-spacing: .16em; color: #b3261e; text-transform: uppercase; display: flex; align-items: center; gap: 7px; }
  .kick .no { display: inline-block; min-width: 18px; height: 18px; line-height: 18px; text-align: center; background: #16130f; color: #f4efe4; font-size: 11px; letter-spacing: 0; }
  .lead h2 { text-wrap: balance; font: 900 54px/1.02 'Times New Roman', Georgia, serif; margin: 10px 0 12px; letter-spacing: -.01em; }
  .lead .sum { font-size: 20px; line-height: 1.38; color: #2b261f; }
  .lead .src { margin-top: 10px; }
  .src { font: italic 12px/1.2 Georgia, serif; color: #6d6356; }
  .nums { display: flex; flex-direction: column; gap: 8px; border-left: 1px solid #16130f; padding-left: 20px; }
  .num { border-bottom: 1px solid #cfc5b3; padding-bottom: 6px; }
  .num:last-child { border-bottom: 0; }
  .num .v { font: 900 58px/1 'Arial Black', Arial, sans-serif; color: #b3261e; letter-spacing: -.02em; }
  .num:nth-child(2) .v, .num:nth-child(3) .v { color: #16130f; }
  .num .l { font: 700 11.5px/1.25 Arial, sans-serif; text-transform: uppercase; letter-spacing: .03em; color: #4a4238; margin-top: 3px; white-space: nowrap; }

  .grid { display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: 1fr 1fr; height: 518px; }
  .cell { padding: 13px 16px 10px; border-right: 1px solid #16130f; border-bottom: 1px solid #16130f; display: flex; flex-direction: column; }
  .cell:nth-child(3n) { border-right: 0; }
  .cell:nth-child(n+4) { border-bottom: 0; }
  .cell:nth-child(3n+1) { padding-left: 0; }
  .cell h3 { text-wrap: balance; font: 700 26px/1.08 'Times New Roman', Georgia, serif; margin: 8px 0 7px; }
  .cell p { text-wrap: pretty; font-size: 16px; line-height: 1.38; color: #2b261f; flex: 1; }
  .index { padding: 13px 0 8px 16px; background: transparent; }
  .index h4 { font: 700 12px/1 Arial, sans-serif; letter-spacing: .16em; text-transform: uppercase; border-bottom: 2px solid #16130f; padding-bottom: 6px; margin-bottom: 4px; }
  .index ol { list-style: none; }
  .index li { font: 14.5px/1.2 Georgia, serif; padding: 8px 0; border-bottom: 1px dotted #9d927f; display: flex; gap: 7px; align-items: baseline; }
  .index li:last-child { border-bottom: 0; }
  .index .n { font: 700 11px/1 Arial, sans-serif; color: #b3261e; min-width: 10px; }
  .index b { font: 700 11.5px/1 Arial, sans-serif; text-transform: uppercase; letter-spacing: .06em; }

  footer { position: absolute; left: 30px; right: 30px; bottom: 0; height: 34px; border-top: 3px solid #16130f; display: flex; justify-content: space-between; align-items: center; font: 700 11px/1 Arial, sans-serif; letter-spacing: .1em; text-transform: uppercase; color: #5b5246; }
</style></head>
<body>
  <div class="ears"><span>World Edition</span><span>Six stories that shaped the day</span><span>One image · One day</span></div>
  <div class="mast">${esc(news.masthead)}</div>
  <div class="dateline"><span>${esc(news.dateline)}</span><span class="red">Today's world news</span><span>Front page</span></div>

  <section class="lead">
    <div>
      <div class="kick"><span class="no">1</span>${esc(top.section)} · Top story</div>
      <h2>${esc(top.headline)}</h2>
      <p class="sum">${esc(top.summary)}</p>
      <div class="src">Source: ${esc(top.source)}</div>
    </div>
    <div class="nums">${numbers}</div>
  </section>

  <section class="grid">
    ${cells}
    <aside class="index"><h4>Index · ${esc(news.dateline)}</h4><ol>${indexRows}</ol></aside>
  </section>

  <footer><span>${esc(news.masthead)} · ${esc(news.dateline)}</span><span>Figures as reported by the named sources</span></footer>
</body></html>
`;

mkdirSync(join(here, 'design'), { recursive: true });
const htmlPath = join(here, 'design', 'front.html');
writeFileSync(htmlPath, html);

const edge = process.env.EDGE ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const out = join(here, 'entry.png');
const profile = join(tmpdir(), `front-page-edge-${process.pid}`);
execFileSync(edge, [
  '--headless=new',
  '--disable-gpu',
  '--hide-scrollbars',
  '--force-device-scale-factor=1',
  `--window-size=${SIZE},${SIZE}`,
  `--user-data-dir=${profile}`,
  `--screenshot=${out}`,
  pathToFileURL(htmlPath).href,
], { stdio: 'inherit' });
rmSync(profile, { recursive: true, force: true });

const png = readFileSync(out);
const w = png.readUInt32BE(16);
const h = png.readUInt32BE(20);
const bytes = statSync(out).size;
if (w !== SIZE || h !== SIZE) throw new Error(`entry.png is ${w}x${h}, expected ${SIZE}x${SIZE}`);
if (bytes > MAX_BYTES) throw new Error(`entry.png is ${bytes} bytes, over ${MAX_BYTES}`);
console.log(`entry.png ${w}x${h}, ${bytes} bytes`);
