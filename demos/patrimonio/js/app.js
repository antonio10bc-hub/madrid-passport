import { CITIES, BY_ID, PAIRS, GPS_RADIUS_KM } from './data.js';
import { t, getLang, setLang, LANGS } from './i18n.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'pp-stamps';
let stamps = JSON.parse(localStorage.getItem(KEY) || '{}'); // id -> {date, via}
const save = () => localStorage.setItem(KEY, JSON.stringify(stamps));
const count = () => Object.keys(stamps).length;
const fmt = iso => new Date(iso).toLocaleDateString(getLang(), { day: 'numeric', month: 'short', year: 'numeric' });
const rot = id => ((id.charCodeAt(0) * 7 + id.length * 13) % 17) - 8;

const ICON = {
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14"/>',
  pass: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="11" r="3.2"/><path d="M9 17h6"/>',
  badge: '<circle cx="12" cy="9" r="5.5"/><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7"/>',
  data: '<path d="M4 20V10m6 10V4m6 16v-7m4 7H3"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4m6-4v4"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  wave: '<path d="M3 15c3-3 6 3 9 0s6 3 9 0M3 10c3-3 6 3 9 0s6 3 9 0"/>',
  leaf: '<path d="M5 19C5 9 11 5 20 4c-1 9-5 15-15 15Zm0 0 7-7"/>',
  qr: '<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><path d="M14 14h2v2h-2zm4 0h2m-6 4h2m2 0h2v2"/>',
  flag: '<path d="M5 21V4m0 0h11l-2 4 2 4H5"/>',
};
const svg = (k, w = 1.7) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;

/* ---------- logros ---------- */
const season = m => [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0][m];
const satKey = d => { const x = new Date(d); const w = x.getDay(); if (w !== 0 && w !== 6) return null; x.setDate(x.getDate() - (w === 0 ? 1 : 0)); return x.toDateString(); };
const BADGES = [
  ['first', 'flag', s => s.length >= 1],
  ['five', 'star', s => s.length >= 5],
  ['ten', 'star', s => s.length >= 10],
  ['all', 'pass', s => s.length >= 15],
  ['offseason', 'snow', s => s.some(([, v]) => [10, 11, 0, 1].includes(new Date(v.date).getMonth()))],
  ['weekend', 'cal', s => { const m = {}; s.forEach(([, v]) => { const k = satKey(v.date); if (k) m[k] = (m[k] || 0) + 1; }); return Object.values(m).some(n => n >= 2); }],
  ['pair', 'link', () => PAIRS.some(([a, b]) => stamps[a] && stamps[b])],
  ['islands', 'wave', () => stamps.ibiza && stamps.laguna],
  ['seasons', 'leaf', s => new Set(s.map(([, v]) => season(new Date(v.date).getMonth()))).size === 4],
  ['office', 'qr', s => s.some(([, v]) => v.via === 'qr')],
];
const earned = () => { const s = Object.entries(stamps); return BADGES.filter(([, , f]) => f(s)).map(b => b[0]); };

/* ---------- UI básica ---------- */
let toastT;
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2800); }

function addStamp(id, via, date = new Date().toISOString()) {
  const c = BY_ID[id]; if (!c) return;
  if (stamps[id]) { toast(t('already', { c: c.name })); return false; }
  const before = earned();
  stamps[id] = { date, via }; save();
  const nb = earned().filter(b => !before.includes(b));
  toast(via === 'qr' ? t('qrOk', { c: c.name }) : t('stamped', { c: c.name }) + (nb.length ? ' · ' + t(`b.${nb[0]}`)[0] : ''));
  lastStamped = id; render(); return true;
}
let lastStamped = null;

const stampHTML = (c, big) => {
  const s = stamps[c.id];
  return `<div class="stamp ${s ? 'got' : ''} ${s && c.id === lastStamped ? 'pop' : ''}" style="--r:${rot(c.id)}deg" data-city="${c.id}">
    <img src="img/mark.png" alt="">${esc(c.name.replace('San Cristóbal de ', ''))}${s && big !== false ? `<span class="d">${fmt(s.date)}</span>` : ''}</div>`;
};

/* ---------- mapa ---------- */
let map, markers = {};
function initMap() {
  map = new maplibregl.Map({ container: 'map', style: 'https://tiles.openfreemap.org/styles/positron', bounds: [[-9.6, 36.0], [3.6, 43.9]], fitBoundsOptions: { padding: 16 }, attributionControl: { compact: true } });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  CITIES.forEach(c => {
    const el = document.createElement('button'); el.className = 'pin'; el.setAttribute('aria-label', c.name);
    el.onclick = () => openCity(c.id);
    markers[c.id] = new maplibregl.Marker({ element: el }).setLngLat([c.ll[1], c.ll[0]]).addTo(map);
  });
  const b = document.createElement('button'); b.className = 'btn canarias'; b.textContent = 'Canarias ↗';
  b.onclick = () => openCity('laguna');
  $('#map').appendChild(b);
}

