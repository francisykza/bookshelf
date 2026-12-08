// 1.229 (SPEC §229; Francisco, 8-12-2026, «Sí, así»; docs/qa/cafe-libreria.md §16.4 y §16.8) · El taller de la trastienda,
// entrega 3b: el encargo de un amigo. Un amigo (os seguís los dos) con el taller te manda uno de sus leídos: llega al banco antes
// que el del cliente, se restaura con los mismos gestos y paga la mitad (sin hallazgo); vuelve a su balda. «Mandar un libro a…»
// desde el banco (uno al día; un amigo con uno esperando no se puede elegir). La vuelta: la carta «Ha vuelto un libro» con la
// ficha antes / después, la carta del buzón y la franja dorada en su lomo. El servidor simulado aplica las reglas de
// `20270205120000_cafe_taller_amigo.sql`; sin ella, nada de esto. Datos sintéticos (ninguna cuenta real). Emulación: no equivale
// a un móvil real. Capturas y vídeos en qa-report/v1229/.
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
import { encargoAmigoDe } from '../src/features/edificio/cafe/cafeTaller';
import {
  CENTRO_DESGARRO,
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

const DIR = join('qa-report', 'v1229');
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

async function alCafe(page, estado, taller, enPortal = null, { alOrdenador = false } = {}) {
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
  // 1.229: o a tu piso y su ordenador (para los avisos)
  if (alOrdenador) {
    await page.goto('/?inicio=habitacion');
    await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
    await page.waitForTimeout(800);
    await page.getByRole('button', { name: 'Menú de accesos' }).click();
    await page.getByRole('button', { name: 'Ordenador', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Mi escritorio' })).toBeVisible({ timeout: 12000 });
    return { c };
  }
  await page.goto('/');
  await alEdificio(page);
  const portal = page.getByRole('dialog', { name: 'El edificio del puerto' });
  if (enPortal) await enPortal(portal);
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

const BEA = '00000000-0000-4000-8000-0000000000b1';
const DANI = '00000000-0000-4000-8000-0000000000d1';
/** Lo de «Mandar un libro a…» y el libro que Bea te ha mandado (`llega`), en el servidor simulado. */
const amigosDe = (extra = {}) => ({
  amigos: [
    { user_id: BEA, alias: 'Bea', avatar_id: null, motivo: null },
    { user_id: DANI, alias: 'Dani', avatar_id: null, motivo: 'espera' },
  ],
  libros: LIBROS.map((b) => ({ clave: b.id, titulo: b.title, genero: generoDe(b) })),
  llega: { id: 41, titulo: 'La sombra del faro', genero: 'misterio', danos: ['desgarro', 'esquinas'], de: BEA, alias: 'Bea', avatar_id: null, llega: HOY },
  ...extra,
});
const DEL_CLIENTE = [{ libro: 3, quien: 2, danos: ['manchas', 'dorado'] }];
// Lo que la app ha pedido al servidor simulado (el cuerpo de cada llamada)
const llamadas = (c, rpc) => c.llamadas.filter((x) => x.rpc === rpc).map((x) => x.body);

test('un amigo te manda un libro: el paquete en el banco, restaurarlo, la mitad del premio y vuelve a su balda; y mandar uno tuyo', async ({ page }, info) => {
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
    await page.screenshot({ path: join(DIR, `amigo-${String(n).padStart(2, '0')}-${nombre}-${tam(info)}.png`) });
  };
  const { cafe, c } = await alCafe(page, {}, { encargos: HECHOS, siguientes: DEL_CLIENTE, segunda: true, hallazgos: [null], amigos: amigosDe() });
  // El letrero lo dice: hoy hay dos (el del cliente y el de Bea)
  const franja = await entrar(page, cafe, 'El taller · dos encargos');
  await expect(franja).toHaveAttribute('data-fase', 'encargo');
  // Primero va el de Bea, con su paquete
  await expect(franja).toContainText('La sombra del faro');
  await expect(franja).toContainText('Ha llegado un paquete de Bea');
  await expect(franja.locator('.cf3-encargo__danos li')).toHaveText(['Página rasgada', 'Esquinas rotas']);
  await quieto(page);
  await foto('paquete-de-bea');
  // «Mandar un libro a…»: Dani ya tiene uno esperando; a Bea, «Crimen en la lonja»
  const nav = franja.locator('.cf3-cuadernos');
  await nav.getByRole('button', { name: 'Mandar un libro a…' }).click();
  const lista = franja.getByRole('list', { name: 'Tus amigos con el taller' });
  await expect(lista.getByRole('button', { name: /Dani/ })).toBeDisabled();
  await expect(lista.getByRole('button', { name: /Dani/ })).toContainText('Ya tiene uno en su banco');
  await lista.getByRole('button', { name: 'Bea', exact: true }).click();
  const leidos = franja.getByRole('list', { name: 'Tus leídos' });
  await expect(leidos.getByRole('button')).toHaveText(LIBROS.map((b) => b.title));
  await leidos.getByRole('button', { name: 'Crimen en la lonja' }).click();
  await foto('mandar-elegido');
  await franja.getByRole('button', { name: 'Mandar «Crimen en la lonja» a Bea' }).click();
  await expect(franja).toContainText('Lo envuelvo en papel de estraza');
  await expect(franja).toContainText('Hoy ya has mandado un libro');
  await expect(franja.locator('.cf3-mandar__fuera')).toContainText('«Crimen en la lonja», en el banco de Bea');
  expect(llamadas(c, 'cafe_mandar_libro')).toEqual([expect.objectContaining({ dia: HOY, para: BEA, clave: 'm' })]);
  await foto('mandado');
  await franja.getByRole('button', { name: 'Cerrar', exact: true }).click();
  // Restaurarlo, con sus gestos
  await cafe.getByRole('button', { name: 'Empezar', exact: true }).click();
  await alPaso(page, franja, 'desgarro');
  await foto('rotura');
  await repararRotura(page, franja);
  await cafe.getByRole('button', { name: 'Seguir', exact: true }).click();
  const esquinas = esquinasDe(semillaEncargo(encargoAmigoDe(amigosDe().llega)));
  await alPaso(page, franja, 'esquinas');
  await forrarEsquinas(page, franja, esquinas);
  await cafe.getByRole('button', { name: 'Seguir', exact: true }).click();
  await alPaso(page, franja, 'exlibris');
  const antes = { granos: c.granos, reputacion: c.reputacion };
  await exLibris(page, franja);
  await quieto(page, 1500);
  // La mitad del premio, sin hallazgo, y vuelve a la balda de Bea
  expect(llamadas(c, 'cafe_restaurar_amigo')).toEqual([expect.objectContaining({ envio: 41, mimo: [2, 2] })]);
  expect(llamadas(c, 'cafe_restaurar')).toEqual([]);
  expect(c.granos - antes.granos).toBe(6);
  expect(c.reputacion - antes.reputacion).toBe(15);
  await expect(franja.locator('.cf3-estrellas').first()).toHaveAttribute('aria-label', '3 de 3 estrellas');
  await expect(franja.locator('.cf3-dado')).toHaveText('+6 granos+15 reputación');
  await expect(franja.locator('.cf3-vuelve')).toHaveText('Vuelve a la balda de Bea, con tu nombre en el lomo.');
  await expect(franja.locator('.cf3-hallazgo')).toHaveCount(0);
  await foto('ficha-del-amigo');
  // En el libro del taller, con su nombre
  await nav.getByRole('button', { name: 'Libro del taller' }).click();
  const renglones = franja.locator('.cf3-libro-taller li');
  await expect(renglones).toHaveCount(3);
  await expect(renglones.nth(0)).toContainText('La sombra del faro');
  await expect(renglones.nth(0)).toContainText('de Bea');
  await foto('libro-del-taller');
  await franja.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await cafe.getByRole('button', { name: 'Volver al café', exact: true }).click();
  await page.waitForFunction(() => !window.__cafe3d.enTaller() && !window.__cafe3d.yendoTaller(), null, { timeout: 15000 });
  // Queda el del cliente
  await expect(cafe.locator('.cf3-tags button', { hasText: 'El taller' })).toHaveText('El taller · un encargo', { timeout: 10000 });
  expect(await sonidos(page)).toEqual(expect.arrayContaining(['tiraCoge', 'engrudo', 'pielCoge', 'esquina', 'cuaderno', 'ficha']));
  expect(errors).toEqual([]);
  const sonido = conSonido ? await sonidoGrabado(page) : null;
  if (conSonido) expect(sonido?.b64?.length ?? 0).toBeGreaterThan(1000);
  const video = page.video();
  await page.close();
  if (video && conSonido) await guardarConSonido(video, join(DIR, `taller-amigo-${tam(info)}.webm`), sonido, t0);
});

test('la vuelta: la carta «Ha vuelto un libro», el buzón y la franja dorada en su lomo', async ({ page }, info) => {
  test.skip(!/chromium-(360x800|390x844)$/.test(info.project.name), 'a 360 y 390');
  test.setTimeout(180000);
  const t0 = Date.now();
  const conSonido = /390x844/.test(info.project.name);
  if (conSonido) await grabarSonido(page);
  mkdirSync(DIR, { recursive: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const foto = (nombre) => page.screenshot({ path: join(DIR, `vuelta-${nombre}-${tam(info)}.png`) });
  const vuelto = {
    id: 77,
    clave: 'f',
    titulo: 'El dragón del muelle',
    genero: 'fantasia',
    danos: ['polvo', 'manchas', 'dorado'],
    estrellas: 3,
    dia: AYER,
    hecho: new Date(Date.now() - 3600000).toISOString(),
    por: BEA,
    alias: 'Bea',
    avatar_id: null,
    visto: false,
  };
  const { c } = await alCafe(
    page,
    {},
    { encargos: HECHOS, siguientes: DEL_CLIENTE, segunda: true, amigos: amigosDe({ llega: null, restaurados: [vuelto] }) },
    async (portal) => {
      // En el portal, el buzón ya lo cuenta
      await portal.locator('.ed-mailbox').click();
      await expect(page.locator('#ed-mailnote')).toContainText('Bea te ha devuelto «El dragón del muelle» restaurado en su taller');
      await foto('buzon');
      await portal.locator('.ed-mailbox').click();
    },
  );
  // Al entrar en tu café, la carta: la ficha antes y después, las estrellas y quién lo restauró
  const carta = page.getByRole('dialog', { name: '«El dragón del muelle»' });
  await expect(carta).toBeVisible({ timeout: 10000 });
  await expect(carta).toContainText('Ha vuelto un libro');
  await expect(carta).toContainText('Restaurado por Bea en su taller');
  await expect(carta.getByRole('img', { name: '3 de 3 estrellas' })).toBeVisible();
  const tapas = carta.locator('.cf3-cartulina__tapa img');
  await expect(tapas).toHaveCount(2);
  expect(await tapas.evaluateAll((l) => l.every((i) => i.complete && i.naturalWidth > 10))).toBe(true);
  await expect(carta.getByRole('button', { name: 'Ponerlo en la balda' })).toBeFocused();
  // Nada se sale de la pantalla
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.waitForTimeout(700);
  await foto('carta');
  await carta.getByRole('button', { name: 'Ponerlo en la balda' }).click();
  await expect(carta).toHaveCount(0);
  await expect.poll(() => llamadas(c, 'cafe_restaurado_visto').length).toBe(1);
  expect(c.amigos.restaurados[0].visto).toBe(true);
  // Su lomo, con la franja dorada
  expect(await page.evaluate(() => window.__cafe3d.restaurados())).toEqual(['f']);
  // Delante de su sección, como cuando un cliente te pide un libro (la cámara de la librería, sin el cuadro de atender)
  await page.evaluate((genero) => {
    window.__cafe3d.libreria(true);
    window.__cafe3d.setLibreria({ fase: 'seccion', genero });
  }, generoDe(LIBROS[0]));
  await page.waitForFunction(() => window.__cafe3d.enLibreria() && window.__cafe3d.settled(), null, { timeout: 15000 });
  await quieto(page, 600);
  expect((await page.evaluate(() => window.__cafe3d.libreriaLomos())).map((l) => l.clave)).toContain('f');
  await foto('estanteria-franja-dorada');
  expect(errors).toEqual([]);
  const sonido = conSonido ? await sonidoGrabado(page) : null;
  const video = page.video();
  await page.close();
  if (video && conSonido) await guardarConSonido(video, join(DIR, `vuelta-${tam(info)}.webm`), sonido, t0);
});

test('con movimiento reducido: el libro de un amigo, de un toque cada daño', async ({ page }, info) => {
  test.skip(!/chromium-(360x800|390x844)$/.test(info.project.name), 'a 360 y 390');
  test.setTimeout(180000);
  mkdirSync(DIR, { recursive: true });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const llega = { id: 42, titulo: 'Rebeca', genero: 'misterio', danos: ['polvo', 'dorado'], de: BEA, alias: 'Bea', avatar_id: null, llega: AYER };
  const { cafe, c } = await alCafe(page, {}, { encargos: HECHOS, siguientes: DEL_CLIENTE, segunda: true, amigos: amigosDe({ llega }) });
  const franja = await entrar(page, cafe, 'El taller · dos encargos');
  await expect(franja).toContainText('Rebeca');
  await expect(franja).toContainText('De la balda de Bea');
  await cafe.getByRole('button', { name: 'Empezar', exact: true }).click();
  await alPaso(page, franja, 'polvo');
  await cafe.getByRole('button', { name: 'Cepillar', exact: true }).click();
  await expect(franja).toHaveAttribute('data-fase', 'respiro', { timeout: 15000 });
  await cafe.getByRole('button', { name: 'Seguir', exact: true }).click();
  await alPaso(page, franja, 'dorado');
  await cafe.getByRole('button', { name: 'Dorar el título', exact: true }).click();
  await cafe.getByRole('button', { name: 'Seguir', exact: true }).click();
  await alPaso(page, franja, 'exlibris');
  await cafe.getByRole('button', { name: 'Poner el ex libris', exact: true }).click();
  await expect(franja).toHaveAttribute('data-fase', 'ficha', { timeout: 15000 });
  expect(llamadas(c, 'cafe_restaurar_amigo')).toEqual([expect.objectContaining({ envio: 42, mimo: [2, 2] })]);
  await expect(franja.locator('.cf3-dado')).toHaveText('+6 granos+15 reputación');
  await expect(franja.locator('.cf3-vuelve')).toContainText('Bea');
  await page.screenshot({ path: join(DIR, `reducido-ficha-${tam(info)}.png`) });
  expect(errors).toEqual([]);
});

test('sin la migración nueva: ni «Mandar un libro a…» ni carta, y el taller sigue como antes', async ({ page }, info) => {
  test.skip(!/chromium-390x844$/.test(info.project.name), 'a 390');
  test.setTimeout(180000);
  mkdirSync(DIR, { recursive: true });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const { cafe, c } = await alCafe(page, {}, { encargos: HECHOS, siguientes: DEL_CLIENTE, segunda: true });
  await expect(page.locator('.cf3-vuelta')).toHaveCount(0);
  const franja = await entrar(page, cafe, 'El taller · un encargo');
  await expect(franja).toHaveAttribute('data-fase', 'encargo');
  await page.waitForTimeout(800);
  await expect(franja.locator('.cf3-cuadernos__btn[data-que="mandar"]')).toHaveCount(0);
  await expect(franja.locator('.cf3-cuadernos__btn[data-que="libro"]')).toHaveCount(1);
  await cafe.getByRole('button', { name: 'Empezar', exact: true }).click();
  await alPaso(page, franja, 'manchas');
  await cafe.getByRole('button', { name: 'Borrar las manchas', exact: true }).click();
  await cafe.getByRole('button', { name: 'Seguir', exact: true }).click();
  await alPaso(page, franja, 'dorado');
  await cafe.getByRole('button', { name: 'Dorar el título', exact: true }).click();
  await cafe.getByRole('button', { name: 'Seguir', exact: true }).click();
  await alPaso(page, franja, 'exlibris');
  await cafe.getByRole('button', { name: 'Poner el ex libris', exact: true }).click();
  await expect(franja).toHaveAttribute('data-fase', 'ficha', { timeout: 15000 });
  expect(c.taller.encargos[2].mimo).toEqual([2, 2]);
  await expect(franja.locator('.cf3-vuelve')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('el aviso en tu ordenador: «Bea te ha mandado…» y «Restaurarlo en tu taller» lleva directo a su banco', async ({ page }, info) => {
  test.skip(!/chromium-(360x800|390x844)$/.test(info.project.name), 'a 360 y 390');
  test.setTimeout(180000);
  mkdirSync(DIR, { recursive: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const foto = (nombre) => page.screenshot({ path: join(DIR, `aviso-${nombre}-${tam(info)}.png`) });
  await alCafe(page, {}, { encargos: HECHOS, siguientes: DEL_CLIENTE, segunda: true, amigos: amigosDe() }, null, { alOrdenador: true });
  const fila = page.locator('.pp-av-card .pp-av-fila').first();
  await expect(fila).toContainText('Bea te ha mandado «La sombra del faro» para que se lo restaures.', { timeout: 15000 });
  await expect(fila).toHaveAttribute('aria-label', /Restaurarlo en tu taller$/);
  await page.waitForTimeout(500);
  await foto('ordenador');
  await fila.click();
  // Al café y, sin tocar nada más, al banco del taller con el paquete de Bea
  const cafe = page.getByRole('dialog', { name: 'El café-librería del bajo' });
  await expect(cafe.locator('.cf3[data-ready="true"]')).toBeVisible({ timeout: 20000 });
  await page.waitForFunction(() => window.__cafe3d?.enTaller(), null, { timeout: 30000 });
  const franja = cafe.locator('.cf3-franja--taller');
  await expect(franja).toHaveAttribute('data-fase', 'encargo', { timeout: 15000 });
  await expect(franja).toContainText('Ha llegado un paquete de Bea');
  await quieto(page);
  await foto('taller');
  expect(errors).toEqual([]);
});
