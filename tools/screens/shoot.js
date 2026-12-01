// Capturas reales de la web en producción (390×844, iPhone 14) para presentaciones. Uso: node tools/screens/shoot.js
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'https://www.madridpassport.com/';
const OUT = 'screens';
const SOL = { latitude: 40.41694, longitude: -3.70361 };
const DAY = 864e5, now = Date.now();
// Progreso de demostración (un viajero de ejemplo): mezcla de «he estado» (1) y GPS (2)
const DEMO = ['puerta-sol', 'plaza-mayor', 'san-miguel', 'san-gines', 'gran-via', 'metropolis', 'palacio-real', 'almudena', 'plaza-oriente',
  'sabatini', 'teatro-real', 'cava-baja', 'rastro', 'reina-sofia', 'santa-ana', 'thyssen', 'caixaforum', 'cibeles', 'cristal', 'estanque',
  'prado', 'botanico', 'atocha', 'colon', 'plaza-chueca', 'dos-mayo', 'sorolla', 'debod'];
const visits = {};
DEMO.forEach((id, i) => { visits[id] = { lvl: i % 3 === 1 ? 1 : 2, t: now - i * 1.3 * DAY }; });
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const ctx = async (seed, consent = 'denied', track = false) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'es-ES',
      geolocation: SOL, permissions: ['geolocation'], serviceWorkers: 'block' });
    await c.addInitScript(([seed, v, consent, track]) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      if (!track) localStorage.setItem('mp.noTrack', '1');
      if (consent) localStorage.setItem('mp.consent', consent);
      if (seed) { localStorage.setItem('mp.onboarded', '1'); localStorage.setItem('mp.visits.v1', JSON.stringify(v)); }
    }, [seed, visits, consent, track]);
    return c;
  };
  const shot = async (p, name, wait = 2500) => { await p.waitForTimeout(wait); await p.screenshot({ path: `${OUT}/${name}.png` }); console.log('ok', name); };
  const safe = async (name, fn) => { try { await fn(); } catch (e) { console.log('FAIL', name, e.message); } };

  // Onboarding (usuario nuevo)
  await safe('onboarding', async () => {
    const c = await ctx(false, 'denied'); const p = await c.newPage();
    await p.goto(BASE + '?notrack', { waitUntil: 'networkidle' }); await shot(p, '01-onboarding-1', 3000);
    for (let i = 1; i <= 4; i++) { await p.locator('#ob-next').click(); await shot(p, `01-onboarding-${i + 1}`, 900); }
    for (const q of ['prado', 'cason', 'salon-reinos']) await p.locator(`[data-q="${q}"]`).click();
    await shot(p, '01-onboarding-6', 800); await p.locator('#ob-next').click(); await shot(p, '01-onboarding-7', 2500);
    await c.close();
  });
  // Consentimiento con Maya
  await safe('consent', async () => {
    const c = await ctx(true, null, true); const p = await c.newPage();
    await c.route(/posthog|\/ingest/, (r) => r.abort());   // sin aceptar no se envía nada; por si acaso, bloqueado
    await p.goto(BASE, { waitUntil: 'networkidle' }); await shot(p, '02-consent', 9000); await c.close();
  });
  // Viajero con progreso
  const c = await ctx(true); const p = await c.newPage();
  await safe('home', async () => { await p.goto(BASE + '?notrack', { waitUntil: 'networkidle' }); await shot(p, '03-home', 7000);
    await p.evaluate(() => document.querySelector('.sheet')?.scrollTo?.(0, 400)); });
  await safe('share', async () => { await p.locator('#share').click(); await shot(p, '12-compartir', 3000); });
  await safe('distrito', async () => { await p.goto(BASE + '?notrack&d=centro', { waitUntil: 'networkidle' }); await shot(p, '04-distrito-centro', 6000); });
  await safe('distrito2', async () => { await p.goto(BASE + '?notrack&d=usera', { waitUntil: 'networkidle' }); await shot(p, '05-distrito-usera', 6000); });
  await safe('ficha', async () => { await p.goto(BASE + '?notrack&p=prado', { waitUntil: 'networkidle' }); await shot(p, '06-ficha-prado', 7000); });
  await safe('ficha2', async () => { await p.goto(BASE + '?notrack&p=cristal', { waitUntil: 'networkidle' }); await shot(p, '07-ficha-cristal', 7000); });
  await safe('logros', async () => { await p.goto(BASE + '?notrack', { waitUntil: 'networkidle' }); await p.waitForTimeout(4000);
    await p.locator('[data-tab="badges"]').click(); await shot(p, '08-logros', 2500);
    await p.mouse.wheel(0, 700); await shot(p, '09-logros-2', 1500); });
  await safe('diario', async () => { await p.locator('[data-tab="diary"]').click(); await shot(p, '10-diario', 2500); });
  await safe('en', async () => { const c2 = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, locale: 'en-GB', serviceWorkers: 'block' });
    await c2.addInitScript(() => { localStorage.setItem('mp.onboarded', '1'); localStorage.setItem('mp.consent', 'denied'); });
    const q = await c2.newPage(); await q.goto(BASE + '?notrack&p=palacio-real', { waitUntil: 'networkidle' }); await shot(q, '11-ficha-en', 7000); await c2.close(); });
  await b.close();
})();
