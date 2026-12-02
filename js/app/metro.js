// Metro más cercano a un lugar (MP_CITY.files.metro, opcional; generado con tools/metro_fetch.py: [nombre, lat, lng, "1 2 R"]).
import { dist } from './util.js';

let stations = null, loading = null;
export const loadMetro = () => (loading ||= (MP_CITY.files.metro ? fetch(MP_CITY.files.metro) : Promise.reject()).then((r) => r.json()).then((d) => (stations = d)).catch(() => (stations = [])));

// Colores oficiales de las líneas (tools/city.json → metro_lines)
const COLORS = MP_CITY.metro_lines?.colors || {};
const DARK_TEXT = new Set(MP_CITY.metro_lines?.dark_text || []);
export const lineBadge = (l) => `<i class="mline${l === 'R' ? ' r' : ''}" style="background:${COLORS[l] || '#999'};color:${DARK_TEXT.has(l) ? '#111' : '#fff'}">${l}</i>`;

// { name, lines: ['1','2'], d (m), min (a pie) } o null si aún no hay datos o queda a más de 1,5 km
export function nearestMetro(p) {
  if (!stations?.length) return null;
  let best = null;
  for (const [name, lat, lng, ls] of stations) {
    const d = dist(p.coords, [lat, lng]);
    if (!best || d < best.d) best = { name, lines: ls ? ls.split(' ') : [], d };
  }
  if (!best || best.d > 1500) return null;
  best.min = Math.max(1, Math.round((best.d * 1.3) / 80));          // 80 m/min y algo de rodeo por las calles
  return best;
}
