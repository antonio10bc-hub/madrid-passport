// Estado compartido de la app. Los módulos leen y escriben S.*; las colecciones se rellenan en geo.js.
export const KEY = 'mp.visits.v1', KEY_BADGES = 'mp.badges.v1';
// visits: { placeId: { lvl, t, gpsAt, gps } } y también barrios: { 'b:<barrioId>': { lvl, t, gpsAt } }
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };

export const S = {
  visits: read(KEY), badges: read(KEY_BADGES),
  view: { type: 'home' },            // home | district | place
  query: '', typeFilter: null, statusFilter: 'all', selId: null, myPos: null,
  tab: 'map',
  sort: 'zone',                       // orden de la lista del distrito: zone | near | todo
};
// Lugares fusionados (id duplicado → id que se queda): se pasan visitas, favoritos y «quiero ir»
const MERGED = { vallehermoso: 'mercado-vallehermoso' };
for (const [from, to] of Object.entries(MERGED)) for (const k of ['', 'f:', 'w:']) {
  if (S.visits[k + from]) { S.visits[k + to] ||= S.visits[k + from]; delete S.visits[k + from]; try { localStorage.setItem(KEY, JSON.stringify(S.visits)); } catch {} }
}
try { S.badgeView = localStorage.getItem('mp.bview') === 'stamps' ? 'stamps' : 'types'; } catch { S.badgeView = 'types'; }
try { const so = localStorage.getItem('mp.sort'); if (['zone', 'near', 'todo'].includes(so)) S.sort = so; } catch {}
try { localStorage.removeItem('mp.debug'); localStorage.removeItem('mp.fake'); } catch {}   // restos del antiguo modo debug

export const PLACES = window.PLACES;
export const BYID = Object.fromEntries(PLACES.map((p) => [p.id, p]));
// Lugares dentro de otro (parent en tools/places.tsv): Retiro → Palacio de Cristal, Plaza Mayor → Casa de la Panadería…
export const CHILDREN = {};
PLACES.forEach((p) => p.parent && BYID[p.parent] && (CHILDREN[p.parent] ||= []).push(p));
export const DISTRICTS = [];         // { id, name, short, fid, feature, bbox, label, places, barrios, ini }
export const BARRIOS = [];           // { id, name, district, fid, bbox, places }
export const districtOf = {};        // placeId -> distrito
export const barrioOf = {};          // placeId -> barrio

export const lvl = (id) => S.visits[id]?.lvl || 0;
export const progress = (places) => ({ done: places.filter((p) => lvl(p.id) > 0).length, gps: places.filter((p) => lvl(p.id) === 2).length, total: places.length });
// Barrio: el nivel guardado (marcado a mano o GPS dentro del barrio) o el de sus lugares visitados
export const bKey = (b) => 'b:' + b.id;
export const blvl = (b) => Math.max(lvl(bKey(b)), ...b.places.map((p) => lvl(p.id)), 0);
export const bprogress = (barrios) => ({ done: barrios.filter((b) => blvl(b) > 0).length, gps: barrios.filter((b) => blvl(b) === 2).length, total: barrios.length });
// Listas del usuario: favoritos ('f:<id>') y quiero ir ('w:<id>'), guardadas junto a las visitas (se sincronizan igual)
export const inList = (k, id) => !!S.visits[`${k}:${id}`];
export const listPlaces = (k) => PLACES.filter((p) => inList(k, p.id));
export const districtDone = (d) => d.places.length > 0 && d.places.every((p) => lvl(p.id) > 0);

export const currentDistrict = () => (S.view.type === 'district' ? DISTRICTS.find((d) => d.id === S.view.id) : S.view.type === 'place' ? districtOf[S.view.id] : null);

// Cambios con fecha (clave '~mod': { clave: ms }) para que al sincronizar un borrado no «resucite» desde otro dispositivo
export const MOD = '~mod';
const stampMod = (k) => { (S.visits[MOD] ||= {})[k] = Date.now(); };
export function setV(k, v) { S.visits[k] = v; stampMod(k); }
export function delV(k) { delete S.visits[k]; stampMod(k); }

export function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(S.visits)); localStorage.setItem(KEY_BADGES, JSON.stringify(S.badges)); } catch {}
}
const listeners = [];
export const onSave = (fn) => listeners.push(fn);
export function save() { persist(); listeners.forEach((fn) => fn()); }
