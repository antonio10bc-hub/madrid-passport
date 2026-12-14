import { CITIES, BY_ID, PAIRS, GPS_RADIUS_KM } from './data.js';
import { t, getLang, setLang, LANGS } from './i18n.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const app = $('#app'), sheet = $('#sheet'), body = $('#sheet-body');
const KEY = 'pp-stamps';
let stamps = JSON.parse(localStorage.getItem(KEY) || '{}');            // id -> { date, via }
const save = () => localStorage.setItem(KEY, JSON.stringify(stamps));
const count = () => Object.keys(stamps).length;
const fmt = (iso, o = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(iso).toLocaleDateString(getLang(), o);
const buzz = (p) => navigator.vibrate?.(p);
const IDX = Object.fromEntries(CITIES.map((c, i) => [c.id, i]));
const SHORT = { alcala: 'Alcalá', laguna: 'La Laguna', santiago: 'Santiago' };
const short = (c) => SHORT[c.id] || c.name;

/* ---------- Iconos ---------- */
const P = {
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14"/>',
  pass: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="11" r="3.2"/><path d="M9 17h6"/>',
  badge: '<circle cx="12" cy="9" r="5.5"/><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7"/>',
  data: '<path d="M4 20V10m6 10V4m6 16v-7m4 7H3"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
  gps: '<path d="M12 2v3m0 14v3M2 12h3m14 0h3"/><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4m6-4v4"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  wave: '<path d="M3 15c3-3 6 3 9 0s6 3 9 0M3 10c3-3 6 3 9 0s6 3 9 0"/>',
  leaf: '<path d="M5 19C5 9 11 5 20 4c-1 9-5 15-15 15Zm0 0 7-7"/>',
  qr: '<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><path d="M14 14h2v2h-2zm4 0h2m-6 4h2m2 0h2v2"/>',
  flag: '<path d="M5 21V4m0 0h11l-2 4 2 4H5"/>',
  award: '<circle cx="12" cy="9" r="6"/><path d="m9 14.5-2 6.5 5-3 5 3-2-6.5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  play: '<path d="M7 4v16l13-8z"/>',
};
const ico = (k, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24">${P[k]}</svg>`;

/* ---------- Sellos «pegatina» (mismo lenguaje que Madrid Passport) ---------- */
const COLS = ['#A4472A', '#7A3B2E', '#B8862F', '#5E6B4E', '#C25B3A'];
const ROT = [-7, 5, -3, 8, -5, 4, -8, 6, -4, 7, -6, 3];
const shape = (kind, inset = 0) => {
  const r = 58 - inset;
  if (kind === 'circle') return `<circle cx="70" cy="70" r="${r}"/>`;
  if (kind === 'rect') return `<rect x="${12 + inset}" y="${26 + inset}" width="${116 - 2 * inset}" height="${88 - 2 * inset}" rx="${18 - inset / 2}"/>`;
  const a = r / Math.cos(Math.PI / 8);
  return `<polygon stroke-linejoin="round" points="${Array.from({ length: 8 }, (_, k) => { const th = Math.PI / 8 + (k * Math.PI) / 4; return `${(70 + a * Math.cos(th)).toFixed(1)},${(70 + a * Math.sin(th)).toFixed(1)}`; }).join(' ')}"/>`;
};
// i: índice (forma/color/giro) · label: texto superior · icon: clave de P o null (logo del Grupo) · date: ISO o null · empty: texto central
function sticker(i, label, icon, date, empty = '') {
  const kind = ['circle', 'rect', 'oct'][i % 3], rect = kind === 'rect';
  const mid = (col) => icon
    ? `<g transform="translate(51 ${rect ? 47 : 45}) scale(1.6)" fill="none" stroke="${col}" stroke-width="${col === '#fff' ? 2.2 : 1.8}" stroke-linecap="round" stroke-linejoin="round">${P[icon]}</g>`
    : `<image href="img/${col === '#fff' ? 'mark-w' : 'mark-g'}.png" x="49" y="${rect ? 46 : 44}" width="42" height="39"/>`;
  if (!date) return `<svg viewBox="0 0 140 140" aria-hidden="true"><g fill="none" stroke="var(--handle)" stroke-width="3" stroke-dasharray="6 6">${shape(kind, 4)}</g>
    <g opacity=".7">${mid('var(--muted)')}</g>${empty ? `<text x="70" y="${rect ? 104 : 106}" text-anchor="middle" class="pp-n">${esc(empty)}</text>` : ''}</svg>`;
  const col = COLS[i % COLS.length], rot = ROT[i % 12];
  return `<svg viewBox="0 0 140 140" aria-hidden="true"><g transform="rotate(${rot} 70 70)">
    <g fill="rgba(70,25,15,.22)" transform="translate(4 5)">${shape(kind)}</g>
    <g fill="${col}" stroke="#fff" stroke-width="7">${shape(kind, 3)}</g>
    <text x="70" y="${rect ? 45 : 39}" text-anchor="middle" class="pp-city">${esc(label.toUpperCase())}</text>
    ${mid('#fff')}
    <rect x="34" y="${rect ? 86 : 90}" width="72" height="20" rx="10" fill="#fff"/>
    <text x="70" y="${rect ? 100 : 104}" text-anchor="middle" class="pp-date" fill="${col}">${esc(fmt(date, { day: 'numeric', month: 'short', year: '2-digit' }))}</text></g></svg>`;
}
const cityStamp = (c, date) => sticker(IDX[c.id], short(c), null, date, date ? '' : String(IDX[c.id] + 1).padStart(2, '0'));

/* ---------- Logros ---------- */
const season = (m) => [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0][m];
const satKey = (d) => { const x = new Date(d), w = x.getDay(); if (w !== 0 && w !== 6) return null; x.setDate(x.getDate() - (w === 0 ? 1 : 0)); return x.toDateString(); };
const BADGES = [
  ['first', 'flag', (s) => s.length >= 1],
  ['five', 'star', (s) => s.length >= 5],
  ['ten', 'star', (s) => s.length >= 10],
  ['all', 'award', (s) => s.length >= 15],
  ['offseason', 'snow', (s) => s.some(([, v]) => [10, 11, 0, 1].includes(new Date(v.date).getMonth()))],
  ['weekend', 'cal', (s) => { const m = {}; s.forEach(([, v]) => { const k = satKey(v.date); if (k) m[k] = (m[k] || 0) + 1; }); return Object.values(m).some((n) => n >= 2); }],
  ['pair', 'link', () => PAIRS.some(([a, b]) => stamps[a] && stamps[b])],
  ['islands', 'wave', () => !!(stamps.ibiza && stamps.laguna)],
  ['seasons', 'leaf', (s) => new Set(s.map(([, v]) => season(new Date(v.date).getMonth()))).size === 4],
  ['office', 'qr', (s) => s.some(([, v]) => v.via === 'qr')],
];
const earned = () => { const s = Object.entries(stamps); return BADGES.filter(([, , f]) => f(s)).map((b) => b[0]); };
// Fecha en que se consiguió cada logro (la del sello que lo completó)
function badgeDates() {
  const out = {}, saved = stamps, all = Object.entries(saved).sort((a, b) => a[1].date.localeCompare(b[1].date));
  stamps = {};
  for (const [id, v] of all) { stamps[id] = v; for (const k of earned()) out[k] ??= v.date; }
  stamps = saved; return out;
}

/* ---------- Toast ---------- */
let toastT;
function toast(msg, ms = 2600) { const el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), ms); }