/* ---------- vistas ---------- */
function renderMap() {
  const n = count();
  $('#prog-txt').textContent = t('progress', { n });
  $('#prog-bar').style.width = (n / 15 * 100) + '%';
  $('#locate').innerHTML = t('locate');
  $('#cities').innerHTML = CITIES.map(c => `<li data-city="${c.id}" class="${stamps[c.id] ? 'on-stamp' : ''}">
    <span class="dot"><img src="img/mark.png" alt=""></span>
    <div><div class="nm">${esc(c.name)}</div><div class="sub">${esc(c.region)} · ${c.year}</div></div><span class="chev">›</span></li>`).join('');
  Object.entries(markers).forEach(([id, m]) => m.getElement().classList.toggle('got', !!stamps[id]));
}

function renderPass() {
  const n = count();
  $('#v-pass').innerHTML = `<div class="pad"><h2>${t('passTitle')}</h2><p class="lead">${t('passSub')} ${t('progress', { n })}.</p>
    <div class="stamps">${CITIES.map(c => stampHTML(c)).join('')}</div>
    <div class="card"><h3>${t('reward')}</h3><p>${t('rewardTxt')}</p>${n === 15 ? `<button class="btn acc" data-act="diploma">${t('diploma')}</button>` : ''}</div>
    <div class="card"><div class="row"><button class="btn" data-act="fill">${t('fillDemo')}</button><button class="btn ghost" data-act="reset">${t('reset')}</button></div></div></div>`;
}

function renderBadges() {
  const got = earned();
  $('#v-badges').innerHTML = `<div class="pad"><h2>${t('badgesTitle')}</h2><p class="lead">${t('badgesSub')}</p>
    <div class="badges">${BADGES.map(([k, ic]) => { const [n, d] = t(`b.${k}`); return `<div class="badge ${got.includes(k) ? 'got' : ''}"><div class="ic">${svg(ic, 2)}</div><b>${n}</b><span>${d}</span></div>`; }).join('')}</div></div>`;
}

/* datos simulados, deterministas */
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
function renderData() {
  const r = rng(42);
  const cityV = CITIES.map(c => [c.name, Math.round(800 + r() * 2600 + (['toledo', 'segovia', 'salamanca', 'cordoba', 'santiago'].includes(c.id) ? 2200 : 0))]).sort((a, b) => b[1] - a[1]);
  const monthV = [38, 44, 62, 78, 82, 70, 64, 72, 80, 86, 58, 52].map(v => Math.round(v * (0.9 + r() * 0.2)));
  const total = cityV.reduce((s, [, v]) => s + v, 0);
  const offShare = Math.round(([0, 1, 10, 11].reduce((s, i) => s + monthV[i], 0)) / monthV.reduce((a, b) => a + b) * 100);
  const routes = [['Úbeda', 'Baeza', 1240], ['Cáceres', 'Mérida', 980], ['Ávila', 'Segovia', 910], ['Toledo', 'Cuenca', 640], ['Salamanca', 'Ávila', 520]];
  const origin = [['ES', 58], ['FR', 11], ['GB', 8], ['US', 7], ['DE', 6], ['IT', 5], ['MX', 5]];
  const max = cityV[0][1], mm = Math.max(...monthV), rm = routes[0][2];
  const bar = (l, v, m, suf = '') => `<div class="bar"><span class="l">${esc(l)}</span><i><b style="width:${v / m * 100}%"></b></i><span class="v">${v.toLocaleString(getLang())}${suf}</span></div>`;
  $('#v-data').innerHTML = `<div class="pad"><h2>${t('dataTitle')}</h2><p class="lead">${t('dataSub')}</p><span class="sim">${t('simData')}</span>
    <div class="kpis"><div class="kpi"><b>${(12480).toLocaleString(getLang())}</b><span>${t('kActive')}</span></div><div class="kpi"><b>${total.toLocaleString(getLang())}</b><span>${t('kStamps')}</span></div>
    <div class="kpi"><b>${offShare}%</b><span>${t('kOff')}</span></div><div class="kpi"><b>${(total / 12480).toFixed(1).replace('.', getLang() === 'en' ? '.' : ',')}</b><span>${t('kAvg')}</span></div></div>
    <div class="card"><h3>${t('chMonth')}</h3><div class="cols">${monthV.map((v, i) => `<div class="${[0, 1, 10, 11].includes(i) ? 'off' : ''}"><b style="height:${v / mm * 100}%"></b>${t('months')[i]}</div>`).join('')}</div></div>
    <div class="card"><h3>${t('chRoutes')}</h3><div class="bars">${routes.map(([a, b, v]) => bar(`${a} ↔ ${b}`, v, rm)).join('')}</div></div>
    <div class="card"><h3>${t('chCity')}</h3><div class="bars">${cityV.map(([l, v]) => bar(l, v, max)).join('')}</div></div>
    <div class="card"><h3>${t('chOrigin')}</h3><div class="bars">${origin.map(([k, v]) => bar(t('countries')[k], v, 58, '%')).join('')}</div></div>
    <p class="note">${t('dataNote')}</p></div>`;
}

