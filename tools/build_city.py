"""Aplica la configuración de la ciudad (tools/city.json, única fuente) a los archivos que dependen de ella:
js/city.js (config de la app), cabecera de index.html (bloque <!-- city -->), marca y <h1> de index.html, manifest.webmanifest,
privacy.html (desde tools/templates/privacy.html), redirección de vercel.json y color de acento de css/styles.css.
Uso (desde la raíz): python3 tools/build_city.py [--check]   (--check: no escribe; falla si algo no está al día)."""
import html, json, re, sys

C = json.load(open('tools/city.json'))
SEO, TH = C['seo'], C['theme']
SITE = C['site'].rstrip('/')
e = lambda s: html.escape(s, quote=True)
rgb = lambda h: ','.join(str(int(h.lstrip('#')[i:i + 2], 16)) for i in (0, 2, 4))
changed = []


def write(path, new):
    old = open(path).read()
    if old != new:
        changed.append(path)
        if '--check' not in sys.argv: open(path, 'w').write(new)


# 1) js/city.js: lo que la app necesita en tiempo de ejecución
RUNTIME = ('id', 'name', 'app', 'site', 'theme', 'map', 'files', 'iconic', 'metro_lines', 'text', 'badges')
js = ('// GENERADO por tools/build_city.py desde tools/city.json: no editar a mano (cambia city.json y ejecuta el script).\n'
      '// Todo lo propio de la ciudad está ahí; el resto del código es genérico. Ver docs/NUEVA-CIUDAD.md.\n'
      'window.MP_CITY = ' + json.dumps({k: C[k] for k in RUNTIME if k in C}, ensure_ascii=False, indent=2) + ';\n')
write('js/city.js', js)

# 2) index.html: bloque de cabecera, marca, título inicial y <noscript>
ld = {'@context': 'https://schema.org', '@type': 'WebApplication', 'name': C['app'], 'url': SITE + '/', 'applicationCategory': 'TravelApplication',
      'operatingSystem': 'Web, iOS, Android', 'inLanguage': ['es', 'en'], 'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'EUR'},
      'description': SEO['ld_description']}
head = [f'<meta name="apple-mobile-web-app-title" content="{e(C["app"])}">']
if SEO.get('google_verification'): head.append(f'<meta name="google-site-verification" content="{e(SEO["google_verification"])}">')
head += [f'<meta name="application-name" content="{e(C["app"])}">',
         f'<title>{e(SEO["title"])}</title>',
         f'<meta name="description" content="{e(SEO["description"])}">',
         f'<link rel="canonical" href="{SITE}/">',
         '<meta property="og:type" content="website">',
         f'<meta property="og:site_name" content="{e(C["app"])}">',
         f'<meta property="og:title" content="{e(SEO["title"])}">',
         f'<meta property="og:description" content="{e(SEO["og_description"])}">',
         f'<meta property="og:url" content="{SITE}/">',
         f'<meta property="og:image" content="{SITE}/icons/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">',
         '<meta property="og:locale" content="es_ES">',
         '<meta name="twitter:card" content="summary_large_image">',
         '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False, separators=(',', ':')) + '</script>']
s = open('index.html').read()
m = re.search(r'(  <!-- city:[^\n]*-->\n).*?\n(  <!-- /city -->)', s, re.S)
if not m: raise SystemExit('index.html: falta el bloque <!-- city --> … <!-- /city -->')
s = s[:m.start()] + m.group(1) + ''.join(f'  {l}\n' for l in head) + m.group(2) + s[m.end():]
s = re.sub(r'(<div class="brand"><img[^>]*>)[^<]*(</div>)', lambda m: m.group(1) + e(C['app']) + m.group(2), s, count=1)
s = re.sub(r'(<h1 id="title" data-i18n="title.home">)[^<]*(</h1>)', lambda m: m.group(1) + e(C['text']['es']['title.home']) + m.group(2), s, count=1)
s = re.sub(r'(<noscript><a href="/lugares/">)[^<]*(</a>)', lambda m: m.group(1) + e(SEO['noscript']) + m.group(2), s, count=1)
write('index.html', s)

# 3) manifest.webmanifest
s = open('manifest.webmanifest').read()
for k, v in (('name', C['app']), ('short_name', C['app']), ('description', SEO['manifest_description']), ('theme_color', TH['accent'])):
    s = re.sub(rf'("{k}": )"[^"]*"', lambda m: m.group(1) + json.dumps(v, ensure_ascii=False), s, count=1)
write('manifest.webmanifest', s)

# 4) privacy.html desde la plantilla
t = open('tools/templates/privacy.html').read()
for k in ('app', 'name', 'contact'):
    t = t.replace('{{' + ('city' if k == 'name' else k) + '}}', C[k])
write('privacy.html', t)

# 5) vercel.json: el dominio *.vercel.app redirige al dominio propio
s = open('vercel.json').read()
s = re.sub(r'("type": "host",\s*"value": )"[^"]*"', lambda m: m.group(1) + json.dumps(C['vercel_host']), s, count=1)
s = re.sub(r'("destination": )"https?://[^"/]+/:path\*"', lambda m: m.group(1) + json.dumps(SITE + '/:path*'), s, count=1)
write('vercel.json', s)

# 6) css/styles.css: color de acento (claro y oscuro)
s = open('css/styles.css').read()
for key in ('accent', 'accent_dark'):
    s = re.sub(rf'--red: #[0-9A-Fa-f]{{6}}; --red-a: [\d,]+;( /\* city:{key}[ *])',
               lambda m: f'--red: {TH[key]}; --red-a: {rgb(TH[key])};{m.group(1)}', s, count=1)
write('css/styles.css', s)

if '--check' in sys.argv:
    if changed: raise SystemExit('No están al día con tools/city.json: ' + ', '.join(changed) + ' → python3 tools/build_city.py')
    print('ok: todo al día con tools/city.json')
else:
    print('actualizados:', ', '.join(changed) if changed else 'nada (ya estaba al día)')