/* ---------- Panel inferior (min / peek / half / full) con gestos ---------- */
const MIN = 28, PEEK = 172;
const vis = (st = sheet.dataset.state) => ({ min: MIN, peek: PEEK, half: sheet.offsetHeight * 0.6, full: sheet.offsetHeight }[st]);
const pad = (st = sheet.dataset.state) => {
  const h = app.offsetHeight, top = 120, tb = $('#tabbar').offsetHeight;
  let pb = Math.min(vis(st), h * 0.6) + tb + 24; if (top + pb > h - 140) pb = Math.max(0, h - 140 - top);
  return { top, bottom: pb, left: 30, right: 30 };
};
function setSheet(st) { sheet.dataset.state = st; body.inert = st === 'min'; }
const ORDER = ['min', 'peek', 'half', 'full'];
const yOf = (st) => sheet.offsetHeight - vis(st);
const curY = () => new DOMMatrixReadOnly(getComputedStyle(sheet).transform).m42;
let g = null;
function gStart(y, x, fromHandle) { g = { y0: y, x0: x, base: curY(), dragging: false, fromHandle, last: [[performance.now(), y]] }; }
function gMove(y, x, e) {
  if (!g) return;
  const dy = y - g.y0, dx = x - g.x0;
  if (!g.dragging) {
    if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
    if (!g.fromHandle) {
      if (Math.abs(dx) > Math.abs(dy)) { g = null; return; }
      if (sheet.dataset.state === 'full' && (body.scrollTop > 0 || dy < 0)) { g = null; return; }
    }
    g.dragging = true; sheet.classList.add('dragging');
  }
  e?.preventDefault();
  let ny = g.base + dy; const hi = yOf('min');
  if (ny < 0) ny = -Math.sqrt(-ny) * 2;
  if (ny > hi) ny = hi + Math.sqrt(ny - hi) * 2;
  sheet.style.transform = `translateY(${ny}px)`;
  g.last.push([performance.now(), y]); if (g.last.length > 5) g.last.shift();
}
function gEnd(e) {
  if (!g) return;
  if (g.dragging || g.fromHandle) { if (e?.cancelable) e.preventDefault(); sheet.dataset.justDragged = '1'; setTimeout(() => delete sheet.dataset.justDragged, 400); }
  if (g.dragging) {
    const [t1, y1] = g.last[0], [t2, y2] = g.last[g.last.length - 1];
    const y = curY() + ((y2 - y1) / Math.max(16, t2 - t1)) * 180;
    let best = ORDER[0]; for (const st of ORDER) if (Math.abs(yOf(st) - y) < Math.abs(yOf(best) - y)) best = st;
    sheet.classList.remove('dragging'); sheet.style.transform = ''; setSheet(best);
  } else if (g.fromHandle) setSheet(sheet.dataset.state === 'min' ? (openId ? 'half' : 'peek') : 'min');
  g = null;
}
sheet.addEventListener('touchstart', (e) => { if (e.touches.length !== 1) return; const tt = e.touches[0]; gStart(tt.clientY, tt.clientX, !!e.target.closest('#handle')); }, { passive: true });
sheet.addEventListener('touchmove', (e) => { const tt = e.touches[0]; gMove(tt.clientY, tt.clientX, e); }, { passive: false });
sheet.addEventListener('touchend', gEnd); sheet.addEventListener('touchcancel', gEnd);
$('#handle').addEventListener('mousedown', (e) => {
  gStart(e.clientY, e.clientX, true);
  const mm = (ev) => gMove(ev.clientY, ev.clientX, ev), mu = () => { removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); gEnd(); };
  addEventListener('mousemove', mm); addEventListener('mouseup', mu);
});
sheet.addEventListener('click', (e) => { if (sheet.dataset.justDragged) { e.stopPropagation(); e.preventDefault(); } }, true);