/* ---------- ficha de ciudad ---------- */
const wikiCache = {};
async function wiki(title, lang) {
  const k = title + lang; if (wikiCache[k]) return wikiCache[k];
  const api = (l, q) => fetch(`https://${l}.wikipedia.org/w/api.php?format=json&origin=*&action=query&redirects=1&${q}`).then(r => r.json());
  const props = `prop=pageimages|extracts|langlinks&piprop=thumbnail&pithumbsize=900&exintro=1&explaintext=1&exsentences=3&lllang=${lang === 'es' ? 'en' : lang}`;
  let d = await api('es', `${props}&titles=${encodeURIComponent(title)}`);
  let p = Object.values(d.query?.pages || {})[0];
  if (!p || p.missing !== undefined) { d = await api('es', `${props}&generator=search&gsrlimit=1&gsrsearch=${encodeURIComponent(title)}`); p = Object.values(d.query?.pages || {})[0]; }
  if (!p) return null;
  const res = { img: p.thumbnail?.source, text: p.extract, url: `https://es.wikipedia.org/wiki/${encodeURIComponent(p.title)}` };
  const ll = (p.langlinks || []).find(x => x.lang === lang);
  if (lang !== 'es' && ll) {
    const d2 = await api(lang, `prop=extracts&exintro=1&explaintext=1&exsentences=3&titles=${encodeURIComponent(ll['*'])}`);
    const p2 = Object.values(d2.query?.pages || {})[0];
    if (p2?.extract) { res.text = p2.extract; res.url = `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(ll['*'])}`; }
  }
  return (wikiCache[k] = res);
}

let openId = null;
function openCity(id) {
  const c = BY_ID[id]; openId = id; const s = stamps[id];
  const q = encodeURIComponent(t('office', { c: c.name }));
  $('#sheet').innerHTML = `<div class="ph" id="ph"><button class="x" data-act="close" aria-label="${t('close')}">×</button></div>
  <div class="body"><h2>${esc(c.name)}</h2><div class="reg">${esc(c.region)}</div>
    <div class="unesco"><img src="img/mark.png" alt=""><div><b>${esc(c.bien)}</b>${t('bien', { y: c.year })}</div></div>
    <p class="desc" id="desc">…</p>
    <h3>${t('hitos')}</h3><ul class="hitos">${c.hitos.map(h => `<li>${esc(h)}</li>`).join('')}</ul>
    ${s ? `<div class="got-box">${stampHTML(c, false)}<div>${t('stampedOn', { d: fmt(s.date) })}<br><small style="font-weight:500">${t('via')[s.via]}</small></div></div>` : `
    <h3>${t('howTitle')}</h3><div class="steps"><div><i>1</i>${t('howGps')}</div><div><i>2</i>${t('howQr')}</div></div>`}
    <h3>${t('physical')}</h3>
    <a class="office" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${q}">${svg('pin')}<span>${t('office', { c: esc(c.name) })}</span><span class="chev" style="margin-left:auto;color:#bbb">↗</span></a>
    <div class="row" style="margin-top:18px">${s ? `<button class="btn ghost" data-act="unstamp">${t('unstamp')}</button>` : `<button class="btn acc wide" data-act="simulate">${t('simulate')}</button>`}</div>
  </div>`;
  $('#sheet').classList.add('on'); $('#sheet-bg').classList.add('on'); $('#sheet').scrollTop = 0;
  map?.flyTo({ center: [c.ll[1], c.ll[0]], zoom: id === 'laguna' ? 9 : 7, duration: 900 });
  wiki(c.wiki, getLang()).then(w => {
    if (openId !== id || !w) return;
    if (w.img) $('#ph').style.backgroundImage = `url("${w.img}")`;
    $('#desc').innerHTML = `${esc(w.text || '')} <a href="${w.url}" target="_blank" rel="noopener">${t('more')} ↗</a>`;
  }).catch(() => { if (openId === id) $('#desc').textContent = ''; });
}
const SPAIN = [[-9.6, 36.0], [3.6, 43.9]];
function closeSheet() { if (openId) map?.fitBounds(SPAIN, { padding: 16, duration: 800 }); openId = null; $('#sheet').classList.remove('on'); $('#sheet-bg').classList.remove('on'); }

