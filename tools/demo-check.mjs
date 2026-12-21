// tools/demo-check.mjs
//
// Bedient elke demo op index.html in een headless Chrome en legt na elke handeling vast
// wat er zichtbaar veranderde: statusregels, labels, aria-attributen, welke schakelaars
// aan staan, en welke clips en toestanden de pagina aan Grogg vroeg. Daarnaast
// consolefouten, mislukte verzoeken en verzoeken naar een andere host.
//
//   NODE_PATH=$(npm root -g) node tools/demo-check.mjs /tmp/uitkomst.json
//   node tools/demo-check.mjs --vergelijk /tmp/voor.json /tmp/na.json
//
// Om voor en na te kunnen vergelijken is Math.random vast gezaaid en loopt de klok vanaf
// dinsdag 22 december 2026, 10:00 in Amsterdam. Wat een clip op dat moment toevallig
// kiest (dagkeuze, zinnetjes) hangt nog van de timing van frames af: zulke verschillen
// zijn ruis. Draai de voor-kant twee keer om te zien welke velden dat zijn.
//
// De map wordt geserveerd met python3 -m http.server op PORT (standaard 8793).
// Playwright komt uit de globale installatie, Chrome uit /usr/bin/google-chrome.

import { spawn, execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);

if (args[0] === '--vergelijk') {
  const a = JSON.parse(readFileSync(args[1], 'utf8')), b = JSON.parse(readFileSync(args[2], 'utf8'));
  let n = 0, diff = 0;
  const sec = (v) => { const m = /"(\d+):(\d\d)"/.exec(v || ''); return m ? +m[1] * 60 + +m[2] : null; };
  for (const w of Object.keys(a.runs)) {
    const A = a.runs[w], B = b.runs[w] || { stappen: [] };
    for (let i = 0; i < Math.max(A.stappen.length, B.stappen.length); i++) {
      const s = A.stappen[i] || {}, t = B.stappen[i] || {};
      n++;
      if (s.stap !== t.stap) { diff++; console.log(`[${w}] stap ${i}: ${s.stap} ≠ ${t.stap}`); continue; }
      const keys = new Set([...Object.keys(s.na || {}), ...Object.keys(t.na || {})]);
      for (const k of keys) {
        const x = JSON.stringify((s.na || {})[k]), y = JSON.stringify((t.na || {})[k]);
        if (k === 'clock' && sec(x) != null && Math.abs(sec(x) - sec(y)) <= 20) continue;   // de demoklok loopt op frames: een paar seconden verschil is ruis
        if (x !== y) { diff++; console.log(`[${w}] ${i} ${s.stap}\n    ${k}: ${x}\n    ${' '.repeat(k.length)}  ${y}`); }
      }
    }
    for (const k of ['console', 'mislukt', 'extern']) {
      const x = JSON.stringify(A[k]), y = JSON.stringify(B[k]);
      if (x !== y) { diff++; console.log(`[${w}] ${k}:\n    ${x}\n    ${y}`); }
    }
  }
  console.log(`\n${n} handelingen vergeleken, ${diff} verschillen.`);
  process.exit(0);
}

const out = args[0] || '/tmp/demo-check.json';
const PORT = +(process.env.PORT || 8793);
const require = createRequire(import.meta.url);
let pw;
try { pw = require(join(execSync('npm root -g').toString().trim(), 'playwright')); }
catch (e) { console.error('Playwright niet gevonden (npm i -g playwright).'); process.exit(2); }

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const BASE = `http://127.0.0.1:${PORT}/`;

// Instrumentatie, alleen in de test: vaste toeval, vaste klok, en een logboek van wat de pagina Grogg vraagt.
const INIT = () => {
  let s = 20261222;
  Math.random = () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const RealDate = Date, t0 = new RealDate('2026-12-22T10:00:00+01:00').getTime(), p0 = performance.now();
  const now = () => t0 + (performance.now() - p0);
  class FakeDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(now()); } static now() { return now(); } }
  window.Date = FakeDate;
  try { localStorage.clear(); } catch (e) { /* */ }
  window.__log = [];
  let G;
  Object.defineProperty(window, 'Grogg', {
    configurable: true,
    get() { return G; },
    set(v) {
      G = v;
      const create = v.create.bind(v);
      v.create = (canvas, opts) => {
        const p = create(canvas, opts), who = canvas.id === 'groggCanvas' ? 'grogg' : 'kid';
        const play = p.play.bind(p), setState = p.setState.bind(p);
        p.play = (n, o) => { window.__log.push(`${who} play ${n}`); return play(n, o); };
        p.setState = (n) => { if (n !== p.state) window.__log.push(`${who} state ${n}`); return setState(n); };
        if (who === 'grogg') window.__g = p;
        return p;
      };
    },
  });
};