/* ---------- Mapa ---------- */
const SPAIN = [[-9.4, 36.0], [3.4, 43.8]];
const dark = matchMedia('(prefers-color-scheme: dark)').matches;
let map, markers = {}, meMarker;
function initMap() {
  map = new maplibregl.Map({ container: 'map', style: `https://tiles.openfreemap.org/styles/${dark ? 'dark' : 'positron'}`,
    bounds: SPAIN, fitBoundsOptions: { padding: pad('peek') }, attributionControl: false, dragRotate: false, pitchWithRotate: false });
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.AttributionControl({ compact: true }), 'top-left');
  CITIES.forEach((c, i) => {
    const el = document.createElement('div'); el.className = 'mk';
    el.innerHTML = `<button class="pin enter" style="animation-delay:${i * 40}ms" aria-label="${esc(c.name)}"></button><b>${esc(short(c))}</b>`;
    el.firstChild.onclick = (e) => { e.stopPropagation(); openCity(c.id); };
    markers[c.id] = new maplibregl.Marker({ element: el, anchor: 'top', offset: [0, -13] }).setLngLat([c.ll[1], c.ll[0]]).addTo(map);
  });
  const lab = () => app.classList.toggle('labels', map.getZoom() >= 5.6);
  map.on('zoom', lab); lab();
  paintPins();
}
function paintPins() {
  for (const [id, m] of Object.entries(markers)) {
    const p = m.getElement().firstChild;
    p.classList.toggle('got', !!stamps[id]); p.classList.toggle('sel', id === openId);
    p.innerHTML = stamps[id] ? `<svg viewBox="0 0 24 24">${P.check}</svg>` : '';
  }
}
const fitSpain = (st = 'peek') => map?.fitBounds(SPAIN, { padding: pad(st), duration: 700 });

