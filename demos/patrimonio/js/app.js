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
    <text x="70" y="${rect ? 45 : label.length > 8 ? 42 : 39}" text-anchor="middle" class="pp-city"${label.length > 8 ? ` style="font-size:10px" textLength="${rect ? 88 : 72}" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(label.toUpperCase())}</text>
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
  return { top, bottom: pb, left: 22, right: 22 };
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
const SPAIN = [[-9.0, 37.5], [1.9, 43.1]];   // encuadre de las 14 ciudades peninsulares + Ibiza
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
  map.on('moveend', canBtn);
  map.once('load', () => document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'));
  map.on('click', (e) => { if (e.originalEvent.target.closest?.('.mk')) return; if (openId) closeCity(); else fitRegion(); });
  paintPins();
}
function paintPins() {
  for (const [id, m] of Object.entries(markers)) {
    const p = m.getElement().firstChild;
    p.classList.toggle('got', !!stamps[id]); p.classList.toggle('sel', id === openId);
    p.innerHTML = stamps[id] ? `<svg viewBox="0 0 24 24">${P.check}</svg>` : '';
  }
}
const CANARIAS = [[-18.2, 27.6], [-13.4, 29.4]];
const inCanarias = () => map && map.getCenter().lng < -12.5;
const off = (st) => { const q = pad(st); return [0, (q.top - q.bottom) / 2]; };   // desplazamiento puntual (padding en flyTo se queda guardado y rompe fitBounds)
const fitSpain = (st = 'peek', b = SPAIN) => map?.fitBounds(b, { padding: pad(st), duration: 700 });
const fitRegion = (st = 'peek') => fitSpain(st, inCanarias() ? CANARIAS : SPAIN);
const canBtn = () => { $('#canarias').textContent = inCanarias() ? t('peninsula') : 'Canarias'; };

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
    ${s ? `<button class="cta done" data-act="noop">${ico('check', '')}${t('stampedBtn')} · ${fmt(s.date)}</button>` : `<button class="cta big" data-act="stamp">${ico('pass', '')}${t('stampBtn')}</button>`}
    <div class="unesco"><img src="img/mark.png" alt=""><div><b>${esc(c.bien)}</b><span>${t('bien', { y: c.year })}</span></div></div>
    <p class="desc" id="desc"><span class="skel" style="display:block"></span><span class="skel" style="display:block;width:80%"></span></p>
    <div class="sec">${t('hitos')}</div><div class="tags">${c.hitos.map((h) => `<span>${esc(h)}</span>`).join('')}</div>
    ${s ? `<div class="sec">${t('passTitle')}</div><div class="got-box">${cityStamp(c, s.date)}<div>${t('stampedOn', { d: fmt(s.date) })}<small>${t('via')[s.via]}</small></div></div>`
      : `<div class="sec">${t('howTitle')}</div><div class="steps"><div><i>${ico('gps', '')}</i><span>${t('howGps')}</span></div><div><i>${ico('qr', '')}</i><span>${t('howQr')}</span></div></div>`}
    <div class="sec">${t('physical')}</div>
    <a class="info-row" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${q}">${ico('pin', '')}<div>${t('office', { c: esc(c.name) })}<small>${t('officeSub')}</small></div><span class="chev"></span></a>
    ${s ? `<button class="link" data-act="unstamp">${t('unstamp')}</button>` : ''}</div>`;
  body.scrollTop = 0;
  if (sheet.dataset.state === 'min' || sheet.dataset.state === 'peek' || state === 'full') setSheet(state);
  if (fly && map) map.flyTo({ center: [c.ll[1], c.ll[0]], zoom: 11.5, offset: off(sheet.dataset.state), duration: 1100, essential: true });
  wiki(c.wiki, getLang()).then((w) => {
    if (openId !== id || !w) return;
    const img = $('#hero-img'); if (w.img && img) { img.onload = () => img.classList.add('ok'); img.src = w.img; }
    $('#desc').innerHTML = `${esc(w.text || '')} <a href="${w.url}" target="_blank" rel="noopener">${t('more')} ↗</a>`;
  }).catch(() => { if (openId === id) $('#desc').textContent = ''; });
}
function closeCity() { renderList(true); setSheet('peek'); fitRegion('peek'); }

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
    else { toast(t('notNear', { c: c.name, d: Math.round(d).toLocaleString(getLang()) }), 3600); map?.flyTo({ center: [me[1], me[0]], zoom: 6, offset: off(), duration: 900 }); }
  }, () => { btn.classList.remove('loading'); toast(t('geoErr')); }, { enableHighAccuracy: true, timeout: 12000 });
}
function stampHere(id) {
  const c = BY_ID[id], btn = body.querySelector('[data-act=stamp]');
  btn?.classList.add('loading'); buzz(8);
  const demo = (d) => { addStamp(id, 'demo'); if (d != null) setTimeout(() => toast(t('demoStamp', { c: c.name, d: Math.round(d).toLocaleString(getLang()) }), 3200), 2500); };
  if (!navigator.geolocation) return demo();
  navigator.geolocation.getCurrentPosition((p) => {
    const d = km([p.coords.latitude, p.coords.longitude], c.ll);
    d <= GPS_RADIUS_KM ? addStamp(id, 'gps') : demo(d);
  }, () => demo(), { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 });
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
const TABS = [['pass', 'tabPass', 'pass'], ['map', 'tabMap', 'map'], ['badges', 'tabBadges', 'badge']];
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
  }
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
// Bienvenida por pasos (como Madrid Passport): deslizar o «Continuar», puntos de progreso, ilustración animada en cada paso
function spainSVG() {
  const pen = CITIES.filter((c) => c.id !== 'laguna'), x = (l) => ((l + 9.6) / 13.4) * 260 + 10, y = (l) => (43.9 - l) * 25.3 + 10;
  const coast = [[-9.3, 43.0], [-8.0, 43.7], [-5.8, 43.6], [-3.8, 43.45], [-1.8, 43.4], [0.7, 42.8], [3.2, 42.4], [3.2, 41.9], [2.1, 41.3], [0.9, 41.0], [0.2, 40.0], [-0.3, 39.4], [0.2, 38.8], [-0.5, 38.3], [-0.8, 37.6], [-1.6, 37.3], [-2.1, 36.7], [-4.4, 36.7], [-5.6, 36.0], [-6.3, 36.8], [-7.4, 37.2], [-8.9, 37.0], [-8.8, 38.5], [-9.5, 38.8], [-8.9, 40.2], [-8.7, 41.8], [-8.9, 42.5]];
  return `<svg viewBox="0 0 280 262" class="ob-spain" aria-hidden="true"><path class="ob-pen" d="M${coast.map(([lo, la]) => `${x(lo).toFixed(1)},${y(la).toFixed(1)}`).join('L')}Z"/>${pen.map((c, i) => `<circle cx="${x(c.ll[1]).toFixed(1)}" cy="${y(c.ll[0]).toFixed(1)}" r="9" style="--n:${i}"/>`).join('')}
    <rect x="8" y="228" width="66" height="28" rx="8" class="ob-inset"/><circle cx="40" cy="242" r="7" style="--n:15"/></svg>`;
}
const OB_GPS = `<svg viewBox="0 0 260 230" class="ob-gps" aria-hidden="true">
  <circle cx="130" cy="118" r="88" fill="var(--acc)" fill-opacity=".08"/><circle class="ob-ring" cx="130" cy="118" r="88" fill="none" stroke="var(--acc)" stroke-width="2" stroke-dasharray="7 7"/>
  <g class="ob-me"><circle r="22" fill="#0E9F94" fill-opacity=".18"/><circle r="11" fill="#0E9F94" stroke="#fff" stroke-width="4"/></g></svg>`;
