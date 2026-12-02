"""Prepara una copia (fork) de este repo para otra ciudad: escribe tools/city.json desde tools/templates/city.json
y vacía los datos de lugares de la ciudad anterior. Guía completa: docs/NUEVA-CIUDAD.md.
Uso (desde la raíz de la copia):
  python3 tools/new_city.py --id sevilla --name Sevilla --site https://www.sevillapassport.com [--app "Sevilla Passport"] --confirm
Sin --confirm solo muestra lo que haría (borra el catálogo actual: no ejecutarlo en el repo de Madrid)."""
import argparse, json, os, re

ap = argparse.ArgumentParser()
ap.add_argument('--id', required=True, help='slug en minúsculas, p. ej. sevilla')
ap.add_argument('--name', required=True)
ap.add_argument('--site', required=True, help='URL pública, sin barra final')
ap.add_argument('--app', help='nombre de la app (por defecto «<Nombre> Passport»)')
ap.add_argument('--confirm', action='store_true')
a = ap.parse_args()
if not re.fullmatch(r'[a-z0-9-]+', a.id): raise SystemExit('--id: solo minúsculas, números y guiones')
app = a.app or f'{a.name} Passport'
vals = {'id': a.id, 'name': a.name, 'app': app, 'APP': app.upper(), 'site': a.site.rstrip('/')}

tpl = open('tools/templates/city.json').read()
for k, v in vals.items(): tpl = tpl.replace('{{' + k + '}}', v)
json.loads(tpl)  # plantilla válida

RESET = {  # archivo → contenido vacío
    'tools/places.tsv': 'id\tname\ttype\tzone\twiki\tparent\n',
    'tools/wiki.json': '{}\n', 'tools/coords.json': '{}\n', 'tools/district_override.json': '{}\n',
    'tools/manual.json': json.dumps({'_info': json.load(open('tools/manual.json')).get('_info', '')}, ensure_ascii=False, indent=1) + '\n',
}
DELETE = ['js/data.js', 'tools/validacion-lugares.json']
print(f'Ciudad: {a.name} ({a.id}) · app «{app}» · {vals["site"]}')
print('Escribe: tools/city.json · vacía:', ', '.join(RESET), '· borra:', ', '.join(p for p in DELETE if os.path.exists(p)))
if not a.confirm: raise SystemExit('(simulación: añade --confirm para aplicarlo)')

open('tools/city.json', 'w').write(tpl)
for p, c in RESET.items(): open(p, 'w').write(c)
for p in DELETE:
    if os.path.exists(p): os.remove(p)
print('''Hecho. Siguientes pasos (docs/NUEVA-CIUDAD.md):
  1. Rellenar los TODO de tools/city.json (mapa, contacto, colores, metro…) y poner los límites en data/*.geojson.
  2. python3 tools/build_city.py
  3. Lugares en tools/places.tsv → python3 tools/wiki_fetch.py → python3 tools/build_data.py → python3 tools/build_seo.py
  4. iconic en city.json, js/config.js (Supabase propio), iconos y og (make_icons.py, render_og.js), tests.''')
