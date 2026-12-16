// 打印版路线和行程单（中文，A4 竖版，黑白打印也清楚）。内容直接读 src/data，和网站、小程序同一份。
// 自己用的版本：订单号、酒店确认号从 private/itinerary.json 填进去（没有那个文件就留手写空格）；护照号不印。
// 产物只在 print/（不进 git、不上网站）。
//   node scripts/print-itinerary.mjs   → print/美东行程单.pdf（同目录留 html）
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { buildDays } from '../src/data/days.js';
import { DEFAULTS } from '../src/state.js';
import { CITIES } from '../src/data/trip.js';
import { GAMES, GAME_ORDER, gameStatus } from '../src/data/games.js';
import { POI } from '../src/data/pois.js';
import { DRIVES, RENTAL, PICKUP, DROPOFF } from '../src/data/drive.js';
import { HOTELS } from '../src/data/hotels.js';
import { FLIGHTS } from '../src/data/flights.js';
import { CONSULATES, HOTLINE_12308 } from '../src/data/sos.js';
import { CONFIRMS } from '../src/data/extras.js';
import { PACE } from '../src/data/wellbeing.js';
import { MAP_STATES } from '../src/data/map-geo.js';
import { CITY_XY, project } from '../src/lib/geo.js';

const OUT = resolve('print');
mkdirSync(OUT, { recursive: true });
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const PRIV = existsSync('private/itinerary.json') ? JSON.parse(readFileSync('private/itinerary.json', 'utf8')) : {};
const HREF = PRIV.hotelRefs || {};
const real = (v) => v && !/X{3,}|待|填/.test(String(v));
const CAR_NO = PRIV.car && real(PRIV.car['确认号']) ? PRIV.car['确认号'] : '';
const state = structuredClone(DEFAULTS);
const days = buildDays(state);
const zh = (c) => (CITIES[c] ? CITIES[c].zh : c);
const LEG_NO = { s1: '1', s2: '2', s3: '3', s4: '4' };
const LEG_MD = { s1: '12/18', s2: '12/21', s3: '12/23', s4: '12/24' };