/* ---------- Panel: lista ---------- */
let openId = null;
function renderList(anim) {
  openId = null; paintPins();
  const n = count();
  body.innerHTML = `<div class="${anim ? 'swap' : ''}"><div class="s-head"><h2>${t('listTitle')}</h2><span>${t('countShort', { n })}</span></div>
    <div class="bar"><b style="width:${(n / 15) * 100}%"></b></div>
    <ul class="rows">${CITIES.map((c) => { const s = stamps[c.id]; return `<li class="row" data-city="${c.id}"><span class="mini">${cityStamp(c, s?.date)}</span>
      <div class="r-info"><b>${esc(c.name)}</b><small class="${s ? 'got' : ''}">${s ? t('stampedOn', { d: fmt(s.date) }) : `${esc(c.region)} · ${c.year}`}</small></div><span class="chev"></span></li>`; }).join('')}</ul></div>`;
  body.scrollTop = 0;
}

/* ---------- Panel: ficha de ciudad ---------- */
const wikiCache = {};
async function wiki(title, lang) {
  const k = title + lang; if (wikiCache[k]) return wikiCache[k];
  const api = (l, q) => fetch(`https://${l}.wikipedia.org/w/api.php?format=json&origin=*&action=query&redirects=1&${q}`).then((r) => r.json());
  const props = `prop=pageimages|extracts|langlinks&piprop=thumbnail&pithumbsize=900&exintro=1&explaintext=1&exsentences=3&lllang=${lang === 'es' ? 'en' : lang}`;
  let d = await api('es', `${props}&titles=${encodeURIComponent(title)}`), p = Object.values(d.query?.pages || {})[0];
  if (!p || p.missing !== undefined) { d = await api('es', `${props}&generator=search&gsrlimit=1&gsrsearch=${encodeURIComponent(title)}`); p = Object.values(d.query?.pages || {})[0]; }
  if (!p) return null;
  const res = { img: p.thumbnail?.source, text: p.extract, url: `https://es.wikipedia.org/wiki/${encodeURIComponent(p.title)}` };
  const ll = (p.langlinks || []).find((x) => x.lang === lang);
  if (lang !== 'es' && ll) {
    const d2 = await api(lang, `prop=extracts&exintro=1&explaintext=1&exsentences=3&titles=${encodeURIComponent(ll['*'])}`);
    const p2 = Object.values(d2.query?.pages || {})[0];
    if (p2?.extract) { res.text = p2.extract; res.url = `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(ll['*'])}`; }
  }
  return (wikiCache[k] = res);
}
function openCity(id, { fly = true, state = 'half', anim = true } = {}) {
  const c = BY_ID[id], s = stamps[id]; openId = id; paintPins();
  if (tab !== 'map') setTab('map');
  const q = encodeURIComponent(t('office', { c: c.name }));
  body.innerHTML = `<div class="${anim ? 'swap' : ''}"><button class="back" data-act="back">${t('back')}</button>
    <div class="hero"><img id="hero-img" alt="">${s ? `<span class="badge-got">${cityStamp(c, s.date)}</span>` : ''}</div>
    <div class="pd-head"><h2>${esc(c.name)}</h2><small>${esc(c.region)}</small></div>
    <div class="unesco"><img src="img/mark.png" alt=""><div><b>${esc(c.bien)}</b><span>${t('bien', { y: c.year })}</span></div></div>
    <p class="desc" id="desc"><span class="skel" style="display:block"></span><span class="skel" style="display:block;width:80%"></span></p>
    <div class="sec">${t('hitos')}</div><div class="tags">${c.hitos.map((h) => `<span>${esc(h)}</span>`).join('')}</div>
    ${s ? `<div class="sec">${t('passTitle')}</div><div class="got-box">${cityStamp(c, s.date)}<div>${t('stampedOn', { d: fmt(s.date) })}<small>${t('via')[s.via]}</small></div></div>`
      : `<div class="sec">${t('howTitle')}</div><div class="steps"><div><i>${ico('gps', '')}</i><span>${t('howGps')}</span></div><div><i>${ico('qr', '')}</i><span>${t('howQr')}</span></div></div>`}
    <div class="sec">${t('physical')}</div>
    <a class="info-row" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${q}">${ico('pin', '')}<div>${t('office', { c: esc(c.name) })}<small>${t('officeSub')}</small></div><span class="chev"></span></a>
    ${s ? `<button class="link" data-act="unstamp">${t('unstamp')}</button>` : `<button class="cta" data-act="simulate">${ico('play', '')}${t('simulate')}</button>`}</div>`;
  body.scrollTop = 0;
  if (sheet.dataset.state === 'min' || sheet.dataset.state === 'peek' || state === 'full') setSheet(state);
  if (fly && map) map.flyTo({ center: [c.ll[1], c.ll[0]], zoom: 11.5, padding: pad(sheet.dataset.state), duration: 1100, essential: true });
  wiki(c.wiki, getLang()).then((w) => {
    if (openId !== id || !w) return;
    const img = $('#hero-img'); if (w.img && img) { img.onload = () => img.classList.add('ok'); img.src = w.img; }
    $('#desc').innerHTML = `${esc(w.text || '')} <a href="${w.url}" target="_blank" rel="noopener">${t('more')} ↗</a>`;
  }).catch(() => { if (openId === id) $('#desc').textContent = ''; });
}
function closeCity() { renderList(true); setSheet('peek'); fitSpain('peek'); }