const SNAP = () => {
  const $ = (id) => document.getElementById(id);
  const txt = (id) => { const e = $(id); return e ? e.textContent.trim() : null; };
  const o = {};
  for (const id of ['topStatus', 'hint1', 'hintLive', 'says', 'dmVerdict', 'dmStat', 'dmKids', 'dmHint', 'subN', 'swIdleWhy',
    'acVerdict', 'acDesc', 'nowDay', 'nowTime', 'dagPick', 'dagVerdict', 'clock', 'hmVerdict', 'mVerdict', 'mSym', 'mHint',
    'mNotchLbl', 'grVerdict', 'rmWhere', 'rmText', 'rmSub', 'rmLive']) o[id] = txt(id);
  o.rmSt = $('rmSt').hidden ? null : $('rmSt').textContent;
  const b = document.querySelector('.bubble'); o.ballon = b && b.classList.contains('on') ? b.textContent : null;
  o.aan = [...document.querySelectorAll('input')].filter((i) => i.checked).map((i) => i.id || `${i.name}=${i.value}`);
  o.uit = [...document.querySelectorAll('input,button')].filter((i) => i.disabled).map((i) => i.id || i.textContent.trim());
  o.ingedrukt = [...document.querySelectorAll('[aria-pressed="true"]')].map((e) => e.id || e.textContent.trim().slice(0, 40));
  o.tijdwaarde = $('time').getAttribute('aria-valuetext');
  o.chatWint = [...document.querySelectorAll('.chat')].map((f, i) => f.classList.contains('win') ? i + 1 : 0).filter(Boolean);
  o.stappenAan = [...document.querySelectorAll('#steps li.on')].map((l) => l.dataset.at);
  o.gluurt = $('mPerch').classList.contains('peek');
  o.eiland = $('island').classList.contains('on') ? `aan, tabindex ${$('island').tabIndex}` : 'uit';
  o.kinderen = document.querySelectorAll('#klas .kid').length;
  o.knal = [...document.querySelectorAll('#knal .kw')].map((k) => k.textContent);
  o.rijAan = [...document.querySelectorAll('.rrow.on')].map((r) => r.dataset.r);
  o.tegel = [...document.querySelectorAll('.tl.sel')].map((t) => t.getAttribute('aria-label'));
  o.focus = document.activeElement ? (document.activeElement.id || document.activeElement.getAttribute('aria-label') || document.activeElement.textContent.trim().slice(0, 40)) : null;
  const gb = $('grogg'); o.podium = gb && gb.parentElement ? gb.parentElement.dataset.perch : null;
  o.toestand = window.__g ? window.__g.state : null;
  o.gevraagd = window.__log.splice(0);
  return o;
};

const runs = {};
const browser = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });

for (const [naam, vp] of [['1360', { width: 1360, height: 900 }], ['375', { width: 375, height: 760 }]]) {
  const ctx = await browser.newContext({ viewport: vp, timezoneId: 'Europe/Amsterdam', locale: 'nl-NL', hasTouch: naam === '375' });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  const R = { console: [], mislukt: [], extern: [], stappen: [] };
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') R.console.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => R.console.push('pageerror: ' + e.message));
  page.on('requestfailed', (r) => R.mislukt.push(r.url().replace(BASE, '/') + ' ' + (r.failure() || {}).errorText));
  page.on('response', (r) => { if (r.status() >= 400) R.mislukt.push(r.url().replace(BASE, '/') + ' ' + r.status()); });
  page.on('request', (r) => { const u = new URL(r.url()); if (u.host !== `127.0.0.1:${PORT}` && !u.protocol.startsWith('data') && !u.protocol.startsWith('blob')) R.extern.push(u.host); });

  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__g && window.__g.ready, null, { timeout: 15000 });
  await page.waitForTimeout(600);

  const sleep = (ms) => page.waitForTimeout(ms);
  const stap = async (label, fn, wacht = 400) => {
    let fout = null;
    try { await fn(); } catch (e) { fout = String(e.message || e).split('\n')[0]; }
    await sleep(wacht);
    const na = await page.evaluate(SNAP);
    if (fout) na.fout = fout;
    R.stappen.push({ stap: label, na });
  };
  // Scroll de sectie zo dat de middellijn erin valt: dan is die sectie actief en staat Grogg daar.
  const naar = async (sec, sel) => {
    await page.mouse.move(1, 1);          // een muis die ergens blijft hangen leest anders bij het scrollen een tegel of thema voor
    await page.evaluate(([s, q]) => {
      const el = q ? document.querySelector(q) : document.getElementById(s);
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
    }, [sec, sel]);
    await sleep(700);
  };
  // Echte klik als het kan; ligt er iets overheen, dan staat dat als fout in de stap en klikt het script via het element zelf.
  const klik = async (sel, opts = {}) => {
    const loc = page.locator(sel).first();
    if (await loc.evaluate((el) => !!(el.disabled || (el.querySelector && el.querySelector('input:disabled'))))) throw new Error('uitgeschakeld: ' + sel);
    // Zet het element op ongeveer tweederde van het scherm: onder de vastgeplakte demoschermen, en de
    // middellijn (die bepaalt welke sectie actief is) blijft in dezelfde sectie. Zo scrollt Playwright niet zelf.
    // Wat in een vastgeplakt vlak staat (Grogg, het eilandje, de uitlezing) blijft waar het is.
    await loc.evaluate((el) => { if (el.closest('.pin, .rout')) return; const r = el.getBoundingClientRect(); window.scrollBy({ top: r.top + r.height / 2 - innerHeight * 0.68, behavior: 'instant' }); });
    await page.waitForTimeout(150);
    const vrij = await loc.evaluate((el, o) => {
      const r = el.getBoundingClientRect(), x = r.left + (o.position ? o.position.x : r.width / 2), y = r.top + (o.position ? o.position.y : r.height / 2);
      const e = document.elementFromPoint(x, y); return !!e && (el.contains(e) || e === el);
    }, opts);
    if (!vrij) { await loc.evaluate((el) => el.click()); throw new Error('bedekt, via el.click(): ' + sel); }
    await loc.click({ timeout: 2500, ...opts });
  };

  /* ---------- hero ---------- */
  await stap('laden', async () => {}, 200);
  await stap('hero: hover op Grogg', () => page.locator('#grogg').hover());
  await stap('hero: klik op Grogg', () => klik('#grogg'), 900);
  await stap('hero: vier snelle klikken', async () => { for (let i = 0; i < 4; i++) await page.locator('#grogg').click({ delay: 20 }); }, 400);
  await stap('hero: 3,2 s later', async () => {}, 3200);
  await stap('hero: bestand op Grogg slepen', () => page.evaluate(() => {
    const dt = new DataTransfer(); dt.items.add(new File(['x'], 'test.txt', { type: 'text/plain' }));
    const el = document.getElementById('grogg');
    el.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }));
    el.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
  }), 600);
  await stap('hero: 4,2 s na het slepen', async () => {}, 4200);
  await stap('hero: bestand naast Grogg slepen', () => page.evaluate(() => {
    const dt = new DataTransfer(); dt.items.add(new File(['x'], 'test.txt'));
    const ev = new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true });
    document.querySelector('.pitch').dispatchEvent(ev); window.__dropPrevented = ev.defaultPrevented;
  }), 200);
  R.stappen[R.stappen.length - 1].na.dropTegengehouden = await page.evaluate(() => window.__dropPrevented);
  await stap('hero: knop "Kijk wat hij doet"', async () => {
    await klik('.pitch .btn');
    await sleep(900);
  }, 300);
  R.stappen[R.stappen.length - 1].na.hash = await page.evaluate(() => location.hash);
  R.stappen[R.stappen.length - 1].na.doelInBeeld = await page.evaluate(() => { const r = document.getElementById('doet-mee').getBoundingClientRect(); return Math.round(r.top); });

  /* ---------- doet mee ---------- */
  await naar('doet-mee', '#dmControls');
  await stap('doet-mee: in beeld', async () => {}, 300);
  const KINDS = ['rust', 'think', 'read', 'type', 'run', 'wait', 'ask'];
  for (let c = 0; c < 3; c++) {
    for (const k of KINDS.slice(1)) {
      await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' }), `input[name=chat${c}][value=${k}]`);
      await stap(`doet-mee: chat ${c + 1} = ${k}`, () => klik(`.chat[data-i="${c}"] label:has(input[value=${k}])`), 350);
    }
    await stap(`doet-mee: chat ${c + 1} = rust`, () => klik(`.chat[data-i="${c}"] label:has(input[value=rust])`), 350);
  }
  // combinaties: wie wint
  const zet = async (c, k) => klik(`.chat[data-i="${c}"] label:has(input[value=${k}])`);
  const combos = [['think', 'run', 'read'], ['type', 'read', 'rust'], ['ask', 'run', 'wait'], ['ask', 'type', 'rust'], ['think', 'think', 'rust'], ['rust', 'rust', 'rust']];
  for (const cb of combos) {
    await stap(`doet-mee: chats ${cb.join(' / ')}`, async () => { for (let c = 0; c < 3; c++) await zet(c, cb[c]); }, 400);
  }
  const sw = async (id) => klik(`label.sw:has(#${id})`, { position: { x: 10, y: 10 } });
  await naar('doet-mee', '.sws');
  for (const id of ['swTokens', 'swOffline', 'swRate', 'swIdle']) {
    await stap(`doet-mee: ${id} aan`, () => sw(id), 400);
    await stap(`doet-mee: ${id} uit`, () => sw(id), 400);
  }
  await stap('doet-mee: tokens aan', () => sw('swTokens'));
  await stap('doet-mee: rate aan (zet tokens uit)', () => sw('swRate'));
  await stap('doet-mee: tokens aan (zet rate uit)', () => sw('swTokens'));
  await stap('doet-mee: tokens uit', () => sw('swTokens'));
  await stap('doet-mee: chat 1 = think, tokens aan', async () => { await zet(0, 'think'); await sw('swTokens'); });
  await stap('doet-mee: offline aan terwijl er werk is', () => sw('swOffline'));
  await stap('doet-mee: offline uit, tokens uit, chat 1 rust', async () => { await sw('swOffline'); await sw('swTokens'); await zet(0, 'rust'); });
  await stap('doet-mee: idle aan', () => sw('swIdle'));
  await stap('doet-mee: chat 2 = read terwijl hij slaapt', () => zet(1, 'read'));
  await stap('doet-mee: chat 2 = rust', () => zet(1, 'rust'));
  await naar('doet-mee', '.btnrow');
  for (const [b, nm] of [['proud', 'Claude is klaar'], ['confused', 'Twee fouten'], ['shake', 'Context samengevat']]) {
    await stap(`doet-mee: ${nm} (rust)`, () => klik(`[data-once=${b}]`), 300);
    await stap(`doet-mee: ${nm} 3 s later`, async () => {}, 3000);
  }
  await stap('doet-mee: chat 1 = run', () => zet(0, 'run'));
  await stap('doet-mee: Claude is klaar (werk)', () => klik('[data-once=proud]'), 300);
  await stap('doet-mee: Twee fouten tijdens trots', () => klik('[data-once=confused]'), 300);
  await stap('doet-mee: 3 s later', async () => {}, 3000);
  await stap('doet-mee: chat 2 = wait', () => zet(1, 'wait'));
  await stap('doet-mee: Claude is klaar (wacht)', () => klik('[data-once=proud]'), 300);
  await stap('doet-mee: klik op Grogg (wacht)', async () => { await page.evaluate(() => document.getElementById('grogg').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(300); await klik('#grogg'); }, 300);
  await stap('doet-mee: chat 2 = rust', () => zet(1, 'rust'));
  await page.evaluate(() => document.getElementById('subUp').scrollIntoView({ block: 'center', behavior: 'instant' }));
  for (let i = 1; i <= 5; i++) await stap(`doet-mee: subagent erbij (${i})`, () => klik('#subUp'), 900);
  for (let i = 1; i <= 5; i++) await stap(`doet-mee: subagent klaar (${i})`, () => klik('#subDown'), 1200);
  await stap('doet-mee: chat 1 = rust', () => zet(0, 'rust'));
  await stap('doet-mee: rangorde openklappen', () => klik('#doet-mee summary'));
  R.stappen[R.stappen.length - 1].na.rangordeOpen = await page.evaluate(() => document.querySelector('#doet-mee details').open);

  /* ---------- acties ---------- */
  await naar('acties', '#acts');
  await stap('acties: in beeld', async () => {}, 300);
  const nActs = await page.locator('#acts .act').count();
  for (let i = 0; i < nActs; i++) {
    await stap(`acties: knop ${i + 1}`, async () => {
      await klik(`#acts .act[data-i="${i}"]`);
      await page.waitForFunction(() => !document.querySelector('#acts [aria-pressed="true"]'), null, { timeout: 20000 }).catch(() => {});
    }, 300);
  }
  await stap('acties: knop 1 en 2 snel na elkaar, 1 dubbel', async () => {
    await klik('#acts .act[data-i="0"]'); await klik('#acts .act[data-i="0"]'); await klik('#acts .act[data-i="1"]');
  }, 300);
  await stap('acties: wachtrij af', () => page.waitForFunction(() => !document.querySelector('#acts [aria-pressed="true"]'), null, { timeout: 30000 }), 300);

  /* ---------- dag ---------- */
  await naar('dag', '#time');
  await stap('dag: in beeld', async () => {}, 300);
  const zetTijd = (v) => page.evaluate((x) => { const t = document.getElementById('time'); t.value = x; t.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  for (const v of [120, 300, 540, 725, 1000, 1420]) await stap(`dag: tijd ${v}`, () => zetTijd(v), 600);
  await stap('dag: pijl rechts', async () => { await page.locator('#time').focus(); await page.keyboard.press('ArrowRight'); }, 600);
  await stap('dag: PageDown', () => page.keyboard.press('PageDown'), 600);
  await stap('dag: tijd 1000', () => zetTijd(1000), 600);
  for (const d of ['fri', 'weekend', 'week']) await stap(`dag: dag ${d}`, () => klik(`#days label:has(input[value=${d}])`), 600);
  await stap('dag: 5 december aan', () => sw('swSint'), 600);
  await stap('dag: 4,5 s wachten op een keuze', async () => {}, 4600);
  await stap('dag: tijd 1430 met 5 december', () => zetTijd(1430), 600);
  await stap('dag: 5 december uit', () => sw('swSint'), 600);
  await stap('dag: dag fri, tijd 1000', async () => { await klik('#days label:has(input[value=fri])'); await zetTijd(1000); }, 600);
  await stap('dag: 4,5 s wachten op een keuze', async () => {}, 4600);
  await stap('dag: slepen met de muis', async () => {
    const bx = await page.locator('#time').boundingBox();
    await page.mouse.move(bx.x + bx.width * .1, bx.y + bx.height / 2); await page.mouse.down();
    await page.mouse.move(bx.x + bx.width * .5, bx.y + bx.height / 2, { steps: 5 }); await page.mouse.up();
  }, 600);

  /* ---------- humeur ---------- */
  await naar('humeur', '#hmWork');
  await stap('humeur: in beeld', async () => {}, 300);
  await stap('humeur: laat Claude werken', () => klik('#hmWork'), 500);
  await stap('humeur: tot 3 min', async () => {}, 1300);
  await stap('humeur: tot 8 min', async () => {}, 2400);
  await stap('humeur: wacht op toestemming', () => klik('#hmWait'), 500);
  await stap('humeur: 1 s wachten (klok staat stil?)', async () => {}, 1000);
  await stap('humeur: wacht uit', () => klik('#hmWait'), 500);
  await stap('humeur: tot 15 min (knal)', async () => {}, 3300);
  await stap('humeur: knal 2 s verder', async () => {}, 2000);
  await stap('humeur: Claude is klaar', () => klik('#hmDone'), 600);
  await stap('humeur: weer werken tot de knal', async () => { await klik('#hmWork'); await sleep(7200); }, 300);
  await stap('humeur: 4,5 s verder', async () => {}, 4500);
  await stap('humeur: Claude is klaar', () => klik('#hmDone'), 600);
  await stap('humeur: derde keer werken tot 15 min', async () => { await klik('#hmWork'); await sleep(7200); }, 300);
  await stap('humeur: Claude is klaar', () => klik('#hmDone'), 600);
  await stap('humeur: dagteller terugzetten', () => klik('#hmReset'), 400);
  await stap('humeur: werken, drie klikken op Grogg', async () => {
    await klik('#hmWork'); await sleep(500);
    await page.evaluate(() => document.getElementById('grogg').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(300);
    for (let i = 0; i < 3; i++) await page.locator('#grogg').click({ delay: 20 });
  }, 800);
  await stap('humeur: 4 s verder', async () => {}, 4000);
  await stap('humeur: werken uit', async () => { await page.evaluate(() => document.getElementById('hmWork').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(300); await klik('#hmWork'); }, 400);
  await stap('humeur: drie klikken terwijl hij niet werkt', async () => {
    await page.evaluate(() => document.getElementById('grogg').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(300);
    for (let i = 0; i < 3; i++) await page.locator('#grogg').click({ delay: 20 });
  }, 800);
  await stap('humeur: wacht aan zonder werk', async () => { await page.evaluate(() => document.getElementById('hmWait').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(300); await klik('#hmWait'); }, 400);
  await stap('humeur: Claude is klaar', () => klik('#hmDone'), 600);

  /* ---------- manieren ---------- */
  await naar('manieren', '#swCall');
  await stap('manieren: in beeld', async () => {}, 300);
  await stap('manieren: call aan', () => sw('swCall'), 500);
  await stap('manieren: volledig scherm aan', () => sw('swFull'), 500);
  await stap('manieren: 3,2 s (symbool wisselt)', async () => {}, 3200);
  await stap('manieren: klik op het eilandje', async () => { await page.evaluate(() => document.getElementById('island').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(200); await klik('#island'); }, 400);
  await stap('manieren: eilandje met toetsenbord', async () => { await page.locator('#island').focus(); await page.keyboard.press('Enter'); }, 300);
  await naar('manieren', '#swCall');
  await stap('manieren: call uit', () => sw('swCall'), 500);
  await stap('manieren: volledig scherm uit', () => sw('swFull'), 500);

  /* ---------- groeit ---------- */
  await naar('groeit', '#growChips');
  await stap('groeit: in beeld', async () => {}, 300);
  const nGrow = await page.locator('#growChips .act').count();
  for (let i = 0; i < nGrow; i++) {
    await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' }), `#growChips .act[data-i="${i}"]`);
    await stap(`groeit: knop ${i + 1}`, () => klik(`#growChips .act[data-i="${i}"]`), i === 7 ? 7000 : 4500);
  }

  /* ---------- straks ---------- */
  await naar('straks', '#wall');
  await stap('straks: in beeld', async () => {}, 300);
  const nRows = await page.locator('.rmeta').count();
  for (let r = 0; r < nRows; r++) {
    await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' }), `.rmeta[data-r="${r}"]`);
    await stap(`straks: thema ${r}`, () => klik(`.rmeta[data-r="${r}"]`), 900);
  }
  for (const [r, s, i] of [[0, 'd', 0], [0, 't', 0], [1, 'd', 3], [2, 't', 1], [7, 'd', 0], [6, 't', 2]]) {
    const sel = `.tl[data-r="${r}"][data-s="${s}"][data-i="${i}"]`;
    if (!(await page.locator(sel).count())) continue;
    await page.evaluate((q) => document.querySelector(q).scrollIntoView({ block: 'center', behavior: 'instant' }), sel);
    await stap(`straks: tegel ${r}${s}${i}`, () => klik(sel, { force: true }), 900);
  }
  await stap('straks: focus op de gekozen tegel', () => page.locator('.tl[tabindex="0"]').focus(), 700);
  await stap('straks: pijl rechts', () => page.keyboard.press('ArrowRight'), 700);
  await stap('straks: pijl omlaag', () => page.keyboard.press('ArrowDown'), 700);
  await stap('straks: Enter', () => page.keyboard.press('Enter'), 900);
  await stap('straks: Home', () => page.keyboard.press('Home'), 700);
  await stap('straks: End', () => page.keyboard.press('End'), 700);
  if (naam === '1360') {
    await stap('straks: hover op thema 3', async () => { await page.evaluate(() => document.querySelector('.rmeta[data-r="3"]').scrollIntoView({ block: 'center', behavior: 'instant' })); await page.locator('.rmeta[data-r="3"]').hover(); }, 900);
    await stap('straks: muis van het pad af', () => page.mouse.move(5, 5), 500);
  }
  await stap('straks: roadmap als tekst openklappen', () => klik('.rlist summary'), 400);
  R.stappen[R.stappen.length - 1].na.lijst = await page.evaluate(() => { const d = document.querySelector('.rlist'); return [d.open, d.querySelectorAll('li').length, d.querySelectorAll('h4').length]; });

  /* ---------- privacy, windows, nog-niet ---------- */
  await naar('privacy');
  await stap('privacy: in beeld', async () => {}, 300);
  await naar('nog-niet');
  await stap('nog-niet: in beeld', async () => {}, 300);
  await stap('nog-niet: klik op Grogg', () => klik('#grogg'), 700);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await stap('onderaan', async () => {}, 900);
  R.links = await page.evaluate(() => [...document.querySelectorAll('a')].map((a) => `${a.textContent.trim()} -> ${a.getAttribute('href')}`));
  R.overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

  /* ---------- toetsenbord: skiplink ---------- */
  await page.evaluate(() => { window.scrollTo(0, 0); if (document.activeElement) document.activeElement.blur(); document.body.tabIndex = -1; document.body.focus(); document.body.removeAttribute('tabindex'); }); await sleep(700);
  await stap('toetsenbord: Tab', () => page.keyboard.press('Tab'), 200);
  await stap('toetsenbord: Enter op skiplink', () => page.keyboard.press('Enter'), 600);
  R.stappen[R.stappen.length - 1].na.hash = await page.evaluate(() => location.hash);

  R.extern = [...new Set(R.extern)];
  runs[naam] = R;
  await ctx.close();
}

/* korte ronde met Beweging verminderen */
{
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, timezoneId: 'Europe/Amsterdam', reducedMotion: 'reduce' });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  const R = { console: [], mislukt: [], extern: [], stappen: [] };
  page.on('console', (m) => { if (m.type() === 'error') R.console.push(m.text()); });
  page.on('pageerror', (e) => R.console.push('pageerror: ' + e.message));
  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__g && window.__g.ready, null, { timeout: 15000 });
  const snap = async (label) => R.stappen.push({ stap: label, na: await page.evaluate(SNAP) });
  await snap('rm: laden');
  await page.evaluate(() => document.getElementById('hmWork').scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(700);
  await page.locator('#hmWork').click(); await page.waitForTimeout(7500); await snap('rm: humeur 15 min');
  await page.locator('#hmDone').click(); await page.waitForTimeout(500); await snap('rm: humeur klaar');
  await page.evaluate(() => document.getElementById('subUp').scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(700);
  await page.locator('#subUp').click(); await page.waitForTimeout(500); await snap('rm: subagent erbij');
  await page.locator('#subDown').click(); await page.waitForTimeout(500); await snap('rm: subagent klaar');
  R.tagWoordenAan = await page.evaluate(() => [...document.querySelectorAll('#tag span')].every((s) => s.classList.contains('on')));
  runs.reduce = R;
  await ctx.close();
}

await browser.close();
server.kill();
writeFileSync(out, JSON.stringify({ gemaakt: new Date().toISOString(), runs }, null, 1));
let n = 0; for (const r of Object.values(runs)) n += r.stappen.length;
console.log(`${n} handelingen vastgelegd in ${out}`);
for (const [k, r] of Object.entries(runs)) console.log(`${k}: console ${r.console.length}, mislukt ${r.mislukt.length}, extern ${JSON.stringify(r.extern)}, fouten ${r.stappen.filter((s) => s.na.fout).length}`);