// ---------- 路线图 ----------
function routeMap() {
  const P = { ...CITY_XY, jfk: project([-73.78, 40.64]), nh: project([-72.93, 41.31]) };
  const curve = (a, b, bend) => {
    const [x1, y1] = P[a], [x2, y2] = P[b], dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1;
    const cx = (x1 + x2) / 2 - (dy / l) * bend, cy = (y1 + y2) / 2 + (dx / l) * bend;
    return { d: `M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`, mx: (x1 + 2 * cx + x2) / 4, my: (y1 + 2 * cy + y2) / 4 };
  };
  const legs = [['1', curve('jfk', 'bos', 13)], ['2', curve('bos', 'nh', 7)], ['2', curve('nh', 'dc', 22)], ['3', curve('dc', 'phl', 8)], ['4', curve('phl', 'nyc', 7)]];
  const mark = (k, r = 3) => `<circle cx="${P[k][0]}" cy="${P[k][1]}" r="${r}" fill="#fff" stroke="#111" stroke-width="1.5"/>`;
  const lab = (x, y, a, b, anchor = 'start') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="c">${a}</text><text x="${x}" y="${y + 6.2}" text-anchor="${anchor}" class="d">${b}</text>`;
  return `<svg viewBox="52 120 244 154" preserveAspectRatio="xMidYMid meet" class="map" role="img" aria-label="美东自驾路线示意图">
    ${MAP_STATES.map((s) => `<path d="${s.d}" fill="#f1f1ef" stroke="#bbb" stroke-width=".45"/>`).join('')}
    ${legs.map(([, c]) => `<path d="${c.d}" fill="none" stroke="#111" stroke-width="1.5"/>`).join('')}
    ${legs.filter((_, i) => i !== 2).map(([n, c]) => `<circle cx="${c.mx}" cy="${c.my}" r="4.2" fill="#111"/><text x="${c.mx}" y="${c.my + 1.9}" text-anchor="middle" class="n">${n}</text>`).join('')}
    ${['bos', 'dc', 'phl', 'nyc'].map((k) => mark(k)).join('')}${mark('jfk', 2.2)}${mark('nh', 2.2)}
    ${lab(P.bos[0] + 2, P.bos[1] - 13, '波士顿', '12/18–21 · 3 晚', 'end')}
    ${lab(P.nh[0] - 5, P.nh[1] - 7, '纽黑文', '12/21 午饭', 'end')}
    ${lab(P.nyc[0] + 3, P.nyc[1] + 18, '纽约', '12/24–31 · 7 晚')}
    ${lab(P.jfk[0] + 8, P.jfk[1] + 3, 'JFK', '12/18 落地取车')}
    ${lab(P.phl[0] + 8, P.phl[1] + 8, '费城', '12/23 · 1 晚')}
    ${lab(P.dc[0] + 7, P.dc[1] + 7, '华盛顿', '12/21–23 · 2 晚')}
  </svg>`;
}

// ---------- 首页 ----------
const legRows = Object.entries(DRIVES).map(([id, d]) => `<tr><td class="no"><b class="dot">${LEG_NO[id]}</b></td><td class="t">${LEG_MD[id]}</td><td><b>${esc(d.from)} → ${esc(d.to)}</b></td><td class="t">${d.mi} 英里</td><td>${esc(d.h)}</td><td class="t">约 $${d.toll}</td></tr>`).join('');
const overview = days.map((d, i) => {
  const g = d.items.find((x) => x.game && !['nyk25', 'nyk27'].includes(x.game));
  const lg = d.items.find((x) => x.leg);
  return `<tr><td class="t">${i + 1}</td><td class="t"><b>${d.md}</b> ${esc(d.wd)}</td><td>${esc(zh(d.city))}</td><td>${esc(d.title)}</td><td class="t">${lg ? `开车 ${LEG_NO[lg.leg]}` : d.id === '1231' ? '飞机' : ''}</td><td>${g ? esc(GAMES[g.game].title) + ' ' + GAMES[g.game].time : ''}</td></tr>`;
}).join('');
const cover = `<section class="sheet">
  <header class="doc"><h1>美东圣诞篮球行</h1><p>路线和行程单 · 2026.12.18 – 12.31 · ${(PRIV.travellers || []).map((t) => esc(t.name)).join('、') || '2 人'} · 全程自驾约 900 英里 · 4 场 NBA</p></header>
  <div class="route">${routeMap()}
    <ol class="seq">
      <li><b>12/17</b>郑州 → 福州，住一晚</li>
      <li><b>12/18</b>福州 → 纽约 JFK，10:55 落地，取车</li>
      <li><b>12/18</b>开车去波士顿</li>
      <li><b>12/21</b>开车去华盛顿，中午停纽黑文</li>
      <li><b>12/23</b>开车去费城</li>
      <li><b>12/24</b>开车回纽约，12:15 前还车</li>
      <li><b>12/31</b>纽瓦克 06:00 飞洛杉矶</li>
      <li><b>12/31</b>洛杉矶 23:35 飞北京</li>
      <li><b>01/02</b>06:35 到北京</li>
    </ol></div>
  <p class="cap">地图只示意先后顺序，实际走法看每天的说明和导航。</p>
  <h2>四段开车</h2>
  <table><thead><tr><th></th><th>日期</th><th>路段</th><th>里程</th><th>时间</th><th>过路费</th></tr></thead><tbody>${legRows}</tbody></table>
  <h2>14 天一览</h2>
  <table class="tight"><thead><tr><th>天</th><th>日期</th><th>城市</th><th>主题</th><th>移动</th><th>球赛</th></tr></thead><tbody>${overview}</tbody></table>
</section>`;

// ---------- 预订和电话 ----------
// 机票订单号：从英文原文里取出订单号、PNR、票号，写成中文的一行（护照号不印）
function flightRefLines() {
  return (PRIV.flightRefs || []).map((r) => {
    const t = String(r);
    const legs = (t.match(/[A-Z]{2}\d{3,4}(?:\s*\/\s*[A-Z]{2}\d{3,4})*/) || [''])[0];
    const ref = (t.match(/booking reference\s+(\w+)/i) || [])[1];
    const pnr = (t.match(/PNR\s+(\w+)/) || [])[1];
    const tickets = t.match(/\d{3}-\d{10}/g) || [];
    const parts = [ref && `订单号 ${ref}`, pnr && `PNR ${pnr}`, tickets.length && `票号 ${tickets.join('、')}`].filter(Boolean);
    return `${/^Return/i.test(t) ? '回程' : '去程'} ${legs}：${parts.join('，') || '见电子客票'}`;
  });
}
const flightRows = FLIGHTS.flatMap((f) => f.segments.map((s) => `<tr><td class="t"><b>${esc(s.flight)}</b></td><td>${esc(s.dep)}<br><span class="t">${esc(s.depTime)}</span></td><td>${esc(s.arr)}<br><span class="t">${esc(s.arrTime)}</span>${s.arrNote ? `<small>${esc(s.arrNote)}</small>` : ''}</td></tr>`)).join('');
const hotelRows = HOTELS.map((h) => `<tr><td class="t"><b>${h.checkIn}–${h.checkOut}</b><br>${h.nights} 晚</td><td><b>${esc(h.zh)}</b><br>${esc(h.en)}<br>${esc(h.addr)}${h.tel ? `<br><span class="t">${esc(h.tel)}</span>` : ''}</td><td>${h.city === 'nyc' ? (PRIV.nycUnit ? '房号 ' + esc(PRIV.nycUnit) : '') : esc(String(HREF[h.city] || '').replace(/Trip\.com order/g, '携程订单').replace(/Hotel confirmation/g, '<br>酒店确认号').split(' · ').filter((x) => /\d/.test(x)).join('')).replace(/&lt;br&gt;/g, '<br>')}${h.room ? `<small>${esc(h.room)}</small>` : ''}${h.payAtHotelCny ? `<small>到店另付约 ¥${h.payAtHotelCny}</small>` : ''}</td></tr>`).join('');
const gameRows = GAME_ORDER.map((id) => { const g = GAMES[id], a = POI[g.arena]; return `<tr><td class="t"><b>${g.date}</b> ${esc(g.wd)}<br>${g.time}</td><td><b>${esc(g.title)}</b><br>${esc(a.name)} · ${esc(a.q)}</td><td>${esc(gameStatus(id).label)}</td><td class="blank"></td></tr>`; }).join('');
const reserve = `<section class="sheet brk">
  <h2 class="first">机票</h2>
  <table><thead><tr><th>航班</th><th>出发</th><th>到达</th></tr></thead><tbody>${flightRows}</tbody></table>
  ${flightRefLines().length ? `<ul class="refs">${flightRefLines().map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
  <p class="cap">${FLIGHTS.map((f) => esc(f.note)).join(' ')}</p>
  <h2>住宿</h2>
  <table><thead><tr><th>日期</th><th>酒店</th><th class="w">订单 / 确认号</th></tr></thead><tbody>${hotelRows}</tbody></table>
  <h2>租车 · ${esc(RENTAL.company)} ${esc(RENTAL.car)}</h2>
  <table><tbody>
    <tr><td class="t"><b>取车</b><br>${PICKUP.jfk.md} ${PICKUP.jfk.at}</td><td><b>${esc(PICKUP.jfk.place)}</b><br>${esc(PICKUP.jfk.how)}</td></tr>
    <tr><td class="t"><b>还车</b><br>${DROPOFF.md}</td><td><b>${esc(DROPOFF.at)} · ${esc(DROPOFF.place)}</b><br>${esc(DROPOFF.q)}<br>${esc(DROPOFF.hours)}</td></tr>
    <tr><td><b>确认号</b></td><td>${CAR_NO ? esc(CAR_NO) : '______________________'}　道路救援电话 ______________________　车牌 ______________</td></tr>
  </tbody></table>
  <h2>球赛</h2>
  <table><thead><tr><th>时间</th><th>对阵和球馆</th><th>状态</th><th class="w">座位（手写）</th></tr></thead><tbody>${gameRows}</tbody></table>
  <h2>紧急电话</h2>
  <table><tbody>
    <tr><td class="t"><b>911</b></td><td>报警、火警、急救。接通先说 “Chinese, I need an interpreter.”</td></tr>
    <tr><td class="t"><b>${esc(HOTLINE_12308.tel)}</b></td><td>${esc(HOTLINE_12308.label)}</td></tr>
    ${CONSULATES.map((c) => `<tr><td class="t"><b>${esc(c.tel)}</b></td><td>${esc(c.name)}（${esc(c.area)}）· ${esc(c.addr)}</td></tr>`).join('')}
  </tbody></table>
</section>`;

// ---------- 每天 ----------
function itemHtml(it) {
  const h = Number((/^(\d{1,2}):/.exec(it.t) || [])[1]);
  const time = h < 5 ? `次日 ${it.t}` : it.t;
  let main = esc(it.text || ''), cls = '';
  if (it.leg) {
    const d = DRIVES[it.leg];
    cls = 'key';
    main = `<b>开车 ${LEG_NO[it.leg]}：${esc(d.from)} → ${esc(d.to)}</b> · ${d.mi} 英里 · ${esc(d.h)} · 过路费约 $${d.toll}<br>${esc(d.route)}<small>休息：${esc(d.stops.join('；'))}</small>`;
  } else if (it.game) {
    const g = GAMES[it.game], a = POI[g.arena];
    cls = 'key';
    main = `<b>${esc(g.title)}</b> · ${g.time} 开球 · ${esc(a.name)}${it.text ? `<br>${esc(it.text)}` : ''}<small>${esc(a.q)}</small>`;
  } else if (it.drive) cls = 'key';
  const places = [...(it.nav ? [it.nav] : []), ...(it.pois || []).map((id) => POI[id]).filter(Boolean)];
  const addr = !it.game && places.length ? `<small>${places.map((p) => `${esc(p.name)}：${esc(p.q)}`).join('<br>')}</small>` : '';
  const xmas = it.xmas && it.xmas.s !== 'open' ? `<small class="ck">☐ 待确认：${esc(it.xmas.note)}</small>` : '';
  return `<li class="${cls}"><span class="tm">${esc(time)}</span><i></i><div>${main}${addr}${xmas}</div></li>`;
}
const dayHtml = days.map((d, i) => {
  const c = CITIES[d.city];
  return `<article class="day">
    <header><span class="md">${d.md}</span><span class="wd">${esc(d.wd)}<br>第 ${i + 1} 天</span><div><h3>${esc(d.title)}</h3><p>${d.from ? esc(zh(d.from)) + ' → ' : ''}${esc(c.zh)} · 12 月平均 ${c.hi}° / ${c.lo}°C · 日落 ${c.sunset}${d.pace ? ` · 步行约 ${d.pace.km} 公里 · ${PACE[d.pace.lv]}` : ''}</p></div></header>
    ${d.warn ? `<p class="warn"><b>注意</b>${esc(d.warn)}</p>` : ''}
    <ol>${d.items.map(itemHtml).join('')}</ol>
    <div class="foot"><p><b>今晚住</b>${esc(d.stay)}</p>${d.pace && d.pace.cut ? `<p><b>想轻松点</b>${esc(d.pace.cut)}</p>` : ''}${d.tips && d.tips.length ? `<p><b>提示</b>${d.tips.map(esc).join(' ')}</p>` : ''}</div>
  </article>`;
}).join('');

const confirm = `<section class="sheet brk"><h2 class="first">出发前和路上要确认的事</h2>
  <table><thead><tr><th></th><th>最晚</th><th>事情</th><th>怎么确认</th></tr></thead><tbody>
  ${CONFIRMS.map((c) => `<tr><td class="box">☐</td><td class="t">${esc(c.by)}</td><td>${esc(c.text)}</td><td>${esc(c.how)}</td></tr>`).join('')}
  </tbody></table><h2>备注</h2><div class="lines">${'<i></i>'.repeat(7)}</div></section>`;

const CSS = `
@page { size: A4; margin: 13mm 12mm 15mm; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; color: #111; font: 9.6pt/1.5 -apple-system, "PingFang SC", "Helvetica Neue", sans-serif; }
.brk { break-before: page; }
.doc h1 { margin: 0; font-size: 25pt; line-height: 1.15; letter-spacing: -.01em; }
.doc p { margin: 3pt 0 0; font-size: 10.5pt; color: #444; }
.route { display: grid; grid-template-columns: 1fr 58mm; gap: 5mm; margin-top: 3mm; }
.map { display: block; width: 100%; height: 78mm; border: .6pt solid #bbb; background: #fff; overflow: hidden; }
.map .c { font-size: 6.4px; font-weight: 700; paint-order: stroke; stroke: #fff; stroke-width: 1.8px; }
.map .d { font-size: 4.8px; fill: #333; paint-order: stroke; stroke: #fff; stroke-width: 1.5px; }
.map .n { font-size: 5.4px; font-weight: 700; fill: #fff; }
.seq { display: block; align-self: center; }
.seq li { display: block; position: relative; padding: 0 0 4.2pt 13pt; font-size: 8.8pt; line-height: 1.35; break-inside: avoid; }
.seq li b { display: block; font-variant-numeric: tabular-nums; }
.seq li::before { content: ""; position: absolute; left: 3.5pt; top: 4pt; bottom: -4pt; border-left: 1pt solid #888; }
.seq li:last-child::before { display: none; }
.seq li::after { content: ""; position: absolute; left: .5pt; top: 3pt; width: 6pt; height: 6pt; border: 1pt solid #111; border-radius: 50%; background: #fff; }
.cap { margin: 3pt 0 0; font-size: 8.3pt; color: #555; }
h2 { margin: 11pt 0 4pt; font-size: 12pt; break-after: avoid; }
h2.first { margin-top: 0; }
table { width: 100%; border-collapse: collapse; border-top: 1.1pt solid #111; }
tr { break-inside: avoid; }
th { text-align: left; font-size: 8pt; font-weight: 600; color: #555; }
th, td { padding: 3pt 5pt 3pt 0; border-bottom: .5pt solid #bbb; vertical-align: top; }
.tight td, .tight th { padding-top: 1.7pt; padding-bottom: 1.7pt; font-size: 8.8pt; }
.t, .tm { font-variant-numeric: tabular-nums; white-space: nowrap; }
.no { width: 16pt; } .w { width: 25%; } .box { width: 15pt; font-size: 11pt; line-height: 1.2; }
.dot { display: inline-block; width: 12pt; height: 12pt; border-radius: 50%; background: #111; color: #fff; text-align: center; font-size: 8pt; line-height: 12pt; }
small { display: block; margin-top: 1pt; font-size: 8pt; line-height: 1.4; color: #555; }
.day { padding-top: 10pt; break-inside: avoid; }
.day + .day { margin-top: 8pt; border-top: 1.1pt solid #111; }
.day:first-of-type { break-before: page; padding-top: 0; }
.day > header { display: flex; align-items: center; gap: 8pt; break-inside: avoid; break-after: avoid; margin-bottom: 5pt; }
.md { font-size: 23pt; line-height: 1; font-weight: 800; font-variant-numeric: tabular-nums; }
.wd { font-size: 8pt; line-height: 1.25; color: #444; white-space: nowrap; }
h3 { margin: 0; font-size: 13.5pt; line-height: 1.25; }
.day > header p { margin: 1pt 0 0; font-size: 8.3pt; color: #555; }
.warn { margin: 0 0 5pt; padding: 3pt 6pt; border: .7pt solid #111; font-size: 8.8pt; break-inside: avoid; }
.warn b, .foot b { margin-right: 5pt; }
ol { list-style: none; margin: 0; padding: 0; }
li { position: relative; display: grid; grid-template-columns: 58pt 12pt 1fr; break-inside: avoid; }
.tm { font-weight: 700; white-space: normal; line-height: 1.35; padding: 1pt 4pt 0 0; }
li > i { position: relative; }
li > i::before { content: ""; position: absolute; left: 3.6pt; top: 0; bottom: 0; border-left: 1pt solid #888; }
li:first-child > i::before { top: 5pt; } li:last-child > i::before { bottom: auto; height: 5pt; }
li > i::after { content: ""; position: absolute; left: 1pt; top: 3.5pt; width: 6pt; height: 6pt; border: 1pt solid #111; border-radius: 50%; background: #fff; }
li.key > i::after { background: #111; }
li > div { min-width: 0; padding-bottom: 4.5pt; }
.ck { color: #111; }
.foot { margin-top: 2pt; padding: 4pt 6pt; background: #f1f1ef; font-size: 8.6pt; line-height: 1.45; break-inside: avoid; }
.foot p { margin: 0 0 2pt; } .foot p:last-child { margin: 0; }
.refs { margin: 3pt 0 0; padding-left: 12pt; font-size: 8.6pt; list-style: disc; } .refs li { display: list-item; margin-bottom: 1pt; }
.lines i { display: block; height: 23pt; border-bottom: .5pt solid #999; }
`;
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>美东圣诞篮球行 · 路线和行程单</title><style>${CSS}</style></head><body>${cover}${reserve}${dayHtml}${confirm}</body></html>`;
const htmlPath = join(OUT, '美东行程单.html');
writeFileSync(htmlPath, html);

// ---------- Chrome 出 PDF（带页码）----------
const port = 9700 + Math.floor(Math.random() * 200);
const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, '--no-first-run', `--user-data-dir=${join(OUT, '.chrome')}`, 'about:blank'], { stdio: 'ignore' });
let url;
for (let i = 0; i < 60 && !url; i++) {
  await new Promise((r) => setTimeout(r, 200));
  try { url = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page')?.webSocketDebuggerUrl; } catch { /* 还没起来 */ }
}
const ws = new WebSocket(url);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const wait = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (wait.has(m.id)) { wait.get(m.id)(m.result); wait.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
await send('Page.enable');
await send('Page.navigate', { url: pathToFileURL(htmlPath).href });
await new Promise((r) => setTimeout(r, 1200));
const pdf = await send('Page.printToPDF', { preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>',
  footerTemplate: '<div style="width:100%;padding:0 12mm;font-size:8px;color:#666;display:flex;justify-content:space-between"><span>美东圣诞篮球行 · 行程单</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>' });
writeFileSync(join(OUT, '美东行程单.pdf'), Buffer.from(pdf.data, 'base64'));
ws.close(); proc.kill();
console.log(join(OUT, '美东行程单.pdf'));