const OB_QR = `<svg viewBox="0 0 160 160" class="ob-qr" aria-hidden="true"><rect x="8" y="8" width="144" height="144" rx="22" fill="var(--bg)" stroke="var(--line)" stroke-width="3"/>
  <g fill="var(--ink)"><path d="M28 28h36v36H28zM96 28h36v36H96zM28 96h36v36H28z" fill="none" stroke="var(--ink)" stroke-width="8"/><rect x="40" y="40" width="12" height="12"/><rect x="108" y="40" width="12" height="12"/><rect x="40" y="108" width="12" height="12"/>
  <rect x="96" y="96" width="12" height="12"/><rect x="120" y="96" width="12" height="12"/><rect x="108" y="108" width="12" height="12"/><rect x="96" y="120" width="12" height="12"/><rect x="120" y="120" width="12" height="12"/><rect x="76" y="28" width="10" height="10"/><rect x="76" y="76" width="10" height="10"/><rect x="28" y="76" width="10" height="10"/></g>
  <rect class="ob-scan" x="14" y="20" width="132" height="4" rx="2" fill="#0E9F94"/></svg>`;
function showOnboarding() {
  const now = new Date().toISOString();
  const st = (id, cls) => `<span class="ob-st ${cls}">${cityStamp(BY_ID[id], now)}</span>`;
  const ills = [spainSVG(), OB_GPS + st('segovia', 'g'), OB_QR + st('cordoba', 'q'),
    `<div class="ob-pile">${st('santiago', 'p1')}${st('toledo', 'p2')}${st('salamanca', 'p3')}<span class="ob-st p4">${sticker(0, t('reward'), 'award', now)}</span></div>`];
  layer.innerHTML = `<div class="ob" role="dialog" aria-modal="true"><button class="ob-skip" data-act="ob-done">${t('ob.skip')}</button>
    <div class="ob-track" id="ob-track">${ills.map((ill, i) => `<section class="ob-slide ${i ? '' : 'on'}"><div class="ob-ill"><span class="ob-blob"></span>${ill}</div>
      ${i ? '' : '<img class="ob-logo" src="img/logo.png" alt="">'}<h1>${t('ob.t' + (i + 1))}</h1><p>${t('ob.d' + (i + 1))}</p></section>`).join('')}</div>
    <div class="ob-foot"><div class="ob-dots">${ills.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div><button class="cta" id="ob-next">${t('ob.next')}</button></div></div>`;
  const tr = $('#ob-track'), slides = [...tr.children], dots = [...layer.querySelectorAll('.ob-dots i')], next = $('#ob-next');
  let idx = 0;
  const paint = () => { slides.forEach((s, i) => s.classList.toggle('on', i === idx)); dots.forEach((d, i) => d.classList.toggle('on', i === idx));
    next.textContent = idx === ills.length - 1 ? t('ob.start') : t('ob.next'); layer.querySelector('.ob-skip').style.visibility = idx === ills.length - 1 ? 'hidden' : ''; };
  tr.addEventListener('scroll', () => { const i = Math.round(tr.scrollLeft / tr.clientWidth); if (i !== idx) { idx = i; paint(); buzz(5); } }, { passive: true });
  next.onclick = () => idx < ills.length - 1 ? tr.scrollTo({ left: (idx + 1) * tr.clientWidth, behavior: 'smooth' }) : finishOb();
}
function finishOb() { localStorage.setItem('pp-ob', '1'); const ob = layer.querySelector('.ob'); if (!ob) return; ob.classList.add('out'); setTimeout(closeLayer, 300); }