function showDiploma() {
  $('#sheet').innerHTML = `<div class="diploma"><img src="img/logo.png" alt=""><h2>${t('dipTitle')}</h2><p>${t('dipTxt')}</p>
    <div class="mini">${CITIES.map(c => stampHTML(c, false)).join('')}</div></div>
    <div class="pad row" style="padding-top:0"><button class="btn acc" data-act="share">${t('share')}</button><button class="btn" data-act="close">${t('close')}</button></div>`;
  $('#sheet').classList.add('on'); $('#sheet-bg').classList.add('on');
}

/* ---------- GPS ---------- */
const km = (a, b) => { const R = 6371, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r;
  const h = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
function locate() {
  if (!navigator.geolocation) return toast(t('geoErr'));
  toast(t('locating'));
  navigator.geolocation.getCurrentPosition(p => {
    const me = [p.coords.latitude, p.coords.longitude];
    const [c, d] = CITIES.map(c => [c, km(me, c.ll)]).sort((a, b) => a[1] - b[1])[0];
    if (d <= GPS_RADIUS_KM) { addStamp(c.id, 'gps'); openCity(c.id); }
    else toast(t('notNear', { c: c.name, d: Math.round(d) }));
  }, () => toast(t('geoErr')), { enableHighAccuracy: true, timeout: 12000 });
}

/* demo: 15 sellos repartidos en el último año, con fines de semana y temporada baja */
function fillDemo() {
  const now = Date.now(), day = 864e5;
  const order = ['segovia', 'avila', 'toledo', 'alcala', 'cuenca', 'salamanca', 'caceres', 'merida', 'cordoba', 'ubeda', 'baeza', 'santiago', 'tarragona', 'ibiza', 'laguna'];
  let d = new Date(now - 330 * day); while (d.getDay() !== 6) d = new Date(+d + day);
  stamps = {};
  order.forEach((id, i) => {
    const pairWithPrev = ['avila', 'merida', 'baeza'].includes(id);
    if (!pairWithPrev && i) d = new Date(+d + 21 * day);
    const date = new Date(+d + (pairWithPrev ? day : 0)); date.setHours(11 + (i % 5));
    stamps[id] = { date: date.toISOString(), via: i % 3 === 1 ? 'qr' : 'gps' };
  });
  save(); render();
}

/* ---------- navegación ---------- */
const TABS = [['map', 'tabMap', 'map'], ['pass', 'tabPass', 'pass'], ['badges', 'tabBadges', 'badge'], ['data', 'tabData', 'data']];
let tab = 'map';
function setTab(k) {
  tab = k;
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + k));
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === k));
  if (k === 'map') map?.resize();
  $('#v-' + k).scrollTop = 0;
}
function render() {
  $('#ribbon').textContent = t('demo');
  $('#langs').innerHTML = LANGS.map(l => `<button class="${l === getLang() ? 'on' : ''}" data-lang="${l}">${l}</button>`).join('');
  $('#tabs').innerHTML = TABS.map(([k, l, ic]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${svg(ic)}${t(l)}</button>`).join('');
  document.title = t('app') + ' · Demo';
  renderMap(); renderPass(); renderBadges(); renderData();
  lastStamped = null;
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-tab],[data-lang],[data-city],[data-act],#locate,#sheet-bg');
  if (!el) return;
  if (el.id === 'sheet-bg') return closeSheet();
  if (el.id === 'locate') return locate();
  if (el.dataset.tab) return setTab(el.dataset.tab);
  if (el.dataset.lang) { setLang(el.dataset.lang); render(); if (openId) openCity(openId); return; }
  if (el.dataset.city && !el.closest('.got-box,.diploma')) return openCity(el.dataset.city);
  const a = el.dataset.act;
  if (a === 'close') closeSheet();
  if (a === 'simulate') { addStamp(openId, 'demo'); openCity(openId); }
  if (a === 'unstamp') { delete stamps[openId]; save(); render(); openCity(openId); }
  if (a === 'fill') fillDemo();
  if (a === 'reset' && confirm(t('resetQ'))) { stamps = {}; save(); render(); }
  if (a === 'diploma') showDiploma();
  if (a === 'share') { const d = { title: t('dipTitle'), text: t('dipTxt'), url: location.origin }; navigator.share ? navigator.share(d).catch(() => {}) : navigator.clipboard?.writeText(`${d.text} ${d.url}`).then(() => toast('✓')); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

render();
try { initMap(); renderMap(); } catch (e) { console.warn('map', e); }

// QR de oficina de turismo: ?sello=<ciudad>
const qs = new URLSearchParams(location.search).get('sello');
if (qs && BY_ID[qs]) { history.replaceState(null, '', location.pathname); addStamp(qs, 'qr'); openCity(qs); }
