// 1.228 (SPEC §228; Francisco, 8-12-2026, «Sí, así»; docs/qa/cafe-libreria.md §16.8) · El taller de la trastienda, segunda tanda
// (entrega 3a): tres daños nuevos con su gesto, su herramienta y su sonido (la página rasgada: llevar la tira de papel japonés,
// pincelar el engrudo y asentarla con el dedo; el cuadernillo suelto: la aguja por los cinco agujeros y tirar del hilo; las
// esquinas rotas: doblar la piel en diagonal), hasta 6 daños desde el nivel 7, el hallazgo que aparece entre las páginas (en la
// ficha) y, desde el banco, la caja de los hallazgos y el libro del taller. El servidor simulado aplica las reglas de
// `20270204120000_cafe_taller_segunda.sql`; sin ella, ni caja ni libro. Datos sintéticos (ninguna cuenta real). Emulación: no
// equivale a un móvil real. Capturas y vídeos en qa-report/v1228/.
import { expect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { simularCafe } from './cafeMock';
import { quieto } from './cafeBarra';
import { createMockSupabase } from './mockSupabase';
import { ANA } from './sobreShop';
import { PLANO_INICIAL, cuenta } from '../src/features/edificio/cafe/cafeCatalogo';
import { generoDe } from '../src/features/edificio/cafe/cafeClientes';
import {
  CENTRO_DESGARRO,
  COSIDO,
  DESGARRO,
  ESQUINAS_TAPA,
  LIBRO_TALLER,
  TIRA,
  TIRA_INICIAL,
  esquinasDe,
  semillaEncargo,
} from '../src/features/edificio/cafe/cafeTallerGestos';
import { dayKey } from '../src/domain/dates';
import { alEdificio } from './entrada';

const DIR = join('qa-report', 'v1228');
const tam = (info) => info.project.name.replace(/^(chromium|webkit)-/, '$1-');
const HOY = dayKey();
const AYER = dayKey(new Date(Date.now() - 86400000));
const ANTEAYER = dayKey(new Date(Date.now() - 2 * 86400000));
const libro = (id, title, extra = {}) => ({
  id,
  title,
  author: `Autoría ${id}`,
  status: 'read',
  pageCount: 320,
  currentPage: 320,
  cover: '',
  categories: [],
  publishedDate: '2012',
  addedAt: '2026-10-01T10:00:00.000Z',
  finishedAt: '2026-10-20T10:00:00.000Z',
  quotes: [],
  ...extra,
});
const LIBROS = [
  libro('f', 'El dragón del muelle', { categories: ['Fantasy'] }),
  libro('m', 'Crimen en la lonja', { categories: ['Mystery'] }),
  libro('a', 'Cartas de amor al puerto', { categories: ['Romance'] }),
];
const BALDA = {
  bienvenida: true,
  libros: LIBROS.map((b) => ({
    clave: b.id,
    titulo: b.title,
    genero: generoDe(b),
    caja: 0,
    balda: 1,
  })),
};
const SONIDO = {
  v: 1,
  on: true,
  decided: true,
  legacy: false,
  effects: 40,
  ambience: 15,
  music: 40,
  master: 80,
  ambienceId: 'none',
  musicId: 'tarde',
  lastAmbience: 'none',
  lastMusic: 'tarde',
};
const sonidos = (page) => page.evaluate(() => window.__cafeSonidos ?? []);
const semillas = (s, n) => Array.from({ length: n }, (_, k) => s + k * 7919);
/** Lo que ya se restauró otros días (el Quijote, con su flor prensada, y La isla del tesoro, sin hallazgo). */
const HECHOS = [
  {
    n: 1,
    llega: ANTEAYER,
    libro: 0,
    quien: 0,
    danos: ['polvo', 'arrugas', 'dorado'],
    hecho: true,
    dia_hecho: ANTEAYER,
    estrellas: 3,
    mimo: [2, 2, 2],
    granos: 12,
    reputacion: 30,
    hallazgo: 0,
  },
  {
    n: 2,
    llega: AYER,
    libro: 9,
    quien: 3,
    danos: ['manchas', 'lomo'],
    hecho: true,
    dia_hecho: AYER,
    estrellas: 2,
    mimo: [2, 1],
    granos: 9,
    reputacion: 22,
    hallazgo: null,
  },
];

test.use({ video: { mode: 'on', size: { width: 390, height: 844 } } });

// ── El sonido de las evidencias (Francisco, tras ver la 1.133: los vídeos de Playwright no tienen sonido) ──
/**
 * Antes de cargar la app: todo lo que la página manda a los altavoces se manda también a una grabadora (MediaRecorder, opus).
 * No cambia lo que suena ni cómo; solo escucha. Se apunta cuándo empezó, para cuadrarlo con el vídeo.
 */
async function grabarSonido(page) {
  await page.addInitScript(() => {
    const destinos = new WeakMap();
    const g = (window.__grabacion = { trozos: [], inicio: 0, rec: null });
    const conectar = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (destino, ...resto) {
      const r = conectar.call(this, destino, ...resto);
      try {
        if (destino instanceof AudioDestinationNode && typeof this.context.createMediaStreamDestination === 'function') {
          let md = destinos.get(this.context);
          if (!md) {
            md = this.context.createMediaStreamDestination();
            destinos.set(this.context, md);
            if (!g.rec) {
              g.rec = new MediaRecorder(md.stream, {
                mimeType: 'audio/webm;codecs=opus',
                audioBitsPerSecond: 96000,
              });
              g.rec.ondataavailable = (e) => e.data.size && g.trozos.push(e.data);
              g.rec.start(1000);
              g.inicio = Date.now();
            }
          }
          conectar.call(this, md);
        }
      } catch {
        /* sin grabadora, la prueba sigue igual */
      }
      return r;
    };
  });
}
/** Para la grabadora y devuelve el sonido (base64) y cuándo empezó (ms de la época), o null si no sonó nada. */
async function sonidoGrabado(page) {
  return page.evaluate(async () => {
    const g = window.__grabacion;
    if (!g?.rec) return null;
    await new Promise((r) => {
      g.rec.onstop = r;
      g.rec.stop();
    });
    const blob = new Blob(g.trozos, { type: 'audio/webm' });
    const url = await new Promise((r) => {
      const fr = new FileReader();
      fr.onload = () => r(fr.result);
      fr.readAsDataURL(blob);
    });
    return { b64: String(url).split(',')[1], inicio: g.inicio };
  });
}
/** El ffmpeg que trae Playwright (solo copia pistas, no codifica), o null. */
function ffmpeg() {
  const base = join(process.env.LOCALAPPDATA ?? '', 'ms-playwright');
  try {
    const dir = readdirSync(base)
      .filter((d) => d.startsWith('ffmpeg-'))
      .sort()
      .pop();
    const exe = dir && join(base, dir, process.platform === 'win32' ? 'ffmpeg-win64.exe' : 'ffmpeg-linux');
    return exe && existsSync(exe) ? exe : null;
  } catch {
    return null;
  }
}
/**
 * Guarda el vídeo en `destino` con su sonido: el vídeo, tal cual; el sonido, desplazado lo que tardó en empezar a sonar desde
 * que empezó el vídeo (`t0`, al empezar la prueba). Sin sonido o sin ffmpeg, el vídeo mudo, como siempre.
 */
async function guardarConSonido(video, destino, sonido, t0) {
  const mudo = destino.replace(/\.webm$/, '.mudo.webm');
  await video.saveAs(mudo);
  const exe = ffmpeg();
  if (!sonido || !exe) return renameSync(mudo, destino);
  const pista = destino.replace(/\.webm$/, '.sonido.webm');
  writeFileSync(pista, Buffer.from(sonido.b64, 'base64'));
  try {
    const desfase = Math.max(0, (sonido.inicio - t0) / 1000).toFixed(3);
    execFileSync(exe, ['-y', '-loglevel', 'error', '-i', mudo, '-itsoffset', desfase, '-i', pista, '-map', '0:v', '-map', '1:a', '-c', 'copy', destino]);
    unlinkSync(mudo);
  } catch {
    renameSync(mudo, destino);
  } finally {
    unlinkSync(pista);
  }
}

async function alCafe(page, estado, taller) {
  const mock = createMockSupabase({
    edificio_vecinos: [],
    piso_cuentas: {
      [ANA.id]: { inicio_elegido: true, tickets: 120, sin_raro: 3 },
    },
    piso_inventario: { [ANA.id]: { sillon: 1 } },
  });
  mock.db.profiles.push({
    user_id: ANA.id,
    alias: 'Ana lectora',
    avatar_id: 'gato-lector',
    community_enabled: true,
  });
  mock.db.libraries.push({
    user_id: ANA.id,
    data: { books: LIBROS },
    updated_at: new Date().toISOString(),
    version: 5,
  });
  await page.addInitScript(
    ({ books, sonido }) => {
      localStorage.setItem('bookshelf:signs-hint-done', 'true');
      localStorage.setItem('bookshelf:sonido:v1', JSON.stringify(sonido));
      if (!localStorage.getItem('bookshelf:v1'))
        localStorage.setItem(
          'bookshelf:v1',
          JSON.stringify({
            books,
            settings: { sound: true, sfx: true, uiVolume: 0.4 },
            progress: { readingLog: [], pomodoros: [], claimed: {} },
          }),
        );
    },
    { books: LIBROS, sonido: SONIDO },
  );
  await mock.attach(page, ANA);
  const plano = structuredClone(PLANO_INICIAL);
  const c = await simularCafe(
    page,
    {
      inaugurado: true,
      nombre: 'Taza y Lomo',
      inventario: cuenta(plano),
      libros: BALDA,
      nivel: 7,
      reputacion: 15200,
      granos: 30,
      cobrados: [1, 2, 3, 4, 5, 6, 7],
      ...estado,
      plano,
    },
    {
      clientes: {
        hoy: HOY,
        semillas: semillas(2100, 5),
        quienes: [3],
        frases: [10],
      },
      taller,
    },
  );
  await page.goto('/');
  await alEdificio(page);
  const portal = page.getByRole('dialog', { name: 'El edificio del puerto' });
  await portal.getByRole('button', { name: 'Entrar en el café-librería del bajo' }).click({ timeout: 15000 });
  const cafe = page.getByRole('dialog', { name: 'El café-librería del bajo' });
  await expect(cafe.locator('.cf3[data-ready="true"]')).toBeVisible({
    timeout: 20000,
  });
  await page.waitForFunction(() => window.__cafe3d?.settled() && window.__cafe3d.renders() > 0);
  return { cafe, c };
}

/** Delante de la barra, mirando a la puerta del taller; se toca su letrero y se entra. */
async function entrar(page, cafe, texto = 'El taller') {
  const tag = cafe.locator('.cf3-tags button', { hasText: 'El taller' });
  // Primero, que haya llegado el encargo del día (el letrero ya lo dice)
  await expect(tag).toHaveText(texto, { timeout: 10000 });
  // Si los datos del día llegan justo después de ponerse delante, la escena vuelve a colocar al jugador (lo que hace al montar
  // lo colocado); entonces se vuelve a poner. Con movimiento reducido no hay paseo que lo disimule y pasaba una vez de cada tres.
  await expect(async () => {
    await page.evaluate(() => window.__cafe3d.place(6.55, 6.75, Math.PI / 2));
    await quieto(page);
    await expect(tag).not.toHaveAttribute('data-off', 'true', {
      timeout: 1500,
    });
  }).toPass({ timeout: 20000 });
  await tag.click();
  await page.waitForFunction(() => window.__cafe3d.enTaller(), null, {
    timeout: 20000,
  });
  await quieto(page);
  return cafe.locator('.cf3-franja--taller');
}

const marca = (page, nombre) => page.evaluate((n) => window.__cafe3d.tallerMarca(n), nombre);
const enPantalla = (page, sup, uvs) => page.evaluate(([s, l]) => l.map(([u, v]) => window.__cafe3d.tallerMarca(`${s}:${u}:${v}`)), [sup, uvs]);
/** Un trazo con el ratón (como el dedo), punto a punto, en pasos de `px` píxeles: despacio y con mimo. */
async function trazo(page, puntos, { px = 4, dedo = 0 } = {}) {
  const m = page.mouse;
  await m.move(puntos[0].x, puntos[0].y);
  await m.down();
  let ant = puntos[0];
  for (const p of puntos.slice(1)) {
    const largo = Math.hypot(p.x - ant.x, p.y - ant.y);
    if (dedo > 0) {
      // A ritmo de dedo: `dedo` px por cuadro, un cuadro cada 16 ms (el vídeo se ve a la velocidad de verdad)
      const n = Math.max(1, Math.ceil(largo / dedo));
      for (let i = 1; i <= n; i += 1) {
        await m.move(ant.x + ((p.x - ant.x) * i) / n, ant.y + ((p.y - ant.y) * i) / n);
        await page.waitForTimeout(16);
      }
    } else await m.move(p.x, p.y, { steps: Math.max(1, Math.ceil(largo / px)) });
    ant = p;
  }
  await m.up();
}
/** Apretar y mantener sobre un punto. */
/** Espera a que el paso del taller sea `tipo` y se pueda tocar (la cámara ya ha llegado). */
async function alPaso(page, franja, tipo) {
  await expect(franja).toHaveAttribute('data-fase', 'gesto', { timeout: 15000 });
  await expect(franja).toHaveAttribute('data-paso', tipo, { timeout: 15000 });
  await expect(page.locator('.cf3-taller[data-activo="true"]')).toBeVisible({ timeout: 15000 });
  await quieto(page, 300);
}
// ── Lo que se reutiliza de la 1.133 ──
async function exLibris(page, franja, foto) {
  const p = await marca(page, 'guarda');
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await page.waitForTimeout(350);
  await foto?.();
  await page.waitForTimeout(550);
  await page.mouse.up();
  await expect(franja).toHaveAttribute('data-fase', 'ficha', { timeout: 15000 });
}

// ── Los gestos nuevos ──
const W2 = LIBRO_TALLER.ancho * 2;
const D2 = LIBRO_TALLER.hondo;
/** Un punto de la tira ya puesta (en `u` y `v` de las dos páginas): `f` de 0 a 1 a lo largo. */
function enTira(f) {
  const [ax, ay, bx, by] = [DESGARRO.a[0] * W2, DESGARRO.a[1] * D2, DESGARRO.b[0] * W2, DESGARRO.b[1] * D2];
  const L = Math.hypot(bx - ax, by - ay);
  const s = (f - 0.5) * TIRA.largo * 0.96;
  return [(CENTRO_DESGARRO.u * W2 + ((bx - ax) / L) * s) / W2, (CENTRO_DESGARRO.v * D2 + ((by - ay) / L) * s) / D2];
}
/** La página rasgada: la tira hasta la rotura, el engrudo de punta a punta y el dedo de vuelta. */
async function repararRotura(page, franja, foto) {
  const desde = await enPantalla(page, 'pliego', [
    [TIRA_INICIAL.u, TIRA_INICIAL.v],
    [CENTRO_DESGARRO.u, CENTRO_DESGARRO.v],
  ]);
  await page.mouse.move(desde[0].x, desde[0].y);
  await page.mouse.down();
  const n = 26;
  for (let i = 1; i <= n; i += 1) {
    await page.mouse.move(desde[0].x + ((desde[1].x - desde[0].x) * i) / n, desde[0].y + ((desde[1].y - desde[0].y) * i) / n);
    await page.waitForTimeout(16);
    if (i === 14) await foto?.('tira-en-la-mano');
  }
  await page.mouse.up();
  await expect(page.locator('.cf3-taller[data-momento="pincelar"]')).toBeVisible({ timeout: 5000 });
  await quieto(page, 300);
  await foto?.('tira-puesta');
  const tira = await enPantalla(page, 'pliego', [enTira(-0.02), enTira(1.02)]);
  await trazo(page, tira, { dedo: 4 });
  await expect(page.locator('.cf3-taller[data-momento="asentar"]')).toBeVisible({ timeout: 5000 });
  await quieto(page, 300);
  await foto?.('engrudo');
  await trazo(page, [tira[1], tira[0]], { dedo: 4 });
  await expect(franja).toHaveAttribute('data-fase', 'respiro', {
    timeout: 8000,
  });
}
/** El cuadernillo: la aguja por los cinco agujeros, de arriba abajo, y tirar del hilo hacia fuera. */
async function coser(page, franja, foto) {
  for (const [k, v] of COSIDO.v.entries()) {
    const p = await enPantalla(page, 'pliego', [
      [COSIDO.u + 0.1, v],
      [COSIDO.u, v],
      [COSIDO.u - 0.025, v],
    ]);
    await trazo(page, p, { dedo: 5 });
    if (k === 2) await foto?.('aguja');
  }
  await expect(page.locator('.cf3-taller[data-momento="tirar"]')).toBeVisible({
    timeout: 5000,
  });
  await quieto(page, 300);
  await foto?.('cosido');
  const hilo = await enPantalla(page, 'pliego', [
    [COSIDO.u + 0.08, 0.8],
    [COSIDO.u + 0.26, 0.8],
  ]);
  await trazo(page, hilo, { dedo: 4 });
  await expect(franja).toHaveAttribute('data-fase', 'respiro', {
    timeout: 8000,
  });
}
/** Las esquinas: desde la punta de cada una, en diagonal hacia el centro de la tapa. */
async function forrarEsquinas(page, franja, esquinas, foto) {
  for (const [k, c] of esquinas.entries()) {
    const [cu, cv] = ESQUINAS_TAPA[c];
    const de = [cu ? 0.97 : 0.03, cv ? 0.97 : 0.03];
    const a = [de[0] + (cu ? -0.15 : 0.15), de[1] + (cv ? -0.15 : 0.15)];
    const p = await enPantalla(page, 'tapa', [de, a]);
    await trazo(page, p, { dedo: 3 });
    if (k === 0) await foto?.('esquina');
  }
  await expect(franja).toHaveAttribute('data-fase', 'respiro', {
    timeout: 8000,
  });
}

test('nivel 7: la página rasgada, el cuadernillo y las esquinas; el hallazgo, la caja de los hallazgos y el libro del taller', async ({ page }, info) => {
  test.skip(!/chromium-(360x800|390x844)$/.test(info.project.name), 'a 360 y 390');
  test.setTimeout(300000);
  const t0 = Date.now();
  const conSonido = /390x844/.test(info.project.name);
  if (conSonido) await grabarSonido(page);
  mkdirSync(DIR, { recursive: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let n = 0;
  const foto = async (nombre) => {
    n += 1;
    await page.screenshot({
      path: join(DIR, `segunda-${String(n).padStart(2, '0')}-${nombre}-${tam(info)}.png`),
    });
  };
  // Hoy llega Alicia en el país de las maravillas (libro 14), con los tres daños nuevos; trae una foto en sepia (4)
  const { cafe, c } = await alCafe(
    page,
    {},
    {
      encargos: HECHOS,
      siguientes: [{ libro: 14, quien: 6, danos: ['desgarro', 'cuadernillo', 'esquinas'] }],
      segunda: true,
      hallazgos: [4],
    },
  );
  const franja = await entrar(page, cafe, 'El taller · un encargo');
  await expect(franja).toHaveAttribute('data-fase', 'encargo');
  await expect(franja).toContainText('Alicia en el país de las maravillas');
  await expect(franja.locator('.cf3-encargo__danos li')).toHaveText(['Página rasgada', 'Cuadernillo suelto', 'Esquinas rotas']);
  // Desde el banco: la caja de los hallazgos (1 de 12) y el libro del taller (dos restauraciones)
  const nav = franja.locator('.cf3-cuadernos');
  await expect(nav.getByRole('button', { name: 'Hallazgos 1/12' })).toBeVisible();
  await quieto(page);
  await foto('encargo');
  await nav.getByRole('button', { name: /Hallazgos/ }).click();
  await expect(franja).toContainText('Llevas 1 de 12');
  const caja = franja.locator('.cf3-caja-hallazgos');
  await expect(caja.locator('li')).toHaveCount(12);
  await expect(caja.locator('li[data-tiene="true"]')).toHaveCount(1);
  await caja.getByRole('button', { name: 'Una flor prensada' }).click();
  await expect(franja.locator('.cf3-cuaderno__dice')).toContainText('Una violeta');
  await foto('caja-de-los-hallazgos');
  await franja.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await nav.getByRole('button', { name: 'Libro del taller' }).click();
  const renglones = franja.locator('.cf3-libro-taller li');
  await expect(renglones).toHaveCount(2);
  await expect(renglones.nth(0)).toContainText('La isla del tesoro');
  await expect(renglones.nth(0)).toContainText('del cartero del muelle');
  await expect(renglones.nth(1)).toContainText('Don Quijote de la Mancha');
  await expect(renglones.nth(1).locator('.cf3-libro-taller__hallazgo')).toHaveCount(1);
  await foto('libro-del-taller');
  await franja.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await cafe.getByRole('button', { name: 'Empezar', exact: true }).click();
  // 1. La página rasgada
  await alPaso(page, franja, 'desgarro');
  await expect(cafe.locator('.cf3-taller .cf3-gesto__nota')).toContainText('Arrastra la tira');
  await foto('rotura');
  await repararRotura(page, franja, foto);
  await expect(franja).toContainText('papel japonés');
  await foto('rotura-hecha');
  await cafe.getByRole('button', { name: 'Seguir', exact: true }).click();
  // 2. El cuadernillo
  await alPaso(page, franja, 'coser');
  await foto('cuadernillo');
  await coser(page, franja, foto);
  await foto('cuadernillo-hecho');
  await cafe.getByRole('button', { name: 'Seguir', exact: true }).click();
  // 3. Las esquinas (Alicia trae las dos)
  const e = c.taller.encargos[2];
  const esquinas = esquinasDe(semillaEncargo(e));
  expect(esquinas).toEqual(['arriba', 'abajo']);
  await alPaso(page, franja, 'esquinas');
  await foto('esquinas');
  await forrarEsquinas(page, franja, esquinas, foto);
  await foto('esquinas-hechas');
  await cafe.getByRole('button', { name: 'Seguir', exact: true }).click();
  // 4. El ex libris y la ficha, con lo que había entre las páginas
  await alPaso(page, franja, 'exlibris');
  await exLibris(page, franja);
  await quieto(page, 1500);
  expect(e.hecho).toBe(true);
  expect(e.mimo).toEqual([2, 2, 2]);
  await expect(franja.locator('.cf3-estrellas').first()).toHaveAttribute('aria-label', '3 de 3 estrellas');
  await expect(franja.locator('.cf3-hallazgo')).toContainText('Entre sus páginas había una foto en sepia.');
  await expect(franja.locator('.cf3-hallazgo')).toContainText('Va a la caja de los hallazgos.');
  await foto('ficha-con-hallazgo');
  await expect
    .poll(async () => (await sonidos(page)).includes('hallazgo'), {
      timeout: 6000,
    })
    .toBe(true);
  expect(await sonidos(page)).toEqual(
    expect.arrayContaining([
      'tiraCoge',
      'tiraPosa',
      'engrudo',
      'asienta',
      'asentado',
      'puntada',
      'hiloTira',
      'tensado',
      'pielCoge',
      'esquina',
      'cuaderno',
      'hallazgo',
    ]),
  );
  // La caja, ya con dos
  await expect(nav.getByRole('button', { name: 'Hallazgos 2/12' })).toBeVisible();
  await nav.getByRole('button', { name: /Hallazgos/ }).click();
  await expect(caja.locator('li[data-tiene="true"]')).toHaveCount(2);
  await caja.getByRole('button', { name: 'Una foto en sepia' }).click();
  await foto('caja-con-dos');
  await franja.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await nav.getByRole('button', { name: 'Libro del taller' }).click();
  await expect(renglones).toHaveCount(3);
  await expect(renglones.nth(0)).toContainText('Alicia en el país de las maravillas');
  await foto('libro-con-tres');
  await franja.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await cafe.getByRole('button', { name: 'Volver al café', exact: true }).click();
  await page.waitForFunction(() => !window.__cafe3d.enTaller() && !window.__cafe3d.yendoTaller(), null, { timeout: 15000 });
  expect(errors).toEqual([]);
  const sonido = conSonido ? await sonidoGrabado(page) : null;
  if (conSonido) expect(sonido?.b64?.length ?? 0).toBeGreaterThan(1000);
  const video = page.video();
  await page.close();
  if (video && conSonido) await guardarConSonido(video, join(DIR, `taller-segunda-tanda-${tam(info)}.webm`), sonido, t0);
});

test('nivel 8 con movimiento reducido: seis daños de un toque cada uno, y caben en el cuadro', async ({ page }, info) => {
  test.skip(!/chromium-(360x800|390x844)$/.test(info.project.name), 'a 360 y 390');
  test.setTimeout(240000);
  mkdirSync(DIR, { recursive: true });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const foto = async (nombre) => page.screenshot({ path: join(DIR, `seis-${nombre}-${tam(info)}.png`) });
  const seis = ['polvo', 'desgarro', 'cuadernillo', 'lomo', 'esquinas', 'dorado'];
  const { cafe, c } = await alCafe(
    page,
    { nivel: 8, reputacion: 21500, cobrados: [1, 2, 3, 4, 5, 6, 7, 8] },
    {
      encargos: HECHOS,
      siguientes: [{ libro: 7, quien: 8, danos: seis }],
      segunda: true,
      hallazgos: [null],
    },
  );
  const franja = await entrar(page, cafe, 'El taller · un encargo');
  await expect(franja.locator('.cf3-encargo__danos li')).toHaveText([
    'Polvo y moho',
    'Página rasgada',
    'Cuadernillo suelto',
    'Lomo despegado',
    'Esquinas rotas',
    'Título borrado',
  ]);
  await foto('encargo');
  await cafe.getByRole('button', { name: 'Empezar', exact: true }).click();
  const atajos = [
    ['polvo', 'Cepillar'],
    ['desgarro', 'Reparar la rotura'],
    ['coser', 'Coser el cuadernillo'],
    ['cola', 'Encolar y prensar'],
    ['prensa', 'Encolar y prensar'],
    ['esquinas', 'Forrar las esquinas'],
    ['dorado', 'Dorar el título'],
  ];
  for (const [k, [tipo, boton]] of atajos.entries()) {
    await alPaso(page, franja, tipo);
    if (k === 1) {
      // Las siete etapas (seis daños y el ex libris), en el cuadro sin salirse
      const etapas = franja.locator('.cf3-etapas li');
      await expect(etapas).toHaveCount(7);
      const fuera = await franja.evaluate((f) => {
        const r = f.getBoundingClientRect();
        return [...f.querySelectorAll('.cf3-etapas li')].some((li) => {
          const b = li.getBoundingClientRect();
          return b.left < r.left - 0.5 || b.right > r.right + 0.5;
        });
      });
      expect(fuera).toBe(false);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      await foto('seis-etapas');
    }
    await cafe.getByRole('button', { name: boton, exact: true }).click();
    if (tipo !== 'cola')
      await expect(franja).toHaveAttribute('data-fase', 'respiro', {
        timeout: 15000,
      });
    if (tipo === 'esquinas') await foto('esquinas-de-un-toque');
    if (tipo !== 'cola') await cafe.getByRole('button', { name: 'Seguir', exact: true }).click();
  }
  await alPaso(page, franja, 'exlibris');
  await cafe.getByRole('button', { name: 'Poner el ex libris', exact: true }).click();
  await expect(franja).toHaveAttribute('data-fase', 'ficha', {
    timeout: 15000,
  });
  expect(c.taller.encargos[2].mimo).toEqual([2, 2, 2, 2, 2, 2]);
  await expect(franja.locator('.cf3-dado')).toHaveText('+12 granos+30 reputación');
  // Esta vez, nada entre las páginas
  await expect(franja.locator('.cf3-hallazgo')).toHaveCount(0);
  await foto('ficha');
  await cafe.getByRole('button', { name: 'Volver al café', exact: true }).click();
  await page.waitForFunction(() => !window.__cafe3d.enTaller() && !window.__cafe3d.yendoTaller(), null, { timeout: 15000 });
  expect(errors).toEqual([]);
});

test('sin la migración nueva, ni caja ni libro: el taller sigue como antes', async ({ page }, info) => {
  test.skip(!/chromium-390x844$/.test(info.project.name), 'a 390');
  test.setTimeout(180000);
  mkdirSync(DIR, { recursive: true });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const viejos = HECHOS.map((x) => ({ ...x, hallazgo: undefined }));
  const { cafe, c } = await alCafe(
    page,
    {},
    {
      encargos: viejos,
      siguientes: [{ libro: 3, quien: 2, danos: ['manchas', 'dorado'] }],
    },
  );
  const franja = await entrar(page, cafe, 'El taller · un encargo');
  await expect(franja).toHaveAttribute('data-fase', 'encargo');
  await page.waitForTimeout(800);
  await expect(franja.locator('.cf3-cuadernos')).toHaveCount(0);
  await cafe.getByRole('button', { name: 'Empezar', exact: true }).click();
  await alPaso(page, franja, 'manchas');
  await cafe.getByRole('button', { name: 'Borrar las manchas', exact: true }).click();
  await cafe.getByRole('button', { name: 'Seguir', exact: true }).click();
  await alPaso(page, franja, 'dorado');
  await cafe.getByRole('button', { name: 'Dorar el título', exact: true }).click();
  await cafe.getByRole('button', { name: 'Seguir', exact: true }).click();
  await alPaso(page, franja, 'exlibris');
  await cafe.getByRole('button', { name: 'Poner el ex libris', exact: true }).click();
  await expect(franja).toHaveAttribute('data-fase', 'ficha', {
    timeout: 15000,
  });
  expect(c.taller.encargos[2].mimo).toEqual([2, 2]);
  await expect(franja.locator('.cf3-hallazgo')).toHaveCount(0);
  await expect(franja.locator('.cf3-cuadernos')).toHaveCount(0);
  await page.screenshot({
    path: join(DIR, `sin-migracion-ficha-${tam(info)}.png`),
  });
  expect(errors).toEqual([]);
});