/* ---------- Escritorio: paneles a los lados del móvil (presentación para el Grupo) ---------- */
function renderDesk() {
  const D = t('desk');
  $('#desk-l').innerHTML = `<img class="desk-logo" src="img/logo.png" alt="Ciudades Patrimonio de la Humanidad de España"><span class="desk-eye">${D.eyebrow}</span>
    <h1>${D.title}</h1><p>${D.lead}</p><div class="desk-head">${D.head}</div>
    ${[['t1', 'pass', 'try-stamp'], ['t2', 'map', 'try-pass'], ['t3', 'award', 'try-all']].map(([k, i, a], n) => `<button class="try" data-act="${a}"><span class="try-n">${n + 1}</span><span><b>${D[k][0]}</b><small>${D[k][1]}</small></span><span class="chev"></span></button>`).join('')}`;
  $('#desk-r').innerHTML = `<div class="qr-card"><img src="img/qr.svg" alt="QR"><b>${D.qrT}</b><small>${D.qrS}</small></div>
    <div class="sign"><b>Antonio Bastos de Córdoba</b><span>${D.role}</span><a href="https://www.madridpassport.com" target="_blank" rel="noopener">madridpassport.com ↗</a></div>`;
}
function tryStamp() {
  closeLayer(); localStorage.setItem('pp-ob', '1');
  if (stamps.toledo) { delete stamps.toledo; save(); renderChrome(); }
  setTab('map'); openCity('toledo'); setTimeout(() => addStamp('toledo', 'qr'), 900);
}
function tryPass() { closeLayer(); localStorage.setItem('pp-ob', '1'); if (!count()) fillDemo(); setTab('pass'); }
function tryAll() { closeLayer(); localStorage.setItem('pp-ob', '1'); fillDemo(); setTab('badges'); setTimeout(showDiploma, 900); }

/* ---------- Render general ---------- */
function renderChrome() {
  const n = count();
  $('.ring-fg').style.strokeDashoffset = 100 - (n / 15) * 100;
  $('#ring span').textContent = `${n}/15`;
  $('#lang-btn').textContent = getLang().toUpperCase();
  $('#demo-pill').textContent = t('demo');
  canBtn();
  document.title = t('app') + ' · Demo';
  renderTabs(); paintPins();
}
function renderAll() {
  renderChrome(); renderDesk();
  if (openId) openCity(openId, { fly: false, anim: false }); else renderList();
  if (tab !== 'map') renderPage();
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-tab],[data-lang],[data-city],[data-act],#locate,#lang-btn,#gear,#canarias');
  if (!el) return;
  if (el.id === 'locate') return locate();
  if (el.id === 'gear') return showSettings();
  if (el.id === 'canarias') { if (openId) { renderList(true); setSheet('peek'); } return fitSpain('peek', inCanarias() ? SPAIN : CANARIAS); }
  if (el.id === 'lang-btn') { setLang(LANGS[(LANGS.indexOf(getLang()) + 1) % LANGS.length]); return renderAll(); }
  if (el.dataset.tab) return setTab(el.dataset.tab);
  if (el.dataset.lang) { setLang(el.dataset.lang); renderAll(); return showSettings(); }
  if (el.dataset.city) return openCity(el.dataset.city);
  const a = el.dataset.act;
  if (a === 'close-veil' && e.target === el) closeLayer();
  if (a === 'back') closeCity();
  if (a === 'stamp') stampHere(openId);
  if (a === 'unstamp') { delete stamps[openId]; save(); renderChrome(); openCity(openId, { fly: false, anim: false }); }
  if (a === 'fill') { closeLayer(); fillDemo(); buzz(10); }
  if (a === 'reset') { stamps = {}; save(); closeLayer(); renderAll(); }
  if (a === 'diploma') showDiploma();
  if (a === 'try-stamp') tryStamp();
  if (a === 'try-pass') tryPass();
  if (a === 'try-all') tryAll();
  if (a === 'ob-done') finishOb();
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