/* ---------- Sellar ---------- */
function addStamp(id, via) {
  const c = BY_ID[id]; if (!c) return;
  if (stamps[id]) { toast(t('already', { c: c.name })); return; }
  const before = earned();
  stamps[id] = { date: new Date().toISOString(), via }; save();
  const fresh = earned().filter((b) => !before.includes(b));
  buzz([12, 40, 24]);
  const fx = document.createElement('div'); fx.className = 'fx';
  fx.innerHTML = `${cityStamp(c, stamps[id].date)}<p>${t('stamped', { c: c.name })}<small>${t('fxSub', { v: t('via')[via] })}</small></p>`;
  $('#layer').appendChild(fx); setTimeout(() => fx.remove(), 2400);
  markers[id]?.getElement().firstChild.classList.add('flash');
  renderChrome(); openCity(id, { fly: false, anim: false });
  if (tab !== 'map') renderPage();
  setTimeout(() => { if (fresh.length) toast(`★ ${t('b.' + fresh[fresh.length - 1])[0]}`); if (count() === 15) showDiploma(); }, 2300);
}
const km = (a, b) => { const R = 6371, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r;
  const h = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
function locate() {
  const btn = $('#locate');
  if (!navigator.geolocation) return toast(t('geoErr'));
  btn.classList.add('loading'); buzz(8);
  navigator.geolocation.getCurrentPosition((p) => {
    btn.classList.remove('loading'); btn.classList.add('active');
    const me = [p.coords.latitude, p.coords.longitude];
    if (map) { meMarker ??= new maplibregl.Marker({ element: Object.assign(document.createElement('div'), { className: 'me' }) }); meMarker.setLngLat([me[1], me[0]]).addTo(map); }
    const [c, d] = CITIES.map((x) => [x, km(me, x.ll)]).sort((a, b) => a[1] - b[1])[0];
    if (d <= GPS_RADIUS_KM) { openCity(c.id); addStamp(c.id, 'gps'); }
    else { toast(t('notNear', { c: c.name, d: Math.round(d).toLocaleString(getLang()) }), 3600); map?.flyTo({ center: [me[1], me[0]], zoom: 6, padding: pad(), duration: 900 }); }
  }, () => { btn.classList.remove('loading'); toast(t('geoErr')); }, { enableHighAccuracy: true, timeout: 12000 });
}
function fillDemo() {
  const day = 864e5, order = ['segovia', 'avila', 'toledo', 'alcala', 'cuenca', 'salamanca', 'caceres', 'merida', 'cordoba', 'ubeda', 'baeza', 'santiago', 'tarragona', 'ibiza', 'laguna'];
  let d = new Date(Date.now() - 330 * day); while (d.getDay() !== 6) d = new Date(+d + day);
  stamps = {};
  order.forEach((id, i) => {
    const paired = ['avila', 'merida', 'baeza'].includes(id);
    if (!paired && i) d = new Date(+d + 21 * day);
    const date = new Date(+d + (paired ? day : 0)); date.setHours(11 + (i % 5));
    stamps[id] = { date: date.toISOString(), via: i % 3 === 1 ? 'qr' : 'gps' };
  });
  save(); renderAll();
}

/* ---------- Páginas ---------- */
let tab = 'map';
const TABS = [['map', 'tabMap', 'map'], ['pass', 'tabPass', 'pass'], ['badges', 'tabBadges', 'badge'], ['data', 'tabData', 'data']];
function setTab(k) {
  if (k === tab && k !== 'map') { $('#page-body').scrollTo({ top: 0, behavior: 'smooth' }); return; }
  tab = k; buzz(6);
  app.classList.toggle('on-page', k !== 'map');
  $('#page').hidden = k === 'map';
  renderTabs();
  if (k !== 'map') { renderPage(); $('#page-body').scrollTop = 0; } else map?.resize();
}
function renderTabs() { $('#tabbar').innerHTML = TABS.map(([k, l, i]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${ico(i, '')}${t(l)}</button>`).join(''); }
function renderPage() {
  const pb = $('#page-body'), n = count();
  $('#gear').hidden = false;
  if (tab === 'pass') {
    $('#page-title').textContent = t('passTitle');
    pb.innerHTML = `<p class="lead">${t('passSub')}</p>
      <div class="pp-head"><span>${t('tabPass')} · ${n}/15</span><span>${n < 15 ? t('remaining', { n: 15 - n }) : '★'}</span></div>
      <div class="pp-grid">${CITIES.map((c) => { const s = stamps[c.id]; return `<div class="pp ${s ? 'on' : ''}" data-city="${c.id}">${cityStamp(c, s?.date)}<strong>${esc(short(c))}</strong></div>`; }).join('')}</div>
      <div class="reward">${sticker(0, t('reward'), 'award', n === 15 ? new Date().toISOString() : null)}<div><b>${t('reward')}</b><span>${t('rewardTxt')}</span>
      ${n === 15 ? `<button class="cta sm" data-act="diploma">${t('diploma')}</button>` : ''}</div></div>`;
  } else if (tab === 'badges') {
    const got = earned(), dates = badgeDates();
    $('#page-title').textContent = t('badgesTitle');
    pb.innerHTML = `<p class="lead">${t('badgesSub')}</p><div class="pp-head"><span>${t('badgesTitle')} · ${got.length}/${BADGES.length}</span></div>
      <div class="pp-grid">${BADGES.map(([k, ic], i) => { const [nm, d] = t('b.' + k); const on = got.includes(k);
        return `<div class="pp ${on ? 'on' : ''}">${sticker(i + 2, nm.split(' ')[0], ic, on ? dates[k] : null)}<strong>${esc(nm)}</strong><small>${esc(d)}</small></div>`; }).join('')}</div>`;
  } else if (tab === 'data') {
    $('#page-title').textContent = t('tabData'); $('#gear').hidden = true;
    pb.innerHTML = dataHTML();
  }
}
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
function dataHTML() {
  const r = rng(42), L = getLang(), nf = (v) => v.toLocaleString(L);
  const cityV = CITIES.map((c) => [c.name, Math.round(800 + r() * 2600 + (['toledo', 'segovia', 'salamanca', 'cordoba', 'santiago'].includes(c.id) ? 2200 : 0))]).sort((a, b) => b[1] - a[1]);
  const monthV = [38, 44, 62, 78, 82, 70, 64, 72, 80, 86, 58, 52].map((v) => Math.round(v * (0.9 + r() * 0.2)));
  const total = cityV.reduce((s, [, v]) => s + v, 0), low = [0, 1, 10, 11];
  const off = Math.round((low.reduce((s, i) => s + monthV[i], 0) / monthV.reduce((a, b) => a + b)) * 100);
  const routes = [['Úbeda', 'Baeza', 1240], ['Cáceres', 'Mérida', 980], ['Ávila', 'Segovia', 910], ['Toledo', 'Cuenca', 640], ['Salamanca', 'Ávila', 520]];
  const origin = [['ES', 58], ['FR', 11], ['GB', 8], ['US', 7], ['DE', 6], ['IT', 5], ['MX', 5]];
  const mm = Math.max(...monthV);
  const hb = (rows, m, suf = '') => `<div class="hb">${rows.map(([l, v], i) => `<div><span>${esc(l)}</span><i><b style="width:${(v / m) * 100}%;animation-delay:${i * 40}ms"></b></i><span>${nf(v)}${suf}</span></div>`).join('')}</div>`;
  return `<p class="lead">${t('dataSub')}</p><span class="sim">${t('simData')}</span>
    <div class="kpis"><div class="kpi"><b>${nf(12480)}</b><span>${t('kActive')}</span></div><div class="kpi"><b>${nf(total)}</b><span>${t('kStamps')}</span></div>
    <div class="kpi"><b>${off}%</b><span>${t('kOff')}</span></div><div class="kpi"><b>${(total / 12480).toLocaleString(L, { maximumFractionDigits: 1 })}</b><span>${t('kAvg')}</span></div></div>
    <div class="card"><h3>${t('chMonth')}</h3><div class="cols">${monthV.map((v, i) => `<div class="${low.includes(i) ? 'off' : ''}"><b style="height:${(v / mm) * 100}%;animation-delay:${i * 30}ms"></b>${t('months')[i]}</div>`).join('')}</div>
      <div class="legend"><span><i></i>${t('legend')[0]}</span><span><i class="off"></i>${t('legend')[1]}</span></div></div>
    <div class="card"><h3>${t('chRoutes')}</h3>${hb(routes.map(([a, b, v]) => [`${a} ↔ ${b}`, v]), routes[0][2])}</div>
    <div class="card"><h3>${t('chCity')}</h3>${hb(cityV, cityV[0][1])}</div>
    <div class="card"><h3>${t('chOrigin')}</h3>${hb(origin.map(([k, v]) => [t('countries')[k], v]), 58, '%')}</div>
    <p class="note">${t('dataNote')}</p>`;
}

/* ---------- Capas ---------- */
const layer = $('#layer');
function closeLayer() { layer.querySelector('.veil, .ob')?.remove(); }
function showSettings() {
  layer.innerHTML = `<div class="veil" data-act="close-veil"><div class="card-up"><div class="settings-h"><strong>${t('settings')}</strong><button class="x-btn" data-act="close-veil" aria-label="${t('close')}">×</button></div>
    <div class="sec" style="margin-top:4px">${t('langLbl')}</div><div class="seg">${LANGS.map((l) => `<button data-lang="${l}" class="${l === getLang() ? 'on' : ''}">${{ es: 'Español', en: 'English', fr: 'Français' }[l]}</button>`).join('')}</div>
    <div class="sec">${t('demoLbl')}</div><button class="cta sm" data-act="fill">${t('fillDemo')}</button><button class="cta sm ghost" data-act="reset">${t('reset')}</button></div></div>`;
}
function showDiploma() {
  buzz([20, 60, 20, 60, 40]);
  layer.innerHTML = `<div class="veil center" data-act="close-veil"><div class="diploma"><img class="hero-logo" src="img/logo.png" alt=""><h2>${t('dipTitle')}</h2><p>${t('dipTxt')}</p>
    <div class="mini-grid">${CITIES.map((c, i) => cityStamp(c, stamps[c.id]?.date).replace('<svg', `<svg style="animation-delay:${i * 60}ms"`)).join('')}</div>
    <button class="cta sm" data-act="share">${t('share')}</button><button class="link" data-act="close-veil">${t('close')}</button></div></div>`;
}
function showOnboarding() {
  const art = [['segovia', 18, 10, 0], ['cordoba', 120, 40, 120], ['santiago', 220, 4, 240], ['toledo', 70, 100, 360]];
  const now = new Date().toISOString();
  layer.innerHTML = `<div class="ob"><img class="hero-logo" src="img/logo.png" alt="">
    <div class="ob-art">${art.map(([id, x, y, d]) => cityStamp(BY_ID[id], now).replace('<svg', `<svg style="left:${x}px;top:${y}px;animation-delay:${d + 150}ms"`)).join('')}</div>
    <h1>${t('obTitle')}</h1><p class="lead">${t('obLead')}</p>
    <div class="steps"><div><i>${ico('gps', '')}</i><span>${t('howGps')}</span></div><div><i>${ico('qr', '')}</i><span>${t('howQr')}</span></div><div><i>${ico('award', '')}</i><span>${t('obReward')}</span></div></div>
    <button class="cta" data-act="ob-done">${t('obGo')}</button></div>`;
}

/* ---------- Render general ---------- */
function renderChrome() {
  const n = count();
  $('.ring-fg').style.strokeDashoffset = 100 - (n / 15) * 100;
  $('#ring span').textContent = `${n}/15`;
  $('#lang-btn').textContent = getLang().toUpperCase();
  $('#demo-pill').textContent = t('demo');
  $('#canarias').textContent = 'Canarias';
  document.title = t('app') + ' · Demo';
  renderTabs(); paintPins();
}
function renderAll() {
  renderChrome();
  if (openId) openCity(openId, { fly: false, anim: false }); else renderList();
  if (tab !== 'map') renderPage();
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-tab],[data-lang],[data-city],[data-act],#locate,#lang-btn,#gear,#canarias');
  if (!el) return;
  if (el.id === 'locate') return locate();
  if (el.id === 'gear') return showSettings();
  if (el.id === 'canarias') return openCity('laguna');
  if (el.id === 'lang-btn') { setLang(LANGS[(LANGS.indexOf(getLang()) + 1) % LANGS.length]); return renderAll(); }
  if (el.dataset.tab) return setTab(el.dataset.tab);
  if (el.dataset.lang) { setLang(el.dataset.lang); renderAll(); return showSettings(); }
  if (el.dataset.city) return openCity(el.dataset.city);
  const a = el.dataset.act;
  if (a === 'close-veil' && e.target === el) closeLayer();
  if (a === 'back') closeCity();
  if (a === 'simulate') addStamp(openId, 'demo');
  if (a === 'unstamp') { delete stamps[openId]; save(); renderChrome(); openCity(openId, { fly: false, anim: false }); }
  if (a === 'fill') { closeLayer(); fillDemo(); buzz(10); }
  if (a === 'reset') { stamps = {}; save(); closeLayer(); renderAll(); }
  if (a === 'diploma') showDiploma();
  if (a === 'ob-done') { localStorage.setItem('pp-ob', '1'); layer.querySelector('.ob').style.animation = 'fade-in .25s reverse forwards'; setTimeout(closeLayer, 240); }
  if (a === 'share') { const d = { title: t('dipTitle'), text: t('dipTxt'), url: location.origin }; navigator.share ? navigator.share(d).catch(() => {}) : navigator.clipboard?.writeText(`${d.text} ${d.url}`).then(() => toast('✓')); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (layer.firstChild) closeLayer(); else if (openId) closeCity(); } });

setSheet('peek');
renderAll();
try { initMap(); } catch (e) { console.warn('map', e); }

// QR de oficina de turismo: ?sello=<ciudad>
const qs = new URLSearchParams(location.search).get('sello');
if (qs && BY_ID[qs]) { history.replaceState(null, '', location.pathname); localStorage.setItem('pp-ob', '1'); openCity(qs); setTimeout(() => addStamp(qs, 'qr'), 500); }
else if (!localStorage.getItem('pp-ob')) showOnboarding();
