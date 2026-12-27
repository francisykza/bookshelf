// Simulador mínimo de Supabase (PostgREST + Auth) para las pruebas de INTERFAZ de la comunidad (SPEC §25.15).
// No sustituye a las pruebas de autorización: esas se hacen contra Postgres real con las migraciones
// (`src/features/social/__tests__/*.rls.test.js`). Aquí solo se responde a `http://supabase.test` para poder
// recorrer las pantallas con una sesión iniciada. Imita lo que la app necesita: filtros eq/neq/in, orden,
// límite, objeto único, upsert con conflicto y la vista de estadísticas.
import { randomUUID } from 'node:crypto';
import { CATALOG, PAREDES, REVESTIMIENTOS, SUELOS } from '../src/features/edificio/catalog.js';
import { PREMIUM, SOBRES, isDeHabitacionEspecial, isPremium, sinRebajas } from '../src/features/edificio/economy.js';
import { HITOS_LECTURA, PIEZAS_LECTURA } from '../src/features/edificio/variantesLectura.js';
import { starterRoom } from '../src/features/edificio/demo.js';
import { PRENDAS, ROPA_TIENDA } from '../src/features/edificio/actor.js';
import { missionsOf, otroEncargo, plumasDe as plumasDeMision } from '../src/features/edificio/dailyMissions.js';
import { CASILLAS, LEYENDO, premioDe } from '../src/features/edificio/calendario.js';
import { BIENVENIDA, PERFECTA, PLANTAS, TOPE_DIA, TOPE_RAMITOS, estrellasDe, monedasDe, muebleDePerfecta, muebleDeRamito, plantaDelSobre, semillasDeCosecha } from '../src/features/edificio/huerto.js';
import { CAMBIO, MINIATURAS, PIEZAS_MINIATURA, esEspecialSerie, idMiniatura, montandoDe, plumasDe } from '../src/features/edificio/miniatura.js';
import { CAJA, CASINO, LATA, valor } from '../src/features/edificio/hotel/veintiuna.js';
import { RULETA, RULETA_REPETIDO, lunesDe } from '../src/features/edificio/hotel/ruleta.js';
import { CHISTERAS_JUEGO, PREMIOS_CHISTERAS, conejoTras } from '../src/features/edificio/hotel/chisteras.js';
import { ALBARAN, DESCUENTOS } from '../src/features/edificio/hotel/albaran.js';
import { isRetirado } from '../src/features/edificio/retirados.js';
import { OBRAS } from '../src/features/edificio/room.js';
import { REFORMAS, REFORMAS_DE_OBRA, SALAS } from '../src/features/edificio/salas.js';
const catalogoAncho = (id) => CATALOG.find((c) => c.id === id)?.w;

/** 1.195 · Las piezas de cada miniatura a partir del total en cola de antes (como la migración 20270110120000). */
const seriesDeCola = (n) => Object.fromEntries(MINIATURAS.slice(0, 5).map((c, k) => [c.serie, Math.max(0, Math.min(PIEZAS_MINIATURA, n - k * PIEZAS_MINIATURA))]).filter(([, v]) => v > 0));

export const SUPABASE = 'http://supabase.test';

// 1.99 · El Almacén del Puerto
const ALMACEN_RPC = ['estado', 'empezar', 'sellar', 'comprar', 'ropa_comprar', 'amigos', 'invitar', 'unirse', 'salir', 'pulso', 'desear'].map((x) => `rpc/piso_almacen_${x}`);
const madrid = (t = Date.now()) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
/** La próxima medianoche de Madrid, en ms (busca el primer minuto en que cambia el día). */
function vuelveMadrid() {
  const hoy = madrid();
  let t = Date.now();
  while (madrid(t) === hoy) t += 15 * 60000;
  t -= 15 * 60000;
  while (madrid(t) === hoy) t += 60000;
  return t - (t % 60000);
}
function descuentoDe(d) {
  const P = ALBARAN.plano[d.modo];
  const fin = d.empezado + ALBARAN.previo + 3 * P + ALBARAN.margen;
  const aciertos = d.marcas.filter((m) => m === true).length;
  const pendientes = d.marcas.filter((m) => m == null).length;
  const estado = d.usado ? 'usado' : pendientes > 0 && Date.now() < fin ? 'jugando' : 'hecho';
  return { estado, modo: d.modo, empezado: d.empezado, marcas: d.marcas, aciertos, pct: estado === 'jugando' ? null : DESCUENTOS[aciertos] };
}

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');

/** Sesión guardada como la dejaría Supabase Auth (clave de almacenamiento de la app). */
export function sessionScript(user) {
  const exp = Math.floor(Date.now() / 1000) + 3600 * 24;
  const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: user.id, email: user.email, role: 'authenticated', aud: 'authenticated', exp })}.firma-de-prueba`;
  const session = { access_token: token, refresh_token: 'refresco-de-prueba', token_type: 'bearer', expires_in: 86400, expires_at: exp, user: { id: user.id, aud: 'authenticated', role: 'authenticated', email: user.email, app_metadata: {}, user_metadata: {} } };
  return `localStorage.setItem('bookshelf:auth', ${JSON.stringify(JSON.stringify(session))}); localStorage.setItem('bookshelf_onboarding_done', 'true'); localStorage.setItem('bookshelf:libo', '["hola","bienvenida","edificio","tu-piso","cafe","hotel","comunidad","telefonillo","amigos"]'); localStorage.setItem('bookshelf:libo-asomo', '9999-12-31'); localStorage.setItem('bookshelf:pista-mirar', '1'); localStorage.setItem('bookshelf:ejemplos-dejados', '1'); localStorage.setItem('bookshelf:celestino-asomo', '9999-12-31'); localStorage.setItem('bookshelf:guia-cafe', '["local:*","decorar:*","libros:*","ranking:*","cuaderno:*"]');`;
}

const DEFAULTS = {
  profiles: () => ({ avatar_id: null, community_enabled: false, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }),
  works: () => ({ id: randomUUID(), source: null, external_id: null, created_at: new Date().toISOString() }),
  public_reviews: () => ({ id: randomUUID(), rating_quarters: null, body: '', has_spoilers: false, pace: null, emotion: null, surprise: null, romance: null, status: 'published', published_at: new Date().toISOString(), updated_at: new Date().toISOString() }),
  libraries: () => ({ version: 5 }),
  blocks: () => ({ created_at: new Date().toISOString() }),
  reports: () => ({ id: randomUUID(), created_at: new Date().toISOString() }),
  follows: () => ({ created_at: new Date().toISOString() }),
  corners: () => ({ visible: false, featured_books: [], figure_ids: [], guardian_id: null, show_current: false, current_title: null, memories: [], last_book: null, next_book: null, signature_books: [], scene: 'dia', updated_at: new Date().toISOString() }),
  collections: () => ({ id: randomUUID(), dedication: null, visible: false, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }),
  distinctions: () => ({ id: randomUUID(), note: null, awarded_on: null }),
  reading_presence: () => ({ share_book: false, book_title: null }),
  clubs: () => ({ id: randomUUID(), description: '', work_id: null, work_title: null, discussion_point: '', status: 'active', created_at: new Date().toISOString(), updated_at: new Date().toISOString() }),
  club_members: () => ({ joined_at: new Date().toISOString() }),
  club_invites: () => ({ id: randomUUID(), token: (randomUUID() + randomUUID()).replace(/-/g, ''), revoked: false, expires_at: new Date(Date.now() + 14 * 864e5).toISOString(), created_at: new Date().toISOString() }),
  club_messages: () => ({ id: randomUUID(), has_spoilers: false, status: 'visible', created_at: new Date().toISOString(), edited_at: null }),
};
const OWNER = { pasaportes_lectores: 'user_id', pisos: 'user_id', piso_sellos: 'de', profiles: 'user_id', works: 'created_by', public_reviews: 'user_id', libraries: 'user_id', blocks: 'blocker', reports: 'reporter', follows: 'follower', corners: 'user_id', reading_presence: 'user_id', clubs: 'owner', club_members: 'user_id', club_invites: 'created_by', club_messages: 'user_id', collections: 'owner', distinctions: '__admin__' };

/** Parte una lista PostgREST por las comas de primer nivel (respetando los paréntesis de `and(...)`). */
function splitTop(text) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of text) {
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;
    if (ch === ',' && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}

/**
 * 1.62 (§62.4): una condición de `or=(…)`: `col.op.valor` o `and(…)`. Solo `eq` y `lt`, lo que usa la paginación por
 * cursor de los mensajes del club (las fechas llevan puntos: el valor es todo lo que sigue al operador).
 */
function orCondition(row, cond) {
  if (cond.startsWith('and(')) return splitTop(cond.slice(4, -1)).every((c) => orCondition(row, c));
  const [col, op, ...rest] = cond.split('.');
  const val = rest.join('.');
  const cell = row[col] == null ? null : String(row[col]);
  if (op === 'eq') return cell === val;
  if (op === 'lt') return cell != null && cell < val;
  return true;
}

function matches(row, params) {
  for (const [k, v] of params) {
    if (k === 'or') {
      if (!splitTop(v.replace(/^\(|\)$/g, '')).some((c) => orCondition(row, c))) return false;
      continue;
    }
    if (['select', 'order', 'limit', 'on_conflict', 'columns'].includes(k)) continue;
    const [op, ...rest] = v.split('.');
    const val = rest.join('.');
    const cell = row[k] == null ? null : String(row[k]);
    if (op === 'eq' && cell !== val) return false;
    if (op === 'neq' && cell === val) return false;
    if (op === 'in' && !val.replace(/^\(|\)$/g, '').split(',').map((s) => s.replace(/^"|"$/g, '')).includes(cell)) return false;
    // 1.62: búsqueda por alias y página siguiente de opiniones
    if (op === 'ilike' && !(cell ?? '').toLowerCase().includes(val.replace(/[%*]/g, '').toLowerCase())) return false;
    if (op === 'lt' && !(cell != null && cell < val)) return false;
  }
  return true;
}

/** Crea el simulador. `db` es el estado compartido entre páginas de la misma prueba. */
export function createMockSupabase(db = {}, { isbnWorks = {} } = {}) {
  // 1.63: el edificio solo existe si la prueba lo pide (`db.edificio_vecinos`); si no, como sin la migración aplicada
  const EDIFICIO = ['pisos', 'piso_sellos'];
  for (const t of Object.keys(OWNER)) if (!EDIFICIO.includes(t) || db.edificio_vecinos) db[t] ??= [];
  const memberOf = (clubId, userId) => db.club_members.some((m) => m.club_id === clubId && m.user_id === userId);
  const ownerOf = (clubId, userId) => db.clubs.some((c) => c.id === clubId && c.owner === userId);
  const fresh = (r) => Date.now() - new Date(r.last_seen).getTime() < 180000;
  const stats = (userId) =>
    Object.values(
      db.public_reviews
        .filter((r) => r.status === 'published' && db.profiles.find((p) => p.user_id === r.user_id)?.community_enabled && !db.blocks.some((b) => (b.blocker === userId && b.blocked === r.user_id) || (b.blocker === r.user_id && b.blocked === userId)))
        .reduce((acc, r) => {
          const s = (acc[r.work_id] ??= { work_id: r.work_id, reviews: 0, ratings: 0, sum: 0, band_1: 0, band_2: 0, band_3: 0, band_4: 0, band_5: 0 });
          s.reviews += 1;
          if (r.rating_quarters != null) {
            s.ratings += 1;
            s.sum += r.rating_quarters;
            s[`band_${Math.ceil(r.rating_quarters / 4)}`] += 1;
          }
          for (const d of ['pace', 'emotion', 'surprise', 'romance']) {
            if (r[d] != null) {
              s[`${d}_n`] = (s[`${d}_n`] ?? 0) + 1;
              s[`${d}_sum`] = (s[`${d}_sum`] ?? 0) + r[d];
            }
          }
          return acc;
        }, {}),
    ).map((s) => {
      const out = { ...s, average: s.ratings ? s.sum / s.ratings / 4 : null };
      for (const d of ['pace', 'emotion', 'surprise', 'romance']) out[`${d}_avg`] = s[`${d}_n`] ? s[`${d}_sum`] / s[`${d}_n`] : null;
      return out;
    });

  /** El archivo de una subida multipart: la parte que trae Content-Type. */
  function parteDeArchivo(buf, tipo) {
    const limite = /boundary=([^;]+)/.exec(tipo ?? '')?.[1];
    if (!limite) return { datos: buf, tipo: tipo || 'application/octet-stream' };
    const sep = Buffer.from(`--${limite}`);
    let i = buf.indexOf(sep);
    while (i !== -1) {
      const j = buf.indexOf(sep, i + sep.length);
      if (j === -1) break;
      const parte = buf.subarray(i + sep.length + 2, j - 2);
      const fin = parte.indexOf('\r\n\r\n');
      const cabeza = parte.subarray(0, fin).toString();
      const ct = /content-type:\s*([^\r\n]+)/i.exec(cabeza)?.[1];
      if (ct) return { datos: parte.subarray(fin + 4), tipo: ct.trim() };
      i = j;
    }
    return { datos: buf, tipo: 'application/octet-stream' };
  }

  async function almacen(route, req, url, userId) {
    db.storage ??= {};
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
    const ruta = decodeURIComponent(url.pathname.replace(/^\/storage\/v1\/object\/(public\/|list\/)?/, ''));
    const [cubo, ...resto] = ruta.split('/');
    const nombre = resto.join('/');
    if (req.method() === 'GET' && url.pathname.startsWith('/storage/v1/object/public/')) {
      const f = db.storage[`${cubo}/${nombre}`];
      return f ? route.fulfill({ status: 200, contentType: f.tipo, headers: { 'access-control-allow-origin': '*' }, body: f.datos }) : json({ error: 'not_found' }, 400);
    }
    if (req.method() === 'POST' && url.pathname.startsWith('/storage/v1/object/list/')) {
      const { prefix = '' } = req.postDataJSON() ?? {};
      return json(Object.keys(db.storage).filter((k) => k.startsWith(`${cubo}/${prefix}/`)).map((k) => ({ name: k.slice(`${cubo}/${prefix}/`.length) })));
    }
    if (req.method() === 'POST') {
      // Como la regla de la migración: solo en tu carpeta
      if (cubo !== 'portadas' || nombre.split('/')[0] !== userId || db.storage[`${cubo}/${nombre}`]) return json({ statusCode: '403', error: 'Unauthorized', message: 'new row violates row-level security policy' }, 400);
      db.storage[`${cubo}/${nombre}`] = { ...parteDeArchivo(req.postDataBuffer() ?? Buffer.alloc(0), req.headers()['content-type']), dueno: userId };
      return json({ Key: `${cubo}/${nombre}`, Id: nombre });
    }
    if (req.method() === 'DELETE') {
      const { prefixes = [] } = req.postDataJSON() ?? {};
      const borradas = prefixes.filter((p) => p.split('/')[0] === userId && db.storage[`${cubo}/${p}`]);
      for (const p of borradas) delete db.storage[`${cubo}/${p}`];
      return json(borradas.map((name) => ({ name })));
    }
    return route.fulfill({ status: 405, body: '' });
  }

  async function handle(route, userId) {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname.startsWith('/auth/v1/')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: userId }) });
    // Los toques de la mesa para dos (1.82) no llevan datos: la prueba mueve la mesa a mano
    if (url.pathname.startsWith('/realtime/')) return route.fulfill({ status: 202, contentType: 'application/json', body: '{}' });
    // 1.223 · El almacén de las fotos de portada: subir (multipart, como storage-js con un Blob), servir la pública y borrar
    if (url.pathname.startsWith('/storage/v1/')) return almacen(route, req, url, userId);
    const table = url.pathname.replace('/rest/v1/', '');
    // 1.63 (SPEC §63): el edificio del puerto, como la migración (reparto, portal y RLS de pisos y sellos)
    if (['pisos', 'piso_sellos', 'rpc/asignar_edificio', 'rpc/edificio_portal'].includes(table) && !db.edificio_vecinos) {
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST205', message: 'Could not find the table in the schema cache' }) });
    }
    const json = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    // 1.152: las plantas de un edificio, 3 o hasta su vecino más alto (como `edificio_plantas`)
    const plantasDe = (ed) => Math.max(3, ...db.edificio_vecinos.filter((v) => v.edificio === ed).map((v) => Number(v.puerta[0])));
    const blockedWith = (other) => db.blocks.some((b) => (b.blocker === userId && b.blocked === other) || (b.blocker === other && b.blocked === userId));
    // Como un servidor sin la migración del tablón; las pruebas del tablón ponen su propia ruta encima
    // El café del bajo (1.120): sin `simularCafe` (cafeMock.js), el servidor aún no tiene su migración
    if (table === 'rpc/viajeros_cartas') return json({uid:userId,cartas:[]});
    if (table.startsWith('rpc/cafe_')) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
    if (table.startsWith('rpc/tablon_') ||table.startsWith('rpc/piso_publicar_expuestos') || table.startsWith('rpc/piso_expuestos_de')) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
    if (table === 'rpc/sala_lectura_personajes') return json(db.sala_personajes ?? []);
    // 1.231 · LiboPremium, fase 1: la cuenta simulada prueba LiboPremium solo si la prueba lo dice (`db.socio_probador`)
    if (table === 'rpc/socio_soy_probador') return json(db.socio_probador === true);
    // 1.232 · El plan de prueba (`db.socio_plan`) y activarlo o dejarlo
    // 1.233 · Y sus Libocoins (20270209120000_socio_monedas.sql): 200/500 al mes (al subir, la diferencia) y +15/+30 al día,
    // apuntado en `db.socio_cobros` ({ mes_desde, mes_pagado, dia, dia_pagado }); «hoy» es el día que manda la app (o el de hoy)
    const CIFRAS_SOCIO = { premium: { mes: 200, dia: 15 }, plus: { mes: 500, dia: 30 } };
    const hoyMock = () => new Date().toISOString().slice(0, 10);
    const masDias = (d, n) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
    const estadoSocioMock = (extra = {}) => {
      const k = db.socio_cobros;
      const mes = db.socio_plan && k?.mes_desde ? { pagado: k.mes_pagado, siguiente: masDias(k.mes_desde, 30) } : null;
      // 1.235 · El regalo de bienvenida (db.socio_regalo) y las de + ya acabadas (de db.diarias)
      const series = db.diarias?.[userId]?.series ?? {};
      const acabadas = ['libreria', 'victoriana', 'barco'].filter((x) => (series[x] ?? 0) >= PIEZAS_MINIATURA);
      const regalo = { mueble: db.socio_regalo?.mueble ?? null, miniatura: db.socio_regalo?.miniatura ?? null };
      return { probador: db.socio_probador === true, plan: db.socio_plan ?? null, mes, regalo, acabadas, tickets: db.piso_cuentas?.[userId]?.tickets ?? 0, ...extra };
    };
    const cobrarSocio = (dia) => {
      const c = CIFRAS_SOCIO[db.socio_plan];
      if (!c || db.socio_probador !== true) return { mes: 0, dia: 0 };
      const k = (db.socio_cobros ??= { mes_desde: null, mes_pagado: 0, dia: null, dia_pagado: 0 });
      const hoy = dia ?? hoyMock();
      let mes = 0;
      let d = 0;
      if (!k.mes_desde || hoy >= masDias(k.mes_desde, 30)) [mes, k.mes_desde, k.mes_pagado] = [c.mes, hoy, c.mes];
      else if (c.mes > k.mes_pagado) [mes, k.mes_pagado] = [c.mes - k.mes_pagado, c.mes];
      if (dia) {
        if (!k.dia || dia > k.dia) [d, k.dia, k.dia_pagado] = [c.dia, dia, c.dia];
        else if (dia === k.dia && c.dia > k.dia_pagado) [d, k.dia_pagado] = [c.dia - k.dia_pagado, c.dia];
      }
      const cuenta = (db.piso_cuentas ??= {})[userId] ?? (db.piso_cuentas[userId] = { tickets: 0 });
      cuenta.tickets += mes + d;
      // 1.244 · La serie de socio (20270212120000_socio_serie.sql): con +, una pieza del puente por cada mes de socio
      if (db.socio_plan === 'plus' && !db.sinSocioSerie) {
        const sr = (db.socio_serie ??= { mes: null, pieza: null, desde: null });
        if (sr.mes !== k.mes_desde) {
          sr.mes = k.mes_desde;
          const mine = ((db.diarias ??= {})[userId] ??= { prendas: [], dias: {} });
          mine.series ??= seriesDeCola(mine.piezas ?? 0);
          const fase = mine.series.puente ?? 0;
          if (fase < PIEZAS_MINIATURA) {
            const inv = ((db.piso_inventario ??= {})[userId] ??= {});
            const viejo = idMiniatura(fase, 'puente');
            const nuevo = idMiniatura(fase + 1, 'puente');
            if (viejo) inv[viejo] = 0;
            inv[nuevo] = (inv[nuevo] ?? 0) + 1;
            mine.series.puente = fase + 1;
            const p = db.pisos.find((x) => x.user_id === userId);
            if (p && viejo) p.layout = { ...p.layout, items: p.layout.items.map((i) => (i.id === viejo ? { ...i, id: nuevo } : i)) };
            [sr.pieza, sr.desde] = [nuevo, sr.desde ?? fase];
          }
        }
      }
      return { mes, dia: d };
    };
    // Lo llegado de la serie y aún no contado a la app, una sola vez
    const entregarSerie = () => {
      const sr = db.socio_serie;
      if (!sr?.pieza) return {};
      const out = { serie: { pieza: sr.pieza, desde: sr.desde } };
      [sr.pieza, sr.desde] = [null, null];
      const c = db.piso_cuentas?.[userId] ?? {};
      return { ...out, inventario: { inicio_elegido: true, tickets: c.tickets ?? 0, sin_raro: 0, acabados: {}, reclamadas: [], copias: { ...(db.piso_inventario?.[userId] ?? {}) } } };
    };
    if (table === 'rpc/socio_mi_estado') return json(estadoSocioMock());
    if (table === 'rpc/socio_al_dia') {
      if (db.sinSocioMonedas) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
      const cobrado = cobrarSocio(req.postDataJSON?.()?.dia ?? null);
      return json(estadoSocioMock({ cobrado, ...entregarSerie() }));
    }
    if (table === 'rpc/socio_probar') {
      if (db.socio_probador !== true) return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message: 'socio:probador' }) });
      db.socio_plan = req.postDataJSON?.()?.plan ?? null;
      const cobrado = cobrarSocio(null);
      return json(estadoSocioMock({ cobrado, ...entregarSerie() }));
    }
    // 1.235 · Recoger el regalo de bienvenida y volver a empezar (como 20270210120000_socio_bienvenida.sql)
    if (table === 'rpc/socio_recoger') {
      const no = (message) => route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message }) });
      const { mueble = null, miniatura = null } = req.postDataJSON?.() ?? {};
      if (db.socio_probador !== true || !db.socio_plan) return no('socio:plan');
      if (!mueble && !miniatura) return no('socio:nada');
      const reg = (db.socio_regalo ??= { mueble: null, miniatura: null });
      const MUEBLES = ['libreria-nogal', 'estanteria-arco', 'estanteria-santuario', 'mesita-costura', 'kotatsu', 'mesa-raices'];
      if (mueble && !MUEBLES.includes(mueble)) return no('socio:mueble');
      if (mueble && reg.mueble) return no('socio:mueble-ya');
      if (miniatura && db.socio_plan !== 'plus') return no('socio:plus');
      if (miniatura && !['libreria', 'victoriana', 'barco'].includes(miniatura)) return no('socio:miniatura');
      if (miniatura && reg.miniatura) return no('socio:miniatura-ya');
      const mine = ((db.diarias ??= {})[userId] ??= { prendas: [], dias: {} });
      mine.series ??= seriesDeCola(mine.piezas ?? 0);
      const desde = miniatura ? (mine.series[miniatura] ?? 0) : null;
      if (miniatura && desde >= PIEZAS_MINIATURA) return no('socio:miniatura-tienes');
      db.piso_inventario ??= {};
      const inv = (db.piso_inventario[userId] ??= {});
      if (mueble) {
        inv[mueble] = (inv[mueble] ?? 0) + 1;
        reg.mueble = mueble;
      }
      let pieza = null;
      if (miniatura) {
        const viejo = idMiniatura(desde, miniatura);
        pieza = idMiniatura(PIEZAS_MINIATURA, miniatura);
        if (viejo) inv[viejo] = 0;
        inv[pieza] = (inv[pieza] ?? 0) + 1;
        const deVitrina = Object.entries(mine.series).filter(([k2]) => !esEspecialSerie(k2)).reduce((n, [, v]) => n + v, 0);
        if (deVitrina === 0 && !(inv['vitrina-miniaturas'] > 0)) inv['vitrina-miniaturas'] = 1;
        mine.series[miniatura] = PIEZAS_MINIATURA;
        mine.piezas = Object.values(mine.series).reduce((n, v) => n + v, 0);
        const p = db.pisos.find((x) => x.user_id === userId);
        if (p && viejo) p.layout = { ...p.layout, items: p.layout.items.map((i) => (i.id === viejo ? { ...i, id: pieza } : i)) };
        reg.miniatura = miniatura;
      }
      (db.llamadasSocio ??= []).push({ mueble, miniatura });
      const c = db.piso_cuentas?.[userId] ?? {};
      return json(estadoSocioMock({ recibido: { mueble, pieza, desde }, inventario: { inicio_elegido: true, tickets: c.tickets ?? 0, sin_raro: 0, acabados: {}, reclamadas: [], copias: { ...inv } } }));
    }
    // 1.236 · El retrato de gala y el marco de LiboPremium+ (como 20270211120000_socio_aspecto.sql). db.socio_aspecto: { userId:
    // { retrato, marco } }; db.socio_planes: el plan de los demás (el tuyo es db.socio_plan). Sin db.socio_aspecto, como sin la migración
    if (['rpc/socio_mi_aspecto', 'rpc/socio_elegir_aspecto', 'rpc/socio_aspectos'].includes(table)) {
      if (!db.socio_aspecto) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
      const RET = ['libo-corona', 'libo-rey', 'olmo', 'celestino', 'bruja', 'elfa', 'dragoncito', 'zorro', 'caballera', 'inventor', 'hechicera', 'druida'];
      const MAR = ['bosque', 'grimorio', 'sakura', 'dragon', 'kitsune', 'alquimia', 'noche', 'caballero'];
      const body = req.postDataJSON?.() ?? {};
      const planDe = (id) => (id === userId ? (db.socio_probador === true ? db.socio_plan : null) : db.socio_planes?.[id]);
      const mio = () => ({ retrato: db.socio_aspecto[userId]?.retrato ?? null, marco: db.socio_aspecto[userId]?.marco ?? null });
      if (table === 'rpc/socio_mi_aspecto') return json(mio());
      if (table === 'rpc/socio_elegir_aspecto') {
        const no = (message) => route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message }) });
        if (planDe(userId) !== 'plus') return no('socio:plus');
        if (body.retrato != null && !RET.includes(body.retrato)) return no('socio:retrato');
        if (body.marco != null && !MAR.includes(body.marco)) return no('socio:marco');
        db.socio_aspecto[userId] = { retrato: body.retrato ?? null, marco: body.marco ?? null };
        (db.llamadasAspecto ??= []).push({ ...db.socio_aspecto[userId] });
        return json(mio());
      }
      const ids = (body.ids ?? []).slice(0, 60);
      return json(ids.filter((id) => planDe(id) === 'plus' && (db.socio_aspecto[id]?.retrato || db.socio_aspecto[id]?.marco)).map((id) => ({ user_id: id, retrato: db.socio_aspecto[id].retrato ?? null, marco: db.socio_aspecto[id].marco ?? null })));
    }
    if (table === 'rpc/socio_volver_a_empezar') {
      if (db.socio_probador !== true) return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message: 'socio:probador' }) });
      db.socio_regalo = null;
      return json(estadoSocioMock());
    }
    if (table === 'rpc/socio_dejar_de_probar') {
      db.socio_plan = null;
      return json({ probador: db.socio_probador === true, plan: null });
    }
    // 1.165: el busto del personaje en la Comunidad. Sin `db.comunidadPersonajes`, como sin la migración (los retratos de antes)
    if (table === 'rpc/comunidad_personajes') {
      if (!db.comunidadPersonajes) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
      const ids = (req.postDataJSON?.()?.ids ?? []).slice(0, 60);
      return json((db.pisos ?? []).filter((p) => ids.includes(p.user_id) && p.personaje).map((p) => ({ user_id: p.user_id, personaje: p.personaje })));
    }
    // La Lonja: `db.lonja` es lo que devuelve `piso_lonja`; las reglas de verdad se prueban en lonja.rls.test.js
    if (table.startsWith('rpc/piso_lonja') || table === 'rpc/piso_estiba_zarpar' || table === 'rpc/piso_taller_recoger') {
      const l = db.lonja;
      if (!l) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'no existe' }) });
      const body = req.postDataJSON?.() ?? {};
      if (table === 'rpc/piso_lonja_poner') {
        l.mias.push({ id: randomUUID(), da: body.doy, busca_mueble: body.pido, busca_tickets: body.precio, busca_rareza: body.clase, creada: new Date().toISOString() });
        l.libres[body.doy] -= 1;
      }
      if (table === 'rpc/piso_lonja_retirar') {
        const o = l.mias.find((x) => x.id === body.cual);
        l.mias = l.mias.filter((x) => x !== o);
        l.libres[o.da] = (l.libres[o.da] ?? 0) + 1;
      }
      if (table === 'rpc/piso_lonja_aceptar') {
        const o = l.puestos.find((x) => x.id === body.cual);
        l.puestos = l.puestos.filter((x) => x !== o);
        l.tickets -= o.busca_tickets ?? 0;
        l.cambios.hechos += 1;
      }
      if (table === 'rpc/piso_lonja_buscar') l.buscas = body.quiere ? [...(l.buscas ?? []), body.cual] : l.buscas.filter((m) => m !== body.cual);
      if (table === 'rpc/piso_taller_recoger') {
        l.talleres.find((t) => t.id === body.cual).recogido = true;
        l.sellos += 30;
      }
      // La estiba simulada: cuenta los huecos sin comprobar la carga (eso se prueba en estiba.rls.test.js)
      if (table === 'rpc/piso_estiba_zarpar') {
        const e = l.estiba;
        const celdas = body.carga.reduce((n, c) => n + e.piezas.find((p) => p.id === c.pieza).celdas.length, 0);
        const sellos = celdas >= e.total ? 7 : celdas * 100 >= e.total * 80 ? 4 : celdas * 100 >= e.total * 50 ? 2 : 1;
        e.hecha = { carga: body.carga, celdas, total: e.total, sellos };
        l.sellos += sellos;
      }
      if (table === 'rpc/piso_lonja_canjear') {
        const premio = l.estiba?.pared.find((a) => a.id === body.que);
        const acabado = body.que.startsWith('acabado:') ? body.que.split(':') : null;
        if (premio) {
          l.sellos -= premio.precio;
          premio.tienes = true;
        } else if (acabado) {
          l.sellos -= l.estiba.acabados[acabado[1]];
          l.libres[acabado[2]] -= 1;
          l.libresAcabado.push({ mueble: acabado[2], acabado: acabado[1], libres: 1 });
        } else {
          l.sellos -= body.que === 'sin-comision' ? 10 : body.que === 'hueco' ? 14 : 18;
          if (body.que === 'sin-comision') l.sinComision = (l.sinComision ?? 0) + 1;
          if (body.que.startsWith('toldo:')) l.toldos = [...l.toldos, body.que.slice(6)];
        }
      }
      return json(l);
    }
    // 1.118 · Gestos y placas del sofá: `db.parejas` = { placas, gestos (los que te llegan: [{ de, gesto }]), enviados,
    // cupo (a quién ya no se puede hacer otro gesto todavía) }. Sin él, como si no estuviera la migración.
    if (['rpc/sala_gesto', 'rpc/sala_gestos_nuevos', 'rpc/sala_placas', 'rpc/sala_placa_libro'].includes(table)) {
      if (!db.parejas) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'no existe' }) });
      const p = db.parejas;
      const body = req.postDataJSON?.() ?? {};
      p.placas ??= [];
      if (table === 'rpc/sala_gesto') {
        (p.enviados ??= []).push({ quien: body.quien, gesto: body.gesto });
        if ((p.cupo ?? []).includes(body.quien)) return json(false);
        (p.cupo ??= []).push(body.quien);
        return json(true);
      }
      if (table === 'rpc/sala_gestos_nuevos') return json((p.gestos ?? []).splice(0));
      if (table === 'rpc/sala_placa_libro') {
        const uid = db.citas?.mia?.cita === body.cita ? db.citas.mia.uid : null;
        const placa = p.placas.find((x) => x.uid === uid);
        if (!placa) return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message: 'sala:placa' }) });
        const titulo = String(body.titulo ?? '').trim();
        if (!placa.libros.some((l) => l.titulo.toLowerCase() === titulo.toLowerCase())) placa.libros.push({ titulo, mio: true });
        (p.apuntados ??= []).push({ cita: body.cita, titulo });
      }
      return json(p.placas);
    }
    // 1.117 · La cita de lectura: `db.citas` = { amigos, invitaciones, mia, otroLate (el amigo late a la vez) }. Sin él,
    // como si no estuviera la migración. La hora es la de este reloj.
    if (table.startsWith('rpc/sala_cita')) {
      if (!db.citas) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'no existe' }) });
      const c = db.citas;
      const body = req.postDataJSON?.() ?? {};
      const ahora = Date.now();
      c.amigos ??= [];
      c.invitaciones ??= [];
      (c.llamadas ??= []).push({ rpc: table.slice(4), body });
      const vista = (x) => {
        if (!x) return null;
        const estado = x.estado === 'aceptada' && x.fin <= ahora ? 'terminada' : x.estado;
        return { ...x, estado, otro_aqui: Boolean(c.otroLate) && estado === 'aceptada' && ahora >= x.empieza };
      };
      if (table === 'rpc/sala_citas') return json({ amigos: c.amigos, invitaciones: c.invitaciones.map(vista), mia: vista(c.mia), ahora });
      if (table === 'rpc/sala_cita_invitar') {
        const amigo = c.amigos.find((x) => x.uid === body.amigo);
        const empieza = ahora + body.en_min * 60000;
        c.mia = { cita: randomUUID(), soy: 'anfitrion', uid: amigo.uid, alias: amigo.alias, avatar_id: amigo.avatar_id, minutos: body.minutos, empieza, fin: empieza + body.minutos * 60000, estado: 'invitada', juntos: 0, mios: 0 };
        return json(vista(c.mia));
      }
      if (table === 'rpc/sala_cita_responder') {
        const inv = c.invitaciones.find((x) => x.cita === body.cita);
        c.invitaciones = c.invitaciones.filter((x) => x !== inv);
        if (body.acepta) {
          const empieza = Math.max(inv.empieza, ahora);
          c.mia = { ...inv, soy: 'invitado', estado: 'aceptada', empieza, fin: empieza + inv.minutos * 60000, juntos: 0, mios: 0 };
        } else c.mia = { ...inv, soy: 'invitado', estado: 'no_vino' };
        return json(vista(c.mia));
      }
      if (table === 'rpc/sala_cita_latido') {
        const m = c.mia;
        if (m?.cita === body.cita && m.estado === 'aceptada' && ahora >= m.empieza && ahora < m.fin) {
          const minuto = Math.floor((ahora - m.empieza) / 60000);
          m.minutos_latidos = [...new Set([...(m.minutos_latidos ?? []), minuto])];
          m.mios = m.minutos_latidos.length;
          if (c.otroLate) m.juntos = m.mios;
        }
        return json(vista(m));
      }
      if (table === 'rpc/sala_cita_dejar') {
        const m = c.mia;
        if (m?.cita === body.cita) c.mia = m.estado === 'aceptada' && ahora >= m.empieza ? { ...m, estado: 'terminada' } : null;
        return json(null);
      }
      return json(null);
    }
    // La sala: `db.sala` = { lomos, saludos (quien te saluda), enviados }. Sin él, como si no estuviera la migración
    if (['rpc/sala_libreria', 'rpc/sala_lomo_dejar', 'rpc/sala_lomo_retirar', 'rpc/sala_saludar', 'rpc/sala_saludos_nuevos'].includes(table)) {
      if (!db.sala) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'no existe' }) });
      const sala = db.sala;
      const body = req.postDataJSON?.() ?? {};
      const vista = () => ({ total: sala.lomos.length, lomos: sala.lomos });
      if (table === 'rpc/sala_lomo_dejar') sala.lomos.unshift({ id: randomUUID(), titulo: body.nuevo, alias: 'Ana lectora', mio: true });
      if (table === 'rpc/sala_lomo_retirar') sala.lomos = sala.lomos.filter((l) => l.id !== body.lomo);
      if (table === 'rpc/sala_saludar') {
        (sala.enviados ??= []).push(body.quien);
        return json(true);
      }
      if (table === 'rpc/sala_saludos_nuevos') return json((sala.saludos ?? []).splice(0));
      return json(vista());
    }
    if (table === 'rpc/asignar_edificio') {
      let mine = db.edificio_vecinos.find((v) => v.user_id === userId);
      if (!mine) {
        const ed = 'edificio-1';
        const free = ['1A', '1B', '2A', '2B', '3A', '3B'].find((p) => !db.edificio_vecinos.some((v) => v.edificio === ed && v.puerta === p));
        mine = { user_id: userId, edificio: ed, puerta: free };
        db.edificio_vecinos.push(mine);
      }
      return json({ edificio: mine.edificio, puerta: mine.puerta });
    }
    // 1.166 (20270103120000_regalos_amigos.sql): regalar a amigos y regalos envueltos. Sin `db.regalosAmigos`, como sin la migración
    const amigosEntre = (a, b) => a !== b && db.follows.some((x) => x.follower === a && x.followed === b) && db.follows.some((x) => x.follower === b && x.followed === a) && db.profiles.find((p) => p.user_id === b)?.community_enabled && !blockedWith(b);
    const vecinoDe = (para) => {
      const mio = db.edificio_vecinos?.find((v) => v.user_id === userId);
      const suyo = db.edificio_vecinos?.find((v) => v.user_id === para);
      return Boolean(para !== userId && mio && suyo && mio.edificio === suyo.edificio && db.profiles.find((p) => p.user_id === para)?.community_enabled && !blockedWith(para));
    };
    if (['rpc/piso_puedo_regalar', 'rpc/piso_regalos_por_abrir', 'rpc/piso_regalo_abrir'].includes(table)) {
      if (!db.regalosAmigos) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
      const porAbrir = () =>
        (db.piso_regalos ?? [])
          .filter((r) => r.para === userId && !r.abierto)
          .slice(0, 10)
          .map((r) => ({ id: r.id, de: r.de, alias: db.profiles.find((p) => p.user_id === r.de)?.alias ?? null, avatar_id: null, mueble: r.mueble, acabado: r.acabado ?? null, creado: r.creado }));
      if (table === 'rpc/piso_puedo_regalar') {
        const para = route.request().postDataJSON()?.para;
        return json(vecinoDe(para) || amigosEntre(userId, para));
      }
      if (table === 'rpc/piso_regalo_abrir') {
        const id = route.request().postDataJSON()?.regalo;
        const r = (db.piso_regalos ?? []).find((x) => x.id === id && x.para === userId);
        if (r && !r.abierto) r.abierto = new Date().toISOString();
        return json(porAbrir());
      }
      return json(porAbrir());
    }
    // La visita desde la Comunidad, como la migración: vecinos o seguidos, con comunidad activa y sin bloqueo
    if (table === 'rpc/piso_visita') {
      if (db.sinPisoVisita) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
      const lector = route.request().postDataJSON()?.lector;
      const yo = db.edificio_vecinos.find((v) => v.user_id === userId);
      const suyo = db.edificio_vecinos.find((v) => v.user_id === lector);
      const perfil = db.profiles.find((p) => p.user_id === lector);
      const piso = db.pisos.find((p) => p.user_id === lector);
      const puede = perfil?.community_enabled && !blockedWith(lector) && (suyo?.edificio === yo?.edificio || db.follows.some((f) => f.follower === userId && f.followed === lector));
      return json(puede && suyo && piso ? { user_id: lector, alias: perfil.alias, avatar_id: perfil.avatar_id, puerta: suyo.puerta, layout: piso.layout, miniaturas: Math.min(30, db.diarias?.[lector]?.piezas ?? 0), series: { ...(db.diarias?.[lector]?.series ?? seriesDeCola(db.diarias?.[lector]?.piezas ?? 0)) } } : null);
    }
    // 1.151 · La llave de tu edificio, como la migración 20261230120000_edificio_amigos.sql (las reglas de verdad, en
    // edificioAmigos.rls.test.js). Solo si la prueba la simula con `db.edificio_llaves = []`; si no, como un servidor sin ella
    // 1.153 · La app Amigos, como `supabase/migrations/20270101120000_amigos.sql` (las reglas de verdad, en
    // src/features/social/__tests__/amigos.rls.test.js). Solo si la prueba la simula con `db.amigos = {}`; si no, como un
    // servidor sin la migración
    // 1.168 · El «me gusta» de las reseñas y las sugerencias de Lectores, como `20270104120000_lectores_destacados.sql` (las reglas
    // de verdad, en src/features/social/__tests__/lectoresDestacados.rls.test.js). Solo si la prueba lo simula con
    // `db.megusta = { likes: [{ review_id, user_id, created_at }], cafes: [{ user_id, nombre, nivel, reputacion }] }`; si no, como un
    // servidor sin la migración
    if (['rpc/resena_megusta', 'rpc/resenas_megusta', 'rpc/lectores_destacados'].includes(table)) {
      if (!db.megusta) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
      const mg = db.megusta;
      mg.likes ??= [];
      mg.cafes ??= [];
      const body = req.postDataJSON?.() ?? {};
      (mg.llamadas ??= []).push({ rpc: table.slice(4), body });
      const fail = (message) => route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message }) });
      const perfil = (id) => db.profiles.find((p) => p.user_id === id);
      const miembro = (id) => Boolean(perfil(id)?.community_enabled);
      const visible = (rid) => {
        const r = db.public_reviews.find((x) => x.id === rid);
        return r && r.status === 'published' && r.user_id && miembro(r.user_id) && !blockedWith(r.user_id) ? r.user_id : null;
      };
      const total = (rid) => mg.likes.filter((l) => l.review_id === rid).length;
      const mio = (rid) => mg.likes.some((l) => l.review_id === rid && l.user_id === userId);
      if (table === 'rpc/resena_megusta') {
        if (!miembro(userId)) return fail('Activa la comunidad en tu perfil para dar «me gusta».');
        const autor = visible(body.resena);
        if (!autor) return fail('Esta reseña ya no está disponible.');
        if (autor === userId) return fail('No puedes dar «me gusta» a tu propia reseña.');
        if (body.dar && !mio(body.resena)) mg.likes.push({ review_id: body.resena, user_id: userId, created_at: new Date().toISOString() });
        if (!body.dar) mg.likes = mg.likes.filter((l) => !(l.review_id === body.resena && l.user_id === userId));
        return json({ megusta: mio(body.resena), total: total(body.resena) });
      }
      if (table === 'rpc/resenas_megusta') {
        const ids = body.ids ?? [];
        if (ids.length > 100) return fail('Demasiadas reseñas a la vez.');
        return json(
          db.public_reviews
            .filter((r) => ids.includes(r.id) && (r.user_id === userId || visible(r.id)))
            .map((r) => ({ id: r.id, total: total(r.id), mio: mio(r.id) })),
        );
      }
      if (!miembro(userId)) return json({ resenas: [], cafes: [] });
      const desde = Date.now() - 30 * 86400000;
      const sigo = (id) => db.follows.some((x) => x.follower === userId && x.followed === id);
      const ok = (id) => id && id !== userId && miembro(id) && !blockedWith(id);
      const porAutor = {};
      for (const l of mg.likes) {
        if (Date.parse(l.created_at) < desde || !miembro(l.user_id)) continue;
        const r = db.public_reviews.find((x) => x.id === l.review_id);
        if (!r || r.status !== 'published' || !ok(r.user_id)) continue;
        const a = (porAutor[r.user_id] ??= { megusta: 0, ultimo: 0, porResena: {} });
        a.megusta += 1;
        a.ultimo = Math.max(a.ultimo, Date.parse(l.created_at));
        a.porResena[r.id] = (a.porResena[r.id] ?? 0) + 1;
      }
      const titulo = (a) => {
        const top = Object.entries(a.porResena).sort((x, y) => y[1] - x[1])[0]?.[0];
        const r = db.public_reviews.find((x) => x.id === top);
        return db.works?.find((w) => w.id === r?.work_id)?.title ?? null;
      };
      const resenas = Object.entries(porAutor)
        .sort(([, a], [, b]) => b.megusta - a.megusta || b.ultimo - a.ultimo)
        .slice(0, 10)
        .map(([id, a]) => ({ user_id: id, alias: perfil(id)?.alias ?? null, avatar_id: perfil(id)?.avatar_id ?? null, megusta: a.megusta, titulo: titulo(a), sigo: sigo(id) }));
      const cafes = mg.cafes
        .filter((c) => ok(c.user_id))
        .sort((a, b) => b.nivel - a.nivel || b.reputacion - a.reputacion)
        .slice(0, 10)
        .map((c) => ({ user_id: c.user_id, alias: perfil(c.user_id)?.alias ?? null, avatar_id: perfil(c.user_id)?.avatar_id ?? null, cafe: c.nombre, nivel: c.nivel, reputacion: c.reputacion, sigo: sigo(c.user_id) }));
      return json({ resenas, cafes });
    }
    if (table.startsWith('rpc/amigos_')) {
      if (!db.amigos) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
      const am = db.amigos;
      am.codigos ??= {};
      am.lectura ??= {};
      am.recomendaciones ??= [];
      am.juntos ??= [];
      const body = req.postDataJSON?.() ?? {};
      (am.llamadas ??= []).push({ rpc: table.slice(4), body });
      const fail = (message) => route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message }) });
      const perfil = (id) => db.profiles.find((p) => p.user_id === id);
      const miembro = (id) => Boolean(perfil(id)?.community_enabled);
      const sigue = (a, b) => db.follows.some((f) => f.follower === a && f.followed === b);
      const amigo = (otro) => otro !== userId && miembro(otro) && !blockedWith(otro) && sigue(userId, otro) && sigue(otro, userId);
      const mini = (id) => ({ user_id: id, alias: perfil(id)?.alias ?? null, avatar_id: perfil(id)?.avatar_id ?? null });
      const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const nuevo = () => Array.from({ length: 8 }, () => letras[Math.floor(Math.random() * 32)]).join('');
      const codigoDe = (id) => (am.codigos[id] ??= nuevo());
      const lect = (id) => (am.lectura[id] ??= { ver_leyendo: true, ver_terminados: true, ver_juntos: true, leyendo: null, terminados: null });
      const limpio = (c) => String(c ?? '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      const viva = (l) => !l.usada && !l.retirada && Date.parse(l.caduca) > Date.now();
      const edificioDe = (id) => db.edificio_vecinos?.find((v) => v.user_id === id)?.edificio ?? null;
      const mismo = (a, b) => (a ?? '').toLowerCase() === (b ?? '').toLowerCase();
      if (!miembro(userId)) return fail('Activa la comunidad para ver a tus amigos.');
      if (table === 'rpc/amigos_mi_codigo') return json(codigoDe(userId));
      if (table === 'rpc/amigos_buscar_codigo') {
        const cod = limpio(body.cod);
        const id = Object.keys(am.codigos).find((k) => am.codigos[k] === cod);
        return json(id && id !== userId && miembro(id) && !blockedWith(id) ? mini(id) : null);
      }
      if (table === 'rpc/amigos_ajustes') {
        const l = lect(userId);
        Object.assign(l, { ver_leyendo: body.leyendo !== false, ver_terminados: body.terminados !== false, ver_juntos: body.juntos !== false });
        if (!l.ver_leyendo) l.leyendo = null;
        if (!l.ver_terminados) l.terminados = null;
        if (!l.ver_juntos) for (const j of am.juntos) j.avances && delete j.avances[userId];
        return json({ leyendo: l.ver_leyendo, terminados: l.ver_terminados, juntos: l.ver_juntos });
      }
      if (table === 'rpc/amigos_publicar') {
        const l = lect(userId);
        l.leyendo = l.ver_leyendo ? (body.leyendo ?? []).slice(0, 3) : null;
        l.terminados = l.ver_terminados ? (body.terminados ?? []).slice(0, 5) : null;
        if (l.ver_juntos) {
          for (const a of body.avances ?? []) {
            const j = am.juntos.find((x) => x.id === a.id && x.estado === 'activa' && [x.de, x.para].includes(userId));
            if (j) (j.avances ??= {})[userId] = Math.max(0, Math.min(100, Math.round(a.pct)));
          }
        }
        return json(null);
      }
      if (table === 'rpc/amigos_recomendar') {
        if (!amigo(body.para)) return fail('Solo se recomienda a amigos: os tenéis que seguir los dos.');
        if (am.recomendaciones.some((r) => r.de === userId && r.para === body.para && mismo(r.titulo, body.titulo))) return fail('Ya le recomendaste este libro.');
        const r = { id: randomUUID(), de: userId, para: body.para, titulo: body.titulo, autor: body.autor ?? '', frase: body.frase, creada: new Date().toISOString(), vista: false };
        am.recomendaciones.unshift(r);
        return json({ id: r.id, creada: r.creada });
      }
      if (table === 'rpc/amigos_recomendaciones_vistas') {
        for (const r of am.recomendaciones) if (r.para === userId) r.vista = true;
        return json(null);
      }
      if (table === 'rpc/amigos_juntos_proponer') {
        if (!amigo(body.para)) return fail('Solo se lee a la vez con amigos: os tenéis que seguir los dos.');
        const abiertas = am.juntos.filter((x) => x.estado !== 'retirada');
        if (abiertas.some((x) => mismo(x.titulo, body.titulo) && [x.de, x.para].includes(userId) && [x.de, x.para].includes(body.para))) return fail('Ya estáis con este libro.');
        if (abiertas.filter((x) => [x.de, x.para].includes(userId)).length >= 3) return fail('Ya tienes tres lecturas a la vez: deja una para empezar otra.');
        const j = { id: randomUUID(), de: userId, para: body.para, titulo: body.titulo, autor: body.autor ?? '', estado: 'invitada', avances: {}, creada: new Date().toISOString() };
        am.juntos.unshift(j);
        return json({ id: j.id });
      }
      if (table === 'rpc/amigos_juntos_responder') {
        const j = am.juntos.find((x) => x.id === body.juntos && x.para === userId && x.estado === 'invitada');
        if (!j) return fail('Esta propuesta ya no está.');
        j.estado = body.acepta ? 'activa' : 'retirada';
        return json(null);
      }
      if (table === 'rpc/amigos_juntos_dejar') {
        const j = am.juntos.find((x) => x.id === body.juntos && [x.de, x.para].includes(userId));
        if (j) j.estado = 'retirada';
        return json(null);
      }
      if (table === 'rpc/amigos_dar_llave') {
        if (!amigo(body.para)) return fail('La llave, solo a amigos: os tenéis que seguir los dos.');
        if (!db.edificio_llaves) return fail('Aún no tienes piso en el edificio.');
        const ed = edificioDe(userId);
        if (ed && edificioDe(body.para) === ed) return fail('Ya vivís en el mismo edificio.');
        if (db.edificio_llaves.some((l) => l.de === userId && l.para === body.para && viva(l))) return fail('Ya le diste una llave: aún no la ha usado.');
        const nueva = { codigo: db.siguienteLlave ?? nuevo(), edificio: ed, de: userId, para: body.para, caduca: new Date(Date.now() + 7 * 86400000).toISOString() };
        delete db.siguienteLlave;
        db.edificio_llaves.push(nueva);
        return json({ codigo: nueva.codigo, caduca: nueva.caduca });
      }
      if (table === 'rpc/amigos_panel') {
        codigoDe(userId);
        const mi = lect(userId);
        const ed = edificioDe(userId);
        const amigos = db.follows
          .filter((f) => f.follower === userId && amigo(f.followed))
          .map((f) => {
            const l = am.lectura[f.followed];
            return { ...mini(f.followed), vecino: Boolean(ed && edificioDe(f.followed) === ed), leyendo: l && !l.ver_leyendo ? null : (l?.leyendo ?? []), terminados: l && !l.ver_terminados ? null : (l?.terminados ?? []) };
          })
          .sort((a, b) => String(a.alias).localeCompare(String(b.alias)));
        const solicitudes = db.follows.filter((f) => f.followed === userId && miembro(f.follower) && !blockedWith(f.follower) && !sigue(userId, f.follower)).map((f) => ({ ...mini(f.follower), desde: f.created_at }));
        const esperando = db.follows.filter((f) => f.follower === userId && miembro(f.followed) && !blockedWith(f.followed) && !sigue(f.followed, userId)).map((f) => mini(f.followed));
        const recomendaciones = am.recomendaciones.filter((r) => r.para === userId && !blockedWith(r.de)).slice(0, 20).map((r) => ({ ...r, alias: perfil(r.de)?.alias ?? null, avatar_id: perfil(r.de)?.avatar_id ?? null }));
        const juntos = am.juntos
          .filter((j) => j.estado !== 'retirada' && [j.de, j.para].includes(userId))
          .map((j) => {
            const con = j.de === userId ? j.para : j.de;
            const suya = am.lectura[con];
            return { id: j.id, con, alias: perfil(con)?.alias ?? null, avatar_id: perfil(con)?.avatar_id ?? null, titulo: j.titulo, autor: j.autor, estado: j.estado, propuse: j.de === userId, avance_mio: j.avances?.[userId] ?? null, avance_suyo: suya && !suya.ver_juntos ? null : (j.avances?.[con] ?? null), creada: j.creada ?? null };
          });
        const llaves = (db.edificio_llaves ?? []).filter((l) => l.para === userId && viva(l) && !blockedWith(l.de) && l.edificio !== ed).map((l) => ({ codigo: l.codigo, de: l.de, alias: perfil(l.de)?.alias ?? null, avatar_id: perfil(l.de)?.avatar_id ?? null, caduca: l.caduca, creada: l.creada ?? null }));
        const llavesDadas = (db.edificio_llaves ?? []).filter((l) => l.de === userId && l.para && viva(l)).map((l) => l.para);
        return json({ codigo: am.codigos[userId], ajustes: { leyendo: mi.ver_leyendo, terminados: mi.ver_terminados, juntos: mi.ver_juntos }, amigos, solicitudes, esperando, recomendaciones, juntos, llaves, llaves_dadas: llavesDadas });
      }
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
    }
    // 1.250 · Vivir con un amigo, solo si la prueba lo pide (db.edificio_peticiones); si no, como sin la migración: null
    if (['rpc/edificio_mis_peticiones', 'rpc/edificio_puertas', 'rpc/edificio_vivir_con', 'rpc/edificio_responder', 'rpc/edificio_peticion_quitar'].includes(table)) {
      if (!db.edificio_peticiones) return json(null);
      const body = req.postDataJSON?.() ?? {};
      const fail = (message) => route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message }) });
      const pets = db.edificio_peticiones;
      const casa = (id) => db.edificio_vecinos.find((v) => v.user_id === id);
      const alias = (id) => db.profiles.find((p) => p.user_id === id)?.alias ?? null;
      const invita = (de, para) => (db.edificio_llaves ?? []).find((l) => l.de === de && l.para === para && !l.usada && !l.retirada);
      const ver = (amigo) => {
        const ed = casa(amigo)?.edificio;
        if (!ed) return { motivo: 'sin_edificio' };
        const mio = casa(userId)?.edificio;
        if (mio === ed) return { motivo: 'ya_vives' };
        const puertas = ['3A', '3B', '2A', '2B', '1A', '1B'].map((puerta) => {
          const v = db.edificio_vecinos.find((x) => x.edificio === ed && x.puerta === puerta);
          return { puerta, libre: !v, alias: v ? alias(v.user_id) : null };
        });
        return {
          motivo: puertas.some((p) => p.libre) ? null : 'lleno',
          invitado: Boolean(invita(amigo, userId)),
          dejas: db.edificio_vecinos.filter((v) => v.edificio === mio && v.user_id !== userId).length,
          pedida: pets.find((p) => p.de === userId && p.para === amigo && p.estado === 'pendiente')?.puerta ?? null,
          puertas,
        };
      };
      if (table === 'rpc/edificio_puertas') return json(ver(body.amigo));
      if (table === 'rpc/edificio_vivir_con') {
        const v = ver(body.amigo);
        if (v.motivo) return fail('Ahora mismo no te puedes mudar a ese edificio.');
        if (!v.puertas.some((p) => p.puerta === body.quiere && p.libre)) return fail('Esa puerta ya no está libre: elige otra.');
        for (const p of pets) if (p.de === userId && p.estado === 'pendiente') p.estado = 'retirada';
        const llave = invita(body.amigo, userId);
        if (llave) {
          llave.usada = true;
          Object.assign(casa(userId), { edificio: casa(body.amigo).edificio, puerta: body.quiere });
          return json({ mudado: true, puerta: body.quiere });
        }
        pets.push({ id: randomUUID(), de: userId, para: body.amigo, puerta: body.quiere, estado: 'pendiente', creada: new Date().toISOString(), vista: false });
        return json({ mudado: false, puerta: body.quiere });
      }
      const p = pets.find((x) => x.id === body.peticion);
      if (table === 'rpc/edificio_responder') {
        if (!p || p.para !== userId || p.estado !== 'pendiente') return fail('Esta petición ya no está.');
        p.estado = body.acepta ? 'aceptada' : 'rechazada';
        if (body.acepta) Object.assign(casa(p.de), { edificio: casa(userId).edificio, puerta: p.puerta });
        return json({ mudado: Boolean(body.acepta), puerta: p.puerta });
      }
      if (table === 'rpc/edificio_peticion_quitar') {
        if (p?.de === userId) Object.assign(p, { vista: true, estado: p.estado === 'pendiente' ? 'retirada' : p.estado });
        return json(null);
      }
      const con = (x, id) => ({ ...x, alias: alias(id), avatar_id: db.profiles.find((q) => q.user_id === id)?.avatar_id ?? null });
      const enviada = pets.find((x) => x.de === userId && x.estado === 'pendiente');
      const hecha = pets.find((x) => x.de === userId && x.estado === 'aceptada' && !x.vista);
      return json({
        recibidas: pets.filter((x) => x.para === userId && x.estado === 'pendiente').map((x) => con(x, x.de)),
        enviada: enviada ? con(enviada, enviada.para) : null,
        hecha: hecha ? con(hecha, hecha.para) : null,
      });
    }
    if (['rpc/edificio_dar_llave', 'rpc/edificio_mis_llaves', 'rpc/edificio_retirar_llave', 'rpc/edificio_ver_llave', 'rpc/edificio_mudarse', 'rpc/edificio_irse'].includes(table)) {
      if (!db.edificio_llaves) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
      const body = req.postDataJSON?.() ?? {};
      const fail = (message) => route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message }) });
      const mine = db.edificio_vecinos.find((v) => v.user_id === userId);
      const viva = (l) => !l.usada && !l.retirada && Date.parse(l.caduca) > Date.now();
      const cod = String(body.cod ?? '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      const llave = db.edificio_llaves.find((l) => l.codigo === cod);
      const vecinosDe = (ed) => db.edificio_vecinos.filter((v) => v.edificio === ed).length;
      // 1.152: primero en las plantas que hay; llenas, en la siguiente (hasta 5)
      const puertaLibre = (ed) => {
        const alto = plantasDe(ed);
        const libres = ['1A', '1B', '2A', '2B', '3A', '3B', '4A', '4B', '5A', '5B'].filter((p) => Number(p[0]) <= alto + 1 && !db.edificio_vecinos.some((v) => v.edificio === ed && v.puerta === p));
        return libres.find((p) => Number(p[0]) <= alto) ?? libres[0];
      };
      const miembro = db.profiles.find((p) => p.user_id === userId)?.community_enabled;
      if (table === 'rpc/edificio_dar_llave') {
        if (!miembro) return fail('Activa la comunidad para dar llaves.');
        if (db.edificio_llaves.filter((l) => l.de === userId && viva(l)).length >= 3) return fail('Ya tienes tres llaves sin usar: retira una o espera a que la usen.');
        const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        const codigo = db.siguienteLlave ?? Array.from({ length: 8 }, () => letras[Math.floor(Math.random() * 32)]).join('');
        delete db.siguienteLlave;
        const nueva = { codigo, edificio: mine.edificio, de: userId, caduca: new Date(Date.now() + 7 * 86400000).toISOString() };
        db.edificio_llaves.push(nueva);
        return json({ codigo, caduca: nueva.caduca });
      }
      if (table === 'rpc/edificio_mis_llaves') return json(db.edificio_llaves.filter((l) => l.de === userId && viva(l)).reverse().map((l) => ({ codigo: l.codigo, caduca: l.caduca })));
      if (table === 'rpc/edificio_retirar_llave') {
        if (llave?.de !== userId || !viva(llave)) return json(null);
        llave.retirada = true;
        return json(true);
      }
      if (table === 'rpc/edificio_ver_llave') {
        if (!llave || !viva(llave) || blockedWith(llave.de)) return json({ motivo: 'no_sirve' });
        const n = vecinosDe(llave.edificio);
        const motivo = !miembro ? 'comunidad' : mine?.edificio === llave.edificio ? 'ya_vives' : llave.de === userId ? 'tuya' : n >= 10 ? 'lleno' : null;
        const de = db.profiles.find((p) => p.user_id === llave.de);
        return json({ motivo, de: { alias: de?.alias ?? null, avatar_id: de?.avatar_id ?? null }, vecinos: n, plantas: plantasDe(llave.edificio), caduca: llave.caduca });
      }
      if (table === 'rpc/edificio_mudarse') {
        if (!llave || !viva(llave)) return fail('Esta llave ya no abre ninguna puerta.');
        if (mine?.edificio === llave.edificio) return fail('Ya vives en este edificio.');
        const puerta = puertaLibre(llave.edificio);
        if (!puerta) return fail('El edificio está lleno: no queda ninguna puerta libre.');
        if (mine) Object.assign(mine, { edificio: llave.edificio, puerta });
        else db.edificio_vecinos.push({ user_id: userId, edificio: llave.edificio, puerta });
        Object.assign(llave, { usada: true, usada_por: userId });
        return json({ edificio: llave.edificio, puerta });
      }
      if (table === 'rpc/edificio_irse') {
        if (!mine || vecinosDe(mine.edificio) <= 1) return fail('Ya vives sola o solo en tu edificio.');
        mine.edificio = `edificio-${userId.slice(0, 8)}`;
        for (const l of db.edificio_llaves) if (l.de === userId && viva(l)) l.retirada = true;
        return json({ edificio: mine.edificio, puerta: mine.puerta });
      }
    }
    if (table === 'rpc/edificio_portal') {
      const mine = db.edificio_vecinos.find((v) => v.user_id === userId);
      if (!mine) return json(null);
      const vecinos = db.edificio_vecinos
        .filter((v) => v.edificio === mine.edificio)
        .map((v) => ({ v, p: db.profiles.find((x) => x.user_id === v.user_id) }))
        .filter(({ v, p }) => v.user_id === userId || (p?.community_enabled && !blockedWith(v.user_id)))
        .map(({ v, p }) => ({
          user_id: v.user_id,
          puerta: v.puerta,
          alias: p?.alias ?? null,
          avatar_id: p?.avatar_id ?? null,
          yo: v.user_id === userId,
          layout: db.pisos.find((x) => x.user_id === v.user_id)?.layout ?? null,
          // 1.69 (SPEC §69): el personaje, si la prueba simula la migración (db.personajes = true)
          ...(db.personajes ? { personaje: db.pisos.find((x) => x.user_id === v.user_id)?.personaje ?? null } : {}),
          // Místicos, bloque 2: el legendario que acompaña, si la prueba simula la migración (db.misticos = true)
          ...(db.misticos ? { companero: db.pisos.find((x) => x.user_id === v.user_id)?.companero ?? null } : {}),
          sello_dado: db.piso_sellos.find((x) => x.de === userId && x.para === v.user_id)?.sello ?? null,
          sello_recibido: db.piso_sellos.find((x) => x.de === v.user_id && x.para === userId)?.sello ?? null,
        }));
      const n = db.edificio_vecinos.filter((v) => v.edificio === mine.edificio).length;
      return json({ edificio: mine.edificio, puerta: mine.puerta, vecinos, plantas: plantasDe(mine.edificio), libres: Math.max(0, 10 - n) });
    }
    // 1.71 (SPEC §71): libro de visitas y «me gusta» por mueble (solo si la prueba lo pide con db.vecinosSocial)
    if (['rpc/piso_social', 'rpc/piso_firmar', 'rpc/piso_megusta'].includes(table)) {
      if (!db.vecinosSocial) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function in the schema cache' }) });
      const body = req.postDataJSON();
      const fail = (message) => route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message }) });
      const piso = body.piso;
      const mio = db.edificio_vecinos.find((v) => v.user_id === userId);
      const visibleUser = (u) => u !== userId && mio && db.edificio_vecinos.find((v) => v.user_id === u)?.edificio === mio.edificio && db.profiles.find((p) => p.user_id === u)?.community_enabled && !blockedWith(u);
      if (piso !== userId && !visibleUser(piso)) return fail('Ese piso no está en tu edificio.');
      db.piso_visitas ??= [];
      db.piso_megusta ??= [];
      const items = db.pisos.find((p) => p.user_id === piso)?.layout.items ?? [];
      const alias = (u) => db.profiles.find((p) => p.user_id === u)?.alias ?? null;
      const social = () => ({
        visitas: db.piso_visitas.filter((v) => v.piso === piso && (v.de === userId || visibleUser(v.de))).sort((a, b) => b.creado.localeCompare(a.creado)).slice(0, 20).map((v) => ({ de: v.de, alias: alias(v.de), avatar_id: null, frase: v.frase, dia: v.dia })),
        megusta: db.piso_megusta.filter((m) => m.piso === piso && items.some((i) => i.uid === m.uid && i.id === m.mueble)).reduce((acc, m) => ({ ...acc, [m.uid]: (acc[m.uid] ?? 0) + 1 }), {}),
        mios: db.piso_megusta.filter((m) => m.piso === piso && m.de === userId).map((m) => m.uid),
        regalos: piso === userId ? (db.piso_regalos ?? []).filter((r) => r.para === userId).map((r) => ({ ...r, alias: alias(r.de) })).reverse() : [],
      });
      if (table === 'rpc/piso_social') return json(social());
      if (piso === userId) return fail('Solo se puede en el piso de un vecino de tu edificio.');
      if (table === 'rpc/piso_firmar') {
        if (!['saludo', 'leer', 'luz', 'cafe', 'pronto', 'gracias'].includes(body.frase)) return fail('Esa frase no está en el libro de visitas.');
        const dia = new Date().toISOString().slice(0, 10);
        const hoy = db.piso_visitas.find((v) => v.piso === piso && v.de === userId && v.dia === dia);
        if (hoy) Object.assign(hoy, { frase: body.frase, creado: new Date().toISOString() });
        else db.piso_visitas.push({ piso, de: userId, dia, frase: body.frase, creado: new Date().toISOString() });
        return json(social());
      }
      const item = items.find((i) => i.uid === body.uid);
      if (!item) return fail('Ese mueble ya no está en su piso.');
      db.piso_megusta = db.piso_megusta.filter((m) => !(m.piso === piso && m.de === userId && m.uid === body.uid));
      if (body.si) db.piso_megusta.push({ piso, de: userId, uid: body.uid, mueble: item.id });
      return json(social());
    }
    // 1.80: el casino del sótano, como 20261110120000_hotel_casino.sql (solo si la prueba lo pide con db.casino =
    // { fichas, semana, manos: [], barajas: [[cartas…], …] }). Cada reparto usa la siguiente baraja de `barajas` (sin
    // ellas, una fija): así la prueba sabe qué sale. La mesa para dos, con `amigos` y `mesas` (el amigo es simulado:
    // la prueba mueve su mano a mano en mock.db.casino.mesas[i].suya). La caja, con `caja` (los ids que ya tienes) y
    // `sobre` (los premios que trae el sobre del casino; sin él, uno fijo)
    if (
      [
        'rpc/piso_casino',
        'rpc/piso_casino_repartir',
        'rpc/piso_casino_jugar',
        'rpc/piso_casino_invitar',
        'rpc/piso_casino_aceptar',
        'rpc/piso_casino_rechazar',
        'rpc/piso_casino_mesa_jugar',
        'rpc/piso_casino_canjear',
        'rpc/piso_casino_invitar_garbanzos',
        'rpc/piso_casino_lata_canjear',
        'rpc/piso_casino_cambiar',
        'rpc/piso_casino_ruleta',
        'rpc/piso_casino_ruleta_girar',
        'rpc/piso_casino_chisteras',
        'rpc/piso_casino_chisteras_ver',
        'rpc/piso_casino_chisteras_elegir',
        'rpc/piso_casino_chisteras_canjear',
        'rpc/piso_casino_vitrina',
      ].includes(table)
    ) {
      if (!db.casino) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function in the schema cache' }) });
      const ca = db.casino;
      ca.fichas ??= 0;
      ca.semana ??= 0;
      ca.manos ??= [];
      ca.barajas ??= [];
      ca.garbanzos ??= CASINO.garbanzosInicio;
      ca.amigos ??= [];
      ca.mesas ??= [];
      ca.caja ??= [];
      ca.lata ??= [];
      ca.tickets ??= 30;
      ca.cambio ??= { aTickets: 0, aGarbanzos: 0 };
      const body = req.postDataJSON?.() ?? {};
      const mesa = body.mesa ? ca.mesas.find((m) => m.id === body.mesa) : null;
      if (mesa) body.dia = mesa.dia;
      const llegar = () => {
        if (ca.garbanzosDia !== body.dia) ca.garbanzos += CASINO.garbanzosDia;
        ca.garbanzosDia = body.dia;
      };
      const fail = (message) => route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message }) });
      const hoy = ca.manos.filter((m) => m.dia === body.dia && m.mano <= 3);
      const deGarbanzos = ca.manos.filter((m) => m.dia === body.dia && m.mano > 3);
      const delDia = () => ca.manos.filter((m) => m.dia === body.dia && m.mano <= 3);
      const garbanzosHoy = () => ca.manos.filter((m) => m.dia === body.dia && m.mano > 3);
      const abierta = hoy.find((m) => m.estado === 'jugando' && !m.mesa);
      const guardadas = ca.mesas.filter((m) => m.anfitrion && m.dia === body.dia && m.estado === 'invitada' && !m.solo_garbanzos).length;
      const cerrar = (m, fin, extra = 0) => {
        const premio = Math.min(CASINO[fin] + extra, Math.max(0, CASINO.tope - ca.semana));
        m.estado = fin;
        m.fichas = premio;
        ca.semana += premio;
        ca.fichas += premio;
      };
      const estado = () => ({
        dia: body.dia,
        fichas: ca.fichas,
        semana: ca.semana,
        tope: CASINO.tope,
        manos: delDia()
          .map((m) => ({
            mano: m.mano,
            mesa: m.mesa ?? null,
            tuyas: m.tuyas,
            crupier: ['jugando', 'esperando'].includes(m.estado) ? m.crupier.slice(0, 1) : m.crupier,
            tu: valor(m.tuyas),
            suyo: ['jugando', 'esperando'].includes(m.estado) ? null : valor(m.crupier),
            estado: m.estado,
            fichas: m.fichas,
          })),
        quedan: Math.max(0, CASINO.manos - delDia().length),
        quedanGarbanzos: Math.max(0, CASINO.mesasGarbanzos - garbanzosHoy().length - ca.mesas.filter((m) => m.anfitrion && m.solo_garbanzos && m.estado === 'invitada').length),
        tickets: ca.tickets,
        lata: LATA.map((a) => ({ id: a.id, precio: a.precio, tienes: ca.lata.includes(a.id) })),
        cambio: ca.cambio,
        jugando: ca.manos.some((m) => m.dia === body.dia && m.estado === 'jugando' && !m.mesa),
        garbanzos: ca.garbanzos,
        amigos: ca.amigos,
        mesas: ca.mesas
          .filter((m) => ['invitada', 'jugando'].includes(m.estado) || m.dia === body.dia)
          .map((m) => {
            const mia = ca.manos.find((h) => h.mesa === m.id);
            const cerrada = m.estado === 'cerrada';
            return {
              id: m.id,
              dia: m.dia,
              anfitrion: m.anfitrion,
              solo_garbanzos: Boolean(m.solo_garbanzos),
              amigo: m.amigo,
              estado: m.estado,
              fichas: m.fichas,
              garbanzos: m.garbanzos,
              crupier: cerrada ? m.crupier : m.estado === 'jugando' ? m.crupier.slice(0, 1) : [],
              suyo: cerrada ? valor(m.crupier) : null,
              mia: mia ? { mano: mia.mano, tuyas: mia.tuyas, tu: valor(mia.tuyas), estado: mia.estado, fichas: mia.fichas } : null,
              suya: m.suya ? { estado: m.suya.estado, cartas: m.suya.tuyas.length, tuyas: cerrada ? m.suya.tuyas : null, tu: cerrada ? valor(m.suya.tuyas) : null } : null,
              apuesta: cerrada ? m.apuesta : null,
            };
          }),
        caja: CAJA.map((a) => ({ id: a.id, tipo: a.tipo, precio: a.precio, tienes: ca.caja.includes(a.id) })),
      });
      const final = (tuyas, crupier) => {
        const tu = valor(tuyas);
        const suyo = valor(crupier);
        if (tu > 21) return 'perdida';
        if (tu === 21 && tuyas.length === 2) return suyo === 21 && crupier.length === 2 ? 'empate' : 'veintiuna';
        return suyo > 21 || tu > suyo ? 'ganada' : tu === suyo ? 'empate' : 'perdida';
      };
      // Con los dos terminados, el crupier destapa y pide hasta 17; la apuesta, a quien quede más cerca de 21
      const resolver = (m) => {
        const mia = ca.manos.find((h) => h.mesa === m.id);
        if (m.estado !== 'jugando' || mia.estado === 'jugando' || m.suya.estado === 'jugando') return;
        while (valor(m.crupier) < 17) m.crupier.push(m.mazo.shift());
        mia.crupier = m.crupier;
        if (m.solo_garbanzos) mia.estado = final(mia.tuyas, m.crupier);
        else cerrar(mia, final(mia.tuyas, m.crupier), CASINO.compania);
        const puntos = (t) => (valor(t) > 21 ? -1 : valor(t));
        const yo = puntos(mia.tuyas);
        const otro = puntos(m.suya.tuyas);
        m.apuesta = yo > otro ? 'ganas' : yo < otro ? 'pierdes' : 'empate';
        if (m.apuesta === 'ganas') {
          ca.fichas += 2 * m.fichas;
          ca.garbanzos += 2 * m.garbanzos;
        } else if (m.apuesta === 'empate') {
          ca.fichas += m.fichas;
          ca.garbanzos += m.garbanzos;
        }
        m.estado = 'cerrada';
      };
      if (table === 'rpc/piso_casino_invitar') {
        const amigo = ca.amigos.find((a) => a.uid === body.amigo);
        if (!amigo) return fail('Solo se juega en pareja con un amigo: alguien a quien sigues y te sigue.');
        if (body.fichas > CASINO.apuestaFichas || body.garbanzos > CASINO.apuestaGarbanzos) return fail('Se apuestan como mucho 10 fichas y 50 garbanzos.');
        llegar();
        if (ca.fichas < body.fichas || ca.garbanzos < body.garbanzos) return fail('No tienes tanto para apostar.');
        if (hoy.length + guardadas >= CASINO.manos) return fail('Hoy ya has jugado tus tres manos, o las que quedan están guardadas para otras mesas: vuelve mañana.');
        if (ca.mesas.some((m) => m.amigo.uid === amigo.uid && m.dia === body.dia && m.estado !== 'rechazada' && !m.solo_garbanzos)) return fail('Hoy ya tenéis una mesa los dos: una al día por pareja.');
        ca.mesas.unshift({ id: `mesa-${ca.mesas.length + 1}`, dia: body.dia, anfitrion: true, amigo, estado: 'invitada', fichas: body.fichas, garbanzos: body.garbanzos });
        return json(estado());
      }
      if (table === 'rpc/piso_casino_invitar_garbanzos') {
        const amigo = ca.amigos.find((a) => a.uid === body.amigo);
        if (!amigo) return fail('Solo se juega en pareja con un amigo: alguien a quien sigues y te sigue.');
        if (!(body.garbanzos >= 1 && body.garbanzos <= CASINO.apuestaGarbanzos)) return fail('En una mesa de garbanzos se apuesta de 1 a 50.');
        llegar();
        if (ca.garbanzos < body.garbanzos) return fail('No tienes tanto para apostar.');
        ca.mesas.unshift({ id: `mesa-${ca.mesas.length + 1}`, dia: body.dia, anfitrion: true, amigo, estado: 'invitada', fichas: 0, garbanzos: body.garbanzos, solo_garbanzos: true });
        return json(estado());
      }
      if (table === 'rpc/piso_casino_lata_canjear') {
        const a = LATA.find((x) => x.id === body.articulo);
        if (!a) return fail('Eso no está en la lata.');
        if (ca.lata.includes(a.id)) return fail('Eso ya lo tienes.');
        if (ca.garbanzos < a.precio) return fail('Te faltan garbanzos para eso.');
        ca.garbanzos -= a.precio;
        ca.lata.push(a.id);
        return json(estado());
      }
      if (table === 'rpc/piso_casino_cambiar') {
        const aTickets = body.sentido === 'a-tickets';
        const hecho = aTickets ? ca.cambio.aTickets : ca.cambio.aGarbanzos;
        if (hecho + CASINO.cambioTickets > CASINO.topeCambio) return fail('Esta semana ya has cambiado todo lo que se puede.');
        if (aTickets) {
          ca.garbanzos -= CASINO.cambioGarbanzos;
          ca.tickets += CASINO.cambioTickets;
          ca.cambio.aTickets += CASINO.cambioTickets;
        } else {
          ca.tickets -= CASINO.cambioTickets;
          ca.garbanzos += CASINO.vueltaGarbanzos;
          ca.cambio.aGarbanzos += CASINO.cambioTickets;
        }
        return json(estado());
      }
      if (table === 'rpc/piso_casino_ruleta' || table === 'rpc/piso_casino_ruleta_girar') {
        if (!ca.ruleta) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function in the schema cache' }) });
        const ru = ca.ruleta;
        ru.giros ??= {};
        ru.tienes ??= [];
        const lunes = lunesDe(body.dia);
        const vista = () => ({
          semana: lunes,
          casillas: RULETA.map((c) => ({ ...c, tienes: ru.tienes.includes(c.id) })),
          repetido: RULETA_REPETIDO,
          giro: ru.giros[lunes] ?? null,
          fichas: ca.fichas,
          garbanzos: ca.garbanzos,
        });
        if (table === 'rpc/piso_casino_ruleta') return json(vista());
        if (ru.giros[lunes]) return fail('Esta semana ya has girado la ruleta.');
        llegar();
        const n = ru.sale ?? 0;
        const c = RULETA[n];
        const giro = { casilla: n, premio: c.id, repetido: false, fichas: 0, garbanzos: 0 };
        if (c.tipo === 'fichas') giro.fichas = c.cantidad;
        else if (c.tipo === 'garbanzos') giro.garbanzos = c.cantidad;
        else if (ru.tienes.includes(c.id)) Object.assign(giro, { repetido: true, fichas: RULETA_REPETIDO });
        // (muebles, prenda y el mapache, que es un compañero)
        else ru.tienes.push(c.id);
        ca.fichas += giro.fichas;
        ca.garbanzos += giro.garbanzos;
        ru.giros[lunes] = giro;
        return json(vista());
      }
      // 1.111 · La vitrina: `ca.vitrina = { tienes, hitos, amigos: { [uid]: { alias, tienes, hitos, fichas, garbanzos } } }`
      if (table === 'rpc/piso_casino_vitrina') {
        if (!ca.vitrina) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function in the schema cache' }) });
        const vi = ca.vitrina;
        if (body.otro) {
          const o = vi.amigos?.[body.otro];
          if (!o) return fail('Solo se ve la vitrina de un amigo: os tenéis que seguir los dos.');
          return json({ uid: body.otro, alias: o.alias, tienes: o.tienes ?? [], hitos: o.hitos ?? [], fichas: o.fichas ?? 0, garbanzos: o.garbanzos ?? 0 });
        }
        return json({ uid: userId, tienes: vi.tienes ?? [], hitos: vi.hitos ?? [], fichas: ca.fichas, garbanzos: ca.garbanzos });
      }
      // 1.110 · Las chisteras: `ca.chisteras = { barajas: [[inicio, cambios]…], partidas: {} }` (las barajas, en orden; sin
      // ellas, al azar)
      if (table.startsWith('rpc/piso_casino_chisteras')) {
        if (!ca.chisteras) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function in the schema cache' }) });
        const ch = ca.chisteras;
        ch.partidas ??= {};
        ch.perfectas ??= 0;
        const p = ch.partidas[body.dia];
        const vista = (extra = {}) => ({
          dia: body.dia,
          estado: p?.estado ?? null,
          ronda: p?.ronda ?? 1,
          rondas: p?.rondas ?? [],
          aciertos: p?.aciertos ?? 0,
          fichas: p?.fichas ?? 0,
          perfectas: ch.perfectas,
          reglas: CHISTERAS_JUEGO,
          semana: ca.semana,
          tope: CASINO.tope,
          fichasCuenta: ca.fichas,
          // 1.112 · Los sellos (`ch.canjes`: lo ya cambiado; `ch.acabables`: muebles con copia lisa), solo con `ch.premios`
          tienda: ch.premios
            ? {
                sellos: ch.perfectas - (ch.canjes ?? []).reduce((n, id) => n + PREMIOS_CHISTERAS.find((x) => x.id === id).sellos, 0),
                premios: PREMIOS_CHISTERAS.map((x) => ({ id: x.id, tipo: x.tipo, sellos: x.sellos, tienes: (ch.canjes ?? []).includes(x.id) })),
                acabables: ch.acabables ?? [],
              }
            : undefined,
          ...extra,
        });
        if (table === 'rpc/piso_casino_chisteras') return json(vista());
        if (table === 'rpc/piso_casino_chisteras_canjear') {
          const x = PREMIOS_CHISTERAS.find((q) => q.id === body.premio);
          if (!x) return fail('Eso no se cambia por sellos.');
          ch.canjes ??= [];
          if (ch.canjes.includes(x.id)) return fail('Eso ya lo tienes.');
          if (vista().tienda.sellos < x.sellos) return fail('Te faltan sellos: se gana uno con cada partida perfecta.');
          if (x.tipo === 'acabado' && !(ch.acabables ?? []).includes(body.mueble)) return fail('Necesitas una copia lisa guardada de ese mueble, sin colocar ni recién llegada.');
          ch.canjes.push(x.id);
          if (ca.vitrina) ca.vitrina.tienes = [...(ca.vitrina.tienes ?? []), x.id];
          return json(vista());
        }
        if (p?.estado === 'hecha') return fail('Hoy ya has jugado a las chisteras: mañana, más.');
        if (table === 'rpc/piso_casino_chisteras_ver') {
          llegar();
          const q = (ch.partidas[body.dia] ??= { estado: 'jugando', ronda: 1, rondas: [], aciertos: 0, fichas: 0 });
          const n = CHISTERAS_JUEGO.cambios[q.ronda - 1];
          const [inicio, cambios] = ch.barajas?.shift() ?? [Math.floor(Math.random() * 3), Array.from({ length: n }, () => Math.floor(Math.random() * 3))];
          Object.assign(q, { inicio, cambios });
          const r = vista({ inicio, cambios });
          return json({ ...r, estado: 'jugando' });
        }
        if (!p?.cambios) return fail('Primero mira la ronda.');
        const conejo = conejoTras(p.inicio, p.cambios);
        const acierto = conejo === body.chistera;
        p.aciertos += acierto ? 1 : 0;
        p.rondas.push({ elegida: body.chistera, conejo, acierto });
        p.cambios = null;
        if (p.ronda >= CHISTERAS_JUEGO.rondas) {
          p.estado = 'hecha';
          p.fichas = Math.min(CHISTERAS_JUEGO.premios[p.aciertos], Math.max(0, CASINO.tope - ca.semana));
          ca.fichas += p.fichas;
          ca.semana += p.fichas;
          if (p.aciertos === 3) ch.perfectas += 1;
        } else p.ronda += 1;
        return json(vista({ elegida: body.chistera, conejo, acierto }));
      }
      if (table === 'rpc/piso_casino_canjear') {
        const a = CAJA.find((x) => x.id === body.articulo);
        if (!a) return fail('Eso no está en la caja.');
        if (a.tipo !== 'sobre' && ca.caja.includes(a.id)) return fail('Eso ya lo tienes.');
        if (ca.fichas < a.precio) return fail('Te faltan fichas para eso.');
        ca.fichas -= a.precio;
        if (a.tipo !== 'sobre') {
          ca.caja.push(a.id);
          return json(estado());
        }
        return json({ ...estado(), premios: ca.sobre ?? [{ mueble: 'sofa', rareza: 'poco-comun', nuevo: true }] });
      }
      if (table === 'rpc/piso_casino_rechazar') {
        if (!mesa || mesa.estado !== 'invitada') return fail('Esa mesa ya no se puede retirar.');
        mesa.estado = 'rechazada';
        return json(estado());
      }
      if (table === 'rpc/piso_casino_aceptar') {
        if (!mesa || mesa.anfitrion || mesa.estado !== 'invitada') return fail('Esa mesa ya no te espera.');
        llegar();
        if (!mesa.solo_garbanzos && hoy.length >= CASINO.manos) return fail('Alguno de los dos ya ha jugado sus tres manos de hoy.');
        if (ca.fichas < mesa.fichas || ca.garbanzos < mesa.garbanzos) return fail('Alguno de los dos ya no tiene lo que se apostaba.');
        ca.fichas -= mesa.fichas;
        ca.garbanzos -= mesa.garbanzos;
        const mazo = ca.barajas.shift() ?? [9, 8, 6, 5, 22, 12, 1, 2, 3, 4, 7, 10, 11];
        // Como el servidor: anfitrión [1, 3], invitado [2, 4], crupier [5, 6]; aquí, el invitado eres tú
        ca.manos.push({ dia: body.dia, mano: mesa.solo_garbanzos ? 11 + deGarbanzos.length : hoy.length + 1, mesa: mesa.id, tuyas: [mazo[1], mazo[3]], crupier: [mazo[4], mazo[5]], mazo: [], estado: 'jugando', fichas: 0 });
        mesa.suya = { tuyas: [mazo[0], mazo[2]], estado: 'jugando' };
        mesa.crupier = [mazo[4], mazo[5]];
        mesa.mazo = mazo.slice(6);
        mesa.estado = 'jugando';
        return json(estado());
      }
      if (table === 'rpc/piso_casino_mesa_jugar') {
        const mia = mesa && ca.manos.find((h) => h.mesa === mesa.id && h.estado === 'jugando');
        if (!mesa || mesa.estado !== 'jugando' || !mia) return fail('No tienes ninguna mano abierta en esa mesa.');
        if (body.accion === 'pedir') {
          mia.tuyas.push(mesa.mazo.shift());
          if (valor(mia.tuyas) >= 21) mia.estado = 'esperando';
        } else mia.estado = 'esperando';
        resolver(mesa);
        return json(estado());
      }
      if (table === 'rpc/piso_casino') {
        // El amigo simulado juega «por su cuenta» (la prueba mueve su mano): su jugada resuelve la mesa, como en el servidor
        ca.mesas.forEach(resolver);
        return json(estado());
      }
      if (table === 'rpc/piso_casino_repartir') {
        llegar();
        if (abierta) return fail('Termina antes la mano que tienes.');
        if (hoy.length >= CASINO.manos) return fail('Hoy ya has jugado tus tres manos: vuelve mañana.');
        if (hoy.length + guardadas >= CASINO.manos) return fail('Esa mano la tienes guardada para la mesa a la que has invitado: retira la invitación si prefieres jugarla a solas.');
        const mazo = ca.barajas.shift() ?? [9, 8, 6, 5, 12, 1, 2, 3, 4, 7, 10, 11];
        const m = { dia: body.dia, mano: hoy.length + 1, tuyas: [mazo[0], mazo[2]], crupier: [mazo[1], mazo[3]], mazo: mazo.slice(4), estado: 'jugando', fichas: 0 };
        ca.manos.push(m);
        if (valor(m.tuyas) === 21) cerrar(m, valor(m.crupier) === 21 ? 'empate' : 'veintiuna');
        return json(estado());
      }
      if (!abierta) return fail('No tienes ninguna mano abierta.');
      if (body.accion === 'pedir') {
        abierta.tuyas.push(abierta.mazo.shift());
        if (valor(abierta.tuyas) > 21) {
          cerrar(abierta, 'perdida');
          return json(estado());
        }
        if (valor(abierta.tuyas) < 21) return json(estado());
      }
      while (valor(abierta.crupier) < 17) abierta.crupier.push(abierta.mazo.shift());
      const tu = valor(abierta.tuyas);
      const suyo = valor(abierta.crupier);
      cerrar(abierta, suyo > 21 || tu > suyo ? 'ganada' : tu === suyo ? 'empate' : 'perdida');
      return json(estado());
    }
    // 1.171: el inventario como lo devuelve piso_mi_inventario (para la misión que trae una pieza)
    const inventarioDe = (uid) => {
      const c = db.piso_cuentas?.[uid] ?? {};
      const reclamadas = (db.piso_reclamos ?? []).filter((k) => k.startsWith(`${uid}:`)).map((k) => `mision:${k.split(':').slice(1).join(':')}`).sort();
      return { inicio_elegido: c.inicio_elegido ?? true, tickets: c.tickets ?? 0, sin_raro: c.sin_raro ?? 0, acabados: db.piso_acabados?.[uid] ?? {}, reclamadas, copias: db.piso_inventario?.[uid] ?? {} };
    };
    // 1.209 · El calendario de visitas y lo que se gana leyendo (20270121120000_calendario_visitas.sql), como la migración; solo si la
    // prueba lo pide con db.calendario (si no, como sin la migración). db.llamadasCalendario apunta lo que se pide
    const CAL_RPC = ['rpc/piso_calendario', 'rpc/piso_calendario_marcar', 'rpc/piso_ganado_leyendo', 'rpc/piso_cobrar_lectura', 'rpc/piso_cobrar_libro'];
    if (CAL_RPC.includes(table)) {
      if (!db.calendario) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
      const falla = (message) => route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message }) });
      const cu = ((db.piso_cuentas ??= {})[userId] ??= { tickets: 0 });
      const cal = (db.calendario[userId] ??= { visitas: 0, dia: null });
      const ganados = (db.ganados ??= {});
      const body = req.postDataJSON() ?? {};
      (db.llamadasCalendario ??= []).push(table.slice(4));
      const estadoCal = (dia) => ({
        visitas: cal.visitas,
        marcadas: cal.visitas === 0 ? 0 : ((cal.visitas - 1) % CASILLAS) + 1,
        vuelta: cal.visitas === 0 ? 1 : Math.floor((cal.visitas - 1) / CASILLAS) + 1,
        ultimo: cal.dia,
        puede: !cal.dia || (dia ?? cal.hoy ?? '9999') > cal.dia,
        tickets: cu.tickets ?? 0,
      });
      if (table === 'rpc/piso_calendario') return json(estadoCal(body.dia));
      if (table === 'rpc/piso_calendario_marcar') {
        if (cal.dia && body.dia <= cal.dia) return falla('Hoy ya has marcado tu visita.');
        cal.visitas += 1;
        cal.dia = body.dia;
        const n = ((cal.visitas - 1) % CASILLAS) + 1;
        const vuelta = Math.floor((cal.visitas - 1) / CASILLAS) + 1;
        const pr = premioDe(n, vuelta);
        cu.tickets = (cu.tickets ?? 0) + pr.tickets;
        let mueble = pr.mueble;
        if (mueble) {
          const inv = ((db.piso_inventario ??= {})[userId] ??= {});
          if (inv[mueble] > 0) mueble = null;
          else inv[mueble] = 1;
        }
        return json({ ...estadoCal(body.dia), casilla: n, premio: { tickets: pr.tickets, mueble }, inventario: inventarioDe(userId) });
      }
      const mios = (ganados[userId] ??= []);
      if (table === 'rpc/piso_ganado_leyendo') return json({ leer_hoy: mios.some((g) => g.clave === `leer:${body.dia}`), libros_semana: mios.filter((g) => g.semana === body.semana).length, tickets: cu.tickets ?? 0 });
      let gana = 0;
      if (table === 'rpc/piso_cobrar_lectura' && !mios.some((g) => g.clave === `leer:${body.dia}`)) {
        // 1.212 · El día que llevas tu planta perfecta a casa, 20
        gana = db.huerto?.[userId]?.efecto === body.dia ? PERFECTA.leer : LEYENDO.dia;
        mios.push({ clave: `leer:${body.dia}`, tickets: gana });
      }
      if (table === 'rpc/piso_cobrar_libro' && mios.filter((g) => g.semana === body.semana).length < LEYENDO.librosSemana && !mios.some((g) => g.clave === `libro:${body.libro}`)) {
        mios.push({ clave: `libro:${body.libro}`, semana: body.semana });
        gana = LEYENDO.libro;
      }
      cu.tickets = (cu.tickets ?? 0) + gana;
      return json({ ganados: gana, inventario: inventarioDe(userId) });
    }
    // 1.210 · Tu huertecito (20270122120000_huerto.sql), como la migración; solo si la prueba lo pide con db.huerto (si no, como sin
    // la migración). Con la terracita (reformas ≥ 1), el sobre de bienvenida; el sol, si ese día se ha cobrado la lectura.
    // db.llamadasHuerto apunta lo que se pide
    // 1.212 · La planta perfecta (20270123120000_huerto_perfecta_y_visitas.sql): con tres estrellas, sale si db.huertoSuerte < 0,2
    // (sin él, nunca: las pruebas la ponen a mano), da el doble y se lleva a tu piso con piso_huerto_llevar
    // 1.213 · Cosechar entera y el herbario (20270124120000_huerto_cosecha_herbario.sql); db.sinCosecha, como sin esa migración
    // 1.214 · El ramito de cada cosecha entera y regalarlo (20270125120000_huerto_sobres_ramitos.sql); db.sinRamitos, como sin ella
    if (['rpc/piso_huerto', 'rpc/piso_huerto_plantar', 'rpc/piso_huerto_regar', 'rpc/piso_huerto_recoger', 'rpc/piso_huerto_llevar', 'rpc/piso_huerto_cosechar', 'rpc/piso_huerto_regalar_ramito'].includes(table)) {
      if (table === 'rpc/piso_huerto_regalar_ramito' && db.sinRamitos) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
      if (table === 'rpc/piso_huerto_cosechar' && db.sinCosecha) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
      if (!db.huerto) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
      const falla = (message) => route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message }) });
      const cu = ((db.piso_cuentas ??= {})[userId] ??= { tickets: 0 });
      const body = req.postDataJSON() ?? {};
      (db.llamadasHuerto ??= []).push({ fn: table.slice(4), ...body });
      const d = body.dia;
      const hu = (db.huerto[userId] ??= {});
      const terraza = (cu.reformas ?? 0) >= 1;
      if (terraza) {
        hu.semillas ??= { ...BIENVENIDA };
        hu.macetas ??= {};
      }
      hu.herbario ??= {};
      hu.ramitos ??= {};
      const ramitoHoy = () => (db.piso_regalos ?? []).some((r) => r.de === userId && String(r.mueble).startsWith('ramito-') && Date.now() - Date.parse(r.creado) < 864e5);
      const anotar = (planta, estrellas, perfecta) => {
        const antes = hu.herbario[planta];
        hu.herbario[planta] = { dia: antes?.dia ?? d, veces: (antes?.veces ?? 0) + 1, estrellas: Math.max(antes?.estrellas ?? 0, estrellas), perfecta: Boolean(antes?.perfecta || perfecta) };
        return !antes;
      };
      const sol = (db.ganados?.[userId] ?? []).some((g) => g.clave === `leer:${d}`);
      const llevas = hu.dia === d ? (hu.hoy ?? 0) : 0;
      const estado = () =>
        terraza
          ? { terraza: true, macetas: Object.entries(hu.macetas).map(([k, x]) => ({ maceta: Number(k), planta: x.planta, fase: x.fase, riegos: x.riegos, mimo: x.mimo, perfecta: Boolean(x.perfecta), regada: x.regada === d, recogida: x.recogida === d })), semillas: hu.semillas, ganado: hu.dia === d ? (hu.hoy ?? 0) : 0, tope: TOPE_DIA, sol, efecto: hu.efecto === d, herbario: db.sinCosecha ? undefined : hu.herbario, ...(db.sinRamitos ? {} : { ramitos: hu.ramitos, ramito_hoy: ramitoHoy() }), tickets: cu.tickets ?? 0 }
          : { terraza: false, macetas: [], semillas: {}, ganado: 0, tope: TOPE_DIA, sol, efecto: hu.efecto === d, herbario: {}, ramitos: {}, ramito_hoy: ramitoHoy(), tickets: cu.tickets ?? 0 };
      if (table === 'rpc/piso_huerto') return json(estado());
      if (table === 'rpc/piso_huerto_regalar_ramito') {
        const { para, planta } = body;
        if (!PLANTAS[planta]) return falla('Ese ramito no existe.');
        if (!(vecinoDe(para) || amigosEntre(userId, para))) return falla('Solo se puede regalar a un amigo o a un vecino de tu edificio.');
        if (ramitoHoy()) return falla('Ya has regalado tu ramito de hoy; mañana, otro.');
        if (!((hu.ramitos[planta] ?? 0) > 0)) return falla('No te quedan ramitos de esa planta: salen al cosecharla entera.');
        hu.ramitos[planta] -= 1;
        const mueble = muebleDeRamito(planta);
        const inv = ((db.piso_inventario ??= {})[para] ??= {});
        inv[mueble] = (inv[mueble] ?? 0) + 1;
        (db.piso_regalos ??= []).push({ id: (db.piso_regalos?.length ?? 0) + 1, de: userId, para, mueble, creado: new Date().toISOString(), abierto: null });
        return json({ ...estado(), regalado: planta });
      }
      if (!terraza) return falla('Tu huerto está en la terracita: primero, esa reforma.');
      const k = body.maceta;
      if (!(k >= 1 && k <= 6)) return falla('Esa maceta no está en tu jardinera.');
      const punto = Math.max(1, Math.min(3, body.punto ?? 1));
      const x = hu.macetas[k];
      if (table === 'rpc/piso_huerto_plantar') {
        if (!PLANTAS[body.planta]) return falla('Esa semilla no se puede plantar.');
        if (x) return falla('Esa maceta ya tiene su planta.');
        if (!(hu.semillas[body.planta] > 0)) return falla('No te quedan semillas de esa.');
        hu.semillas[body.planta] -= 1;
        hu.macetas[k] = { planta: body.planta, fase: 1, riegos: 1, mimo: punto, regada: d, recogida: null };
        return json(estado());
      }
      if (!x) return falla('En esa maceta no hay nada plantado.');
      const fases = PLANTAS[x.planta].fases;
      if (table === 'rpc/piso_huerto_regar') {
        if (x.regada === d) return falla('Hoy ya la has regado.');
        const madura = x.fase < fases && x.fase + 1 >= fases;
        const sale = madura && !x.perfecta && estrellasDe(x.mimo + punto, x.riegos + 1) === PERFECTA.estrellas && (db.huertoSuerte ?? 1) < PERFECTA.prob;
        x.regada = d;
        x.riegos += 1;
        x.mimo += punto;
        x.fase = Math.min(fases, x.fase + 1);
        x.perfecta = Boolean(x.perfecta || sale);
        return json({ ...estado(), punto, perfecta: sale });
      }
      if (table === 'rpc/piso_huerto_llevar') {
        if (!x.perfecta) return falla('Solo las plantas perfectas se pueden llevar a tu piso.');
        if (x.fase < fases) return falla('Aún no ha madurado.');
        delete hu.macetas[k];
        const mueble = muebleDePerfecta(x.planta);
        const inv = ((db.piso_inventario ??= {})[userId] ??= {});
        inv[mueble] = (inv[mueble] ?? 0) + 1;
        hu.efecto = d;
        const leido = (db.ganados?.[userId] ?? []).find((g) => g.clave === `leer:${d}`);
        let extra = 0;
        if (leido && (leido.tickets ?? LEYENDO.dia) < PERFECTA.leer) {
          leido.tickets = PERFECTA.leer;
          extra = PERFECTA.leer - LEYENDO.dia;
          cu.tickets = (cu.tickets ?? 0) + extra;
        }
        const laminaNueva = db.sinCosecha ? false : anotar(x.planta, estrellasDe(x.mimo, x.riegos), true);
        return json({ ...estado(), llevada: x.planta, mueble, extra, lamina_nueva: laminaNueva, inventario: inventarioDe(userId) });
      }
      if (table === 'rpc/piso_huerto_cosechar') {
        if (x.fase < fases) return falla('Aún no ha madurado: sigue regándola.');
        const estrellas = estrellasDe(x.mimo, x.riegos);
        const vuelven = semillasDeCosecha(estrellas);
        delete hu.macetas[k];
        hu.semillas[x.planta] = Math.min(99, (hu.semillas[x.planta] ?? 0) + vuelven);
        const laminaNueva = anotar(x.planta, estrellas, Boolean(x.perfecta));
        let ramito = null;
        if (!db.sinRamitos && (hu.ramitos[x.planta] ?? 0) < TOPE_RAMITOS) {
          hu.ramitos[x.planta] = (hu.ramitos[x.planta] ?? 0) + 1;
          ramito = x.planta;
        }
        return json({ ...estado(), cosechada: x.planta, semillas_vuelven: vuelven, estrellas, lamina_nueva: laminaNueva, ...(db.sinRamitos ? {} : { ramito }) });
      }
      if (x.fase < fases) return falla('Aún no ha dado fruto: sigue regándola.');
      if (x.regada !== d) return falla('Riégala primero: así sigue dando fruto.');
      if (x.recogida === d) return falla('Hoy ya la has recogido.');
      const estrellas = estrellasDe(x.mimo, x.riegos);
      const valen = monedasDe(estrellas, sol, Boolean(x.perfecta));
      const dar = Math.max(0, Math.min(valen, TOPE_DIA - llevas));
      hu.dia = d;
      hu.hoy = llevas + dar;
      cu.tickets = (cu.tickets ?? 0) + dar;
      x.recogida = d;
      return json({ ...estado(), ganados: dar, valen, estrellas, con_sol: sol, perfecta: Boolean(x.perfecta) });
    }
    // 1.70 (SPEC §70): armario y misiones del día, como la migración (solo si la prueba lo pide con db.diarias)
    // 1.195: también elegir miniatura y cambiar Libocoins por Plumas (20270110120000_miniaturas_elegir.sql)
    // 1.208 · La hucha de las obras (20270120120000_hucha.sql): se echa de tu saldo hasta el precio de la siguiente obra o reforma;
    // al romperla, vuelve a tu saldo y se hace con la de siempre (aquí, las dos de abajo). Si falla, la hucha queda como estaba
    const metaHucha = (c) => {
      const o = c.obras ?? 0;
      const r = c.reformas ?? 0;
      const ref = REFORMAS.find((x) => x.n === r + 1);
      if (ref && o >= ref.obras) return { tipo: 'reforma', n: ref.n, precio: ref.precio, acabadas: ref.acabadas };
      const ob = OBRAS.find((x) => x.n === o + 1);
      if (ob && r >= (REFORMAS_DE_OBRA[ob.n] ?? 0)) return { tipo: 'obra', n: ob.n, precio: ob.precio, acabadas: ob.acabadas };
      return null;
    };
    // 1.217: y lo que echó Libo este lunes (la prueba lo pone en `engorde`)
    const estadoHucha = (c) => ({ hucha: c.hucha ?? 0, tickets: c.tickets ?? 0, meta: metaHucha(c), engorde: c.engorde ?? 0 });
    // 1.217 · El tique del día (piso_hoy, 20270127120000_economia_diaria.sql): solo si la prueba lo pide con `db.tique`
    // ({ [usuario]: { leer: 10, … } }); las Plumas de los encargos, de db.diarias; la hucha y su meta, de piso_cuentas
    if (table === 'rpc/piso_hoy') {
      if (!db.tique) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
      const dia = req.postDataJSON()?.dia;
      const c = db.piso_cuentas?.[userId] ?? {};
      const mia = db.diarias?.[userId];
      const ids = mia?.otro?.[dia] ? missionsOf(dia).map((m) => (m.id === mia.otro[dia].quita ? mia.otro[dia].pone : m.id)) : missionsOf(dia).map((m) => m.id);
      const hechas = (mia?.dias?.[dia] ?? []).filter((m) => ids.includes(m));
      const k = db.socio_cobros;
      const lineas = { calendario: 0, leer: 0, libros: 0, encargos: 0, semana: 0, cafe: 0, huerto: 0, hucha: 0, socio: k?.dia === dia ? k.dia_pagado : 0, socio_mes: k?.mes_desde === dia ? k.mes_pagado : 0, ...(db.tique[userId] ?? {}) };
      return json({ dia, lineas, plumas: hechas.reduce((n, m) => n + plumasDeMision(m), 0), encargos: hechas.length, tickets: c.tickets ?? 0, hucha: c.hucha ?? 0, meta: metaHucha(c) });
    }
    // 1.212 · Lo que ve quien te visita (piso_visita_casa): lo llena que está tu hucha y tus plantas; los mismos permisos que
    // piso_visita. Sin la migración (db.sinVisitaCasa), como un servidor sin ella
    if (table === 'rpc/piso_visita_casa') {
      if (db.sinVisitaCasa) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
      const lector = req.postDataJSON()?.lector;
      const yo = db.edificio_vecinos.find((v) => v.user_id === userId);
      const suyo = db.edificio_vecinos.find((v) => v.user_id === lector);
      const perfil = db.profiles.find((p) => p.user_id === lector);
      const puede = lector !== userId && perfil?.community_enabled && !blockedWith(lector) && (suyo?.edificio === yo?.edificio || db.follows.some((f) => f.follower === userId && f.followed === lector));
      if (!puede) return json(null);
      const c = db.piso_cuentas?.[lector] ?? {};
      const meta = metaHucha(c);
      const hoy = new Date().toISOString().slice(0, 10);
      const terraza = (c.reformas ?? 0) >= 1;
      const macetas = terraza ? Object.entries(db.huerto?.[lector]?.macetas ?? {}).map(([k, x]) => ({ maceta: Number(k), planta: x.planta, fase: x.fase, riegos: x.riegos, mimo: x.mimo, perfecta: Boolean(x.perfecta), regada: x.regada === hoy, recogida: x.recogida === hoy })) : [];
      return json({ hucha: meta && meta.precio > 0 ? Math.round(Math.min(1, (c.hucha ?? 0) / meta.precio) * 100) / 100 : 0, huerto: { terraza, macetas } });
    }
    // 1.218 · Las paredes (20270128120000_paredes.sql): `db.paredes[userId]` = { id: 'compra' | 'envuelta' | 'abierta' }. Los
    // regalos de la hucha, uno por paso hecho y el del paso en curso si la hucha pasa de la mitad. Con `db.sinParedes`, un
    // servidor de antes
    if (['rpc/piso_mis_paredes', 'rpc/piso_comprar_pared', 'rpc/piso_abrir_pared'].includes(table)) {
      if (db.sinParedes) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
      const falla = (message) => route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message }) });
      const c = ((db.piso_cuentas ??= {})[userId] ??= { tickets: 0 });
      const mias = ((db.paredes ??= {})[userId] ??= {});
      const HITOS = REVESTIMIENTOS.filter((r) => r.hito).map((r) => r.id);
      const meta = metaHucha(c);
      const pasados = (c.obras ?? 0) + (c.reformas ?? 0) + (meta && (c.hucha ?? 0) * 2 >= meta.precio ? 1 : 0);
      for (const id of HITOS.slice(0, Math.min(5, pasados))) mias[id] ??= 'envuelta';
      // 1.224 · Los suelos nuevos, en la misma lista (20270201120000_suelos.sql)
      const ORDEN = [...REVESTIMIENTOS, ...PAREDES, ...SUELOS].map((x) => x.id);
      const lista = (f) => Object.keys(mias).filter((id) => f(mias[id])).sort((x, y) => ORDEN.indexOf(x) - ORDEN.indexOf(y));
      const estado = () => ({ paredes: lista((v) => v !== 'envuelta'), envueltas: lista((v) => v === 'envuelta'), tickets: c.tickets ?? 0 });
      (db.llamadasParedes ??= []).push(table.slice(4));
      if (table === 'rpc/piso_mis_paredes') return json(estado());
      const cual = req.postDataJSON()?.cual;
      if (table === 'rpc/piso_abrir_pared') {
        if (mias[cual] !== 'envuelta') return falla('No hay ningún regalo así en tu puerta.');
        mias[cual] = 'abierta';
        return json({ ...estado(), abierta: cual });
      }
      const precio = [...REVESTIMIENTOS, ...PAREDES, ...SUELOS].find((x) => x.id === cual)?.precio;
      if (!precio) return falla('Esa pared no está a la venta.');
      if (mias[cual]) return falla('Esa pared ya es tuya.');
      if ((c.tickets ?? 0) < precio) return falla('No tienes Libocoins suficientes.');
      c.tickets -= precio;
      mias[cual] = 'compra';
      return json({ ...estado(), comprada: cual, precio });
    }
    // 1.219 · Los regalos de las obras (20270129120000_variantes_lectura.sql): `db.regalosObra[userId]` = { id: 'envuelto' | 'abierto' }.
    // Con `db.sinRegalosObra`, un servidor de antes
    if (['rpc/piso_mis_regalos_obra', 'rpc/piso_abrir_regalo_obra'].includes(table)) {
      if (db.sinRegalosObra) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
      const c = db.piso_cuentas?.[userId] ?? {};
      const mios = ((db.regalosObra ??= {})[userId] ??= {});
      for (const h of HITOS_LECTURA) if ((h.obras ? (c.obras ?? 0) >= h.obras : (c.reformas ?? 0) >= h.reformas)) mios[h.id] ??= 'envuelto';
      const lista = (v) => HITOS_LECTURA.map((h) => h.id).filter((id) => mios[id] === v);
      const estado = () => ({ envueltos: lista('envuelto'), abiertos: lista('abierto') });
      if (table === 'rpc/piso_mis_regalos_obra') return json(estado());
      const cual = req.postDataJSON()?.cual;
      if (mios[cual] !== 'envuelto') return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message: 'No hay ningún regalo así en tu puerta.' }) });
      mios[cual] = 'abierto';
      const inv = ((db.piso_inventario ??= {})[userId] ??= {});
      inv[cual] = (inv[cual] ?? 0) + 1;
      return json({ ...estado(), abierto: cual, inventario: inventarioDe(userId) });
    }
    let romper = null;
    if (['rpc/piso_hucha', 'rpc/piso_hucha_echar', 'rpc/piso_hucha_romper'].includes(table)) {
      if (db.sinHucha) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
      const falla = (message) => route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message }) });
      const c = ((db.piso_cuentas ??= {})[userId] ??= { tickets: 0 });
      c.hucha ??= 0;
      (db.llamadasHucha ??= []).push(table.slice(4));
      if (table === 'rpc/piso_hucha') return json(estadoHucha(c));
      const meta = metaHucha(c);
      if (!meta) return falla('Tu casa ya tiene todas las obras y reformas.');
      if (table === 'rpc/piso_hucha_echar') {
        const cuantos = req.postDataJSON()?.cuantos;
        if (!Number.isInteger(cuantos) || cuantos < 1 || cuantos > 1000) return falla('Eso no se puede echar en la hucha.');
        const van = Math.min(cuantos, c.tickets ?? 0, meta.precio - c.hucha);
        if (van <= 0) return falla(c.hucha >= meta.precio ? 'La hucha ya está llena.' : 'No tienes Libocoins suficientes.');
        c.tickets -= van;
        c.hucha += van;
        return json({ ...estadoHucha(c), echados: van });
      }
      if (c.hucha + (c.tickets ?? 0) < meta.precio) return falla(`Aún no llega: faltan ${meta.precio - c.hucha - (c.tickets ?? 0)} Libocoins.`);
      const antes = { tickets: c.tickets ?? 0, hucha: c.hucha };
      c.tickets = antes.tickets + antes.hucha;
      c.hucha = 0;
      romper = { tipo: meta.tipo, deshacer: () => Object.assign(c, antes), cuenta: c };
    }
    const fallaObra = (message) => {
      romper?.deshacer();
      return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message }) });
    };
    const conHucha = (data) => (romper ? { ...data, tipo: romper.tipo, hucha: estadoHucha(romper.cuenta) } : data);
    // 1.197 · Las obras de tu piso (20270112120000_obras.sql): la siguiente, con su logro y sus Libocoins; el piso pasa a su lado
    if (table === 'rpc/piso_obra' || romper?.tipo === 'obra') {
      const falla = fallaObra;
      const cuenta = (db.piso_cuentas ??= {})[userId] ?? (db.piso_cuentas[userId] = { tickets: 0 });
      const obra = OBRAS.find((o) => o.n === (cuenta.obras ?? 0) + 1);
      if (!obra) return falla('Tu piso ya tiene todas las obras.');
      // 1.204: la segunda y la tercera, después de la terracita y la galería
      if ((cuenta.reformas ?? 0) < (REFORMAS_DE_OBRA[obra.n] ?? 0)) return falla(`Antes de esta obra, la reforma de ${(cuenta.reformas ?? 0) === 0 ? 'la terracita' : 'la galería'}.`);
      const mia = db.diarias?.[userId];
      const series = mia?.series ?? seriesDeCola(mia?.piezas ?? 0);
      const acabadas = Object.values(series).filter((v) => v >= PIEZAS_MINIATURA).length;
      if (acabadas < obra.acabadas) return falla(`Para esta obra necesitas ${obra.acabadas} miniaturas acabadas: llevas ${acabadas}.`);
      if ((cuenta.tickets ?? 0) < obra.precio) return falla('No tienes Libocoins suficientes.');
      cuenta.tickets -= obra.precio;
      cuenta.obras = obra.n;
      const suyo = db.pisos.find((x) => x.user_id === userId);
      if (suyo) suyo.layout = { ...suyo.layout, tam: obra.lado };
      // 1.201 (20270116120000_maestro_y_alumno.sql): la obra con premio deja su miniatura única en tu inventario, una vez
      let premio = null;
      if (obra.premio) {
        const inv = ((db.piso_inventario ??= {})[userId] ??= {});
        if (!(inv[obra.premio] > 0)) {
          inv[obra.premio] = 1;
          premio = obra.premio;
        }
      }
      return json(conHucha({ obras: obra.n, layout: suyo?.layout ?? null, inventario: inventarioDe(userId), premio }));
    }
    // 1.204 · La casa crece (20270117120000_casa_crece.sql): la reforma siguiente, como la del servidor
    if (table === 'rpc/piso_reforma' || romper?.tipo === 'reforma') {
      const falla = fallaObra;
      const cuenta = (db.piso_cuentas ??= {})[userId] ?? (db.piso_cuentas[userId] = { tickets: 0 });
      const reforma = REFORMAS.find((r) => r.n === (cuenta.reformas ?? 0) + 1);
      if (!reforma) return falla('Tu casa ya tiene todas las reformas.');
      if ((cuenta.obras ?? 0) < reforma.obras) return falla('Antes de esta reforma, la obra de tu cuarto.');
      const mia = db.diarias?.[userId];
      const series = mia?.series ?? seriesDeCola(mia?.piezas ?? 0);
      const acabadas = Object.values(series).filter((v) => v >= PIEZAS_MINIATURA).length;
      if (acabadas < reforma.acabadas) return falla(`Para esta reforma necesitas ${reforma.acabadas} miniaturas acabadas: llevas ${acabadas}.`);
      if ((cuenta.tickets ?? 0) < reforma.precio) return falla('No tienes Libocoins suficientes.');
      const suyo = db.pisos.find((x) => x.user_id === userId);
      if (!suyo) return falla('Antes, entra en tu piso.');
      const { pared, hueco } = SALAS[reforma.sala];
      const enHueco = (i) => i.pared === pared && Number.isInteger(i.a) && i.a < hueco.a + 2 && hueco.a < i.a + (catalogoAncho(i.id) ?? 1);
      const antes = suyo.layout.items ?? [];
      const items = antes.filter((i) => !enHueco(i));
      cuenta.tickets -= reforma.precio;
      cuenta.reformas = reforma.n;
      suyo.layout = { ...suyo.layout, items, salas: { ...(suyo.layout.salas ?? {}), [reforma.sala]: [] } };
      return json(conHucha({ reformas: reforma.n, sala: reforma.sala, layout: suyo.layout, quitados: antes.length - items.length, inventario: inventarioDe(userId) }));
    }
    if (['rpc/piso_mi_armario', 'rpc/piso_mision_diaria', 'rpc/piso_miniatura_elegir', 'rpc/piso_plumas_cambiar', 'rpc/piso_diaria_otra'].includes(table)) {
      if (!db.diarias) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function in the schema cache' }) });
      const body = req.postDataJSON();
      const mine = (db.diarias[userId] ??= { prendas: [], dias: {} });
      mine.plumas ??= 0;
      mine.piezas ??= 0;
      // 1.195: las piezas por miniatura (`series`); una prueba de antes que siembra `piezas` (el total en cola) las tiene igual
      // Las pruebas de antes ponen `piezas` a mano: si no cuadra con las series, se rehacen en el orden de la cola
      if (!mine.series || Object.values(mine.series).reduce((n, v) => n + v, 0) !== mine.piezas) mine.series = seriesDeCola(mine.piezas);
      mine.elegida ??= null;
      mine.cambiadas ??= 0;
      // 1.217 · Tus tres de cada día, con el encargo que hayas cambiado (piso_mis_diarias)
      mine.otro ??= {};
      const misDiarias = (dia) => missionsOf(dia).map((m) => (mine.otro[dia] && m.id === mine.otro[dia].quita ? mine.otro[dia].pone : m.id));
      const fail = (message) => route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message }) });
      // 1.171: también tus Plumas y tus piezas de la librería en miniatura (20270105120000_miniatura_libreria.sql)
      const armario = (dia, nueva = null, tickets = 0, pieza = null) => {
        const montando = montandoDe(mine.series, mine.elegida);
        return { prendas: [...mine.prendas], hechas: [...(mine.dias[dia] ?? [])], nueva, tickets, plumas: mine.plumas, piezas: mine.piezas, series: { ...mine.series }, montando, precio: montando ? plumasDe(montando) : null, cambiadas: mine.cambiadas, ...(db.sinEconomiaDiaria ? {} : { diarias: misDiarias(dia), otra: !mine.otro[dia] }), pieza, ...(pieza ? { inventario: inventarioDe(userId) } : {}) };
      };
      // Las piezas que den tus Plumas, de la que montas (como piso_miniatura_avanzar): la última, o null
      const avanzar = () => {
        let ultima = null;
        for (let k = 0; k < 6; k += 1) {
          const serie = montandoDe(mine.series, mine.elegida);
          if (!serie || mine.plumas < plumasDe(serie)) break;
          const fase = mine.series[serie] ?? 0;
          const viejo = idMiniatura(fase, serie);
          const pieza = idMiniatura(fase + 1, serie);
          mine.plumas -= plumasDe(serie);
          mine.series[serie] = fase + 1;
          mine.piezas = Object.values(mine.series).reduce((n, v) => n + v, 0);
          db.piso_inventario ??= {};
          const inv = (db.piso_inventario[userId] ??= {});
          if (viejo) inv[viejo] = 0;
          inv[pieza] = (inv[pieza] ?? 0) + 1;
          // Con la primera pieza de las de vitrina, la vitrina de cristal (la casa de baños trae su pabellón)
          const deVitrina = Object.entries(mine.series).filter(([k2]) => !esEspecialSerie(k2)).reduce((n, [, v]) => n + v, 0);
          if (!esEspecialSerie(serie) && deVitrina === 1 && !(inv['vitrina-miniaturas'] > 0)) inv['vitrina-miniaturas'] = 1;
          const p = db.pisos.find((x) => x.user_id === userId);
          const cambia = (l) => (Array.isArray(l) ? l.map((i) => (viejo && i.id === viejo ? { ...i, id: pieza } : i)) : l);
          if (p && viejo) p.layout = { ...p.layout, items: cambia(p.layout.items), ...(p.layout.ocultos ? { ocultos: cambia(p.layout.ocultos) } : {}) };
          ultima = pieza;
        }
        return ultima;
      };
      if (table === 'rpc/piso_mi_armario') return json(armario(body.dia));
      if (table === 'rpc/piso_miniatura_elegir') {
        if (!MINIATURAS.some((c) => c.serie === body.serie)) return fail('Esa miniatura no existe.');
        if ((mine.series[body.serie] ?? 0) >= PIEZAS_MINIATURA) return fail('Esa miniatura ya está acabada.');
        mine.elegida = body.serie;
        return json(armario(body.dia, null, 0, avanzar()));
      }
      if (table === 'rpc/piso_plumas_cambiar') {
        const n = body.cuantas;
        if (![10, 20, 30].includes(n)) return fail('Las Plumas se cambian de 10 en 10, hasta 30.');
        if (mine.cambiadas + n > CAMBIO.semana) return fail(`Esta semana ya no puedes cambiar tantas: te quedan ${CAMBIO.semana - mine.cambiadas}.`);
        const cuenta = (db.piso_cuentas ??= {})[userId] ?? (db.piso_cuentas[userId] = { tickets: 0 });
        if ((cuenta.tickets ?? 0) < n * CAMBIO.libocoins) return fail('No tienes Libocoins suficientes.');
        cuenta.tickets -= n * CAMBIO.libocoins;
        mine.plumas += n;
        mine.cambiadas += n;
        const pieza = avanzar();
        return json({ ...armario(body.dia, null, 0, pieza), inventario: inventarioDe(userId) });
      }
      // 1.217 · Pedir otro encargo (piso_diaria_otra): uno de los que rotan, sin hacer, una vez al día. Con `db.sinEconomiaDiaria`,
      // un servidor de antes (sin «diarias» ni «otra» en el armario)
      if (table === 'rpc/piso_diaria_otra') {
        if (db.sinEconomiaDiaria) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
        const ids = misDiarias(body.dia);
        if (body.mision === 'leer') return fail('El de leer no se cambia.');
        if (!ids.includes(body.mision)) return fail('Esa no es una misión de ese día.');
        if (mine.otro[body.dia]) return fail('Hoy ya has cambiado un encargo.');
        if ((mine.dias[body.dia] ?? []).includes(body.mision)) return fail('Ese encargo ya está hecho.');
        const pone = otroEncargo(ids, body.mision);
        mine.otro[body.dia] = { quita: body.mision, pone };
        return json({ ...armario(body.dia), cambiada: body.mision, nueva: pone });
      }
      const hoy = misDiarias(body.dia);
      if (!hoy.includes(body.mision)) return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message: 'Esa no es una misión de ese día.' }) });
      const hechas = (mine.dias[body.dia] ??= []);
      let nueva = null;
      let tickets = 0;
      let pieza = null;
      let sobre = null;
      if (!hechas.includes(body.mision)) {
        hechas.push(body.mision);
        // 10 Plumas por misión; a las 90, la pieza siguiente (tu copia y la del piso, colocada o aparcada, pasan a la fase nueva)
        // 1.217: la de leer, 20
        mine.plumas += plumasDeMision(body.mision);
        // 1.195: de la que montas (la elegida o, sin elegir, la primera sin acabar en el orden de siempre)
        pieza = avanzar();
        if (hoy.every((m) => hechas.includes(m))) {
          nueva = PRENDAS.find((p) => !mine.prendas.includes(p)) ?? null;
          if (nueva) mine.prendas.push(nueva);
          // 1.79: con todo el armario, 5 tickets (como 20261109120000_edificio_diarias_tickets.sql)
          else {
            tickets = 5;
            db.diarias_tickets = (db.diarias_tickets ?? 0) + tickets;
            if (db.piso_cuentas?.[userId]) db.piso_cuentas[userId].tickets += tickets;
          }
          // 1.214 · El sobre de don Celestino para tu huerto (piso_huerto_sobre), si tienes la terracita
          if (db.huerto && !db.sinRamitos && (db.piso_cuentas?.[userId]?.reformas ?? 0) >= 1) {
            const hu = (db.huerto[userId] ??= {});
            hu.semillas ??= { ...BIENVENIDA };
            hu.macetas ??= {};
            sobre = plantaDelSobre({ semillas: hu.semillas, herbario: hu.herbario ?? {}, macetas: Object.values(hu.macetas) });
            if (sobre) hu.semillas[sobre] = (hu.semillas[sobre] ?? 0) + 1;
          }
        }
      }
      return json({ ...armario(body.dia, nueva, tickets, pieza), sobre });
    }
    // 1.66 (SPEC §66): inventario de muebles, como la migración (solo si la prueba lo pide con `db.piso_cuentas`)
    // 1.67 (SPEC §67): tickets, tienda y sobres. El sorteo del mock es fijo: la prueba pone los premios en `db.piso_sorteo`.
    if (['rpc/piso_mi_inventario', 'rpc/piso_elegir_inicio', 'rpc/piso_reclamar_mision', 'rpc/piso_comprar', 'rpc/piso_abrir_sobre', 'rpc/piso_reciclar', 'rpc/piso_regalar', ...ALMACEN_RPC].includes(table)) {
      if (ALMACEN_RPC.includes(table) && !db.almacen) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function in the schema cache' }) });
      if (table === 'rpc/piso_regalar' && !db.vecinosSocial) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function in the schema cache' }) });
      if (!db.piso_cuentas) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function in the schema cache' }) });
      const counted = (id) => CATALOG.some((c) => c.id === id && !c.set);
      db.piso_inventario ??= {};
      if (!db.piso_cuentas[userId]) {
        db.piso_cuentas[userId] = { inicio_elegido: false, tickets: 30, sin_raro: 0 };
        const count = (items) => items.filter((i) => counted(i.id)).reduce((m, i) => ({ ...m, [i.id]: (m[i.id] ?? 0) + 1 }), {});
        const placed = count(db.pisos.find((p) => p.user_id === userId)?.layout.items ?? []);
        const start = count(starterRoom().items);
        const inv = {};
        for (const id of new Set([...Object.keys(placed), ...Object.keys(start)])) inv[id] = Math.max(placed[id] ?? 0, start[id] ?? 0);
        db.piso_inventario[userId] = inv;
      }
      const cuenta = db.piso_cuentas[userId];
      cuenta.tickets ??= 30;
      cuenta.sin_raro ??= 0;
      const reclamadas = () => (db.piso_reclamos ?? []).filter((k) => k.startsWith(`${userId}:`)).map((k) => `mision:${k.split(':').slice(1).join(':')}`).sort();
      const mine = () => ({ inicio_elegido: cuenta.inicio_elegido, tickets: cuenta.tickets, sin_raro: cuenta.sin_raro, acabados: db.piso_acabados?.[userId] ?? {}, reclamadas: reclamadas(), copias: db.piso_inventario[userId] });
      const fail = (message) => route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message }) });
      const cat = (id) => CATALOG.find((c) => c.id === id && !c.set);
      const rareza = (id) => cat(id)?.rareza ?? 'comun';
      // 1.106: lo de las habitaciones especiales, al doble (20261129120000_almacen_especiales.sql)
      // 1.149: lo premium, a su precio propio (el de suscriptor nunca: piso_es_suscriptor() dice que no)
      const precio = (id) => {
        if (isPremium(id)) return PREMIUM[id].precio;
        // 1.219: las estanterías y mesitas de autor, al suyo; las de las obras (`especial`) no se venden
        if (Object.hasOwn(PIEZAS_LECTURA, id)) return PIEZAS_LECTURA[id];
        const p = ({ comun: 20, 'poco-comun': 40 })[rareza(id)] ?? null;
        return p != null && isDeHabitacionEspecial(id) ? p * 2 : p;
      };
      const sumar = (id, n) => (db.piso_inventario[userId][id] = Math.max(0, (db.piso_inventario[userId][id] ?? 0) + n));
      if (table === 'rpc/piso_reclamar_mision') {
        const { mision, semana } = req.postDataJSON();
        db.piso_reclamos ??= [];
        const clave = `${userId}:${mision}:${semana}`;
        if (!db.piso_reclamos.includes(clave)) {
          db.piso_reclamos.push(clave);
          cuenta.tickets += 12;
        }
        return json(mine());
      }
      if (table === 'rpc/piso_comprar') {
        const { mueble } = req.postDataJSON();
        if (!cat(mueble) || precio(mueble) == null) return fail('Eso no se vende en la tienda.');
        if (cuenta.tickets < precio(mueble)) return fail('No tienes tickets suficientes.');
        cuenta.tickets -= precio(mueble);
        sumar(mueble, 1);
        return json(mine());
      }
      // 1.99 (SPEC §99): el Almacén del Puerto, como 20261124120000_hotel_almacen.sql (solo si la prueba pone `db.almacen = {}`).
      // `db.almacen.cortar`: cuántas compras siguientes se hacen pero la respuesta no llega (fallo de red tras cobrar).
      // `db.almacen.caida`: cuántas compras siguientes no llegan al servidor.
      // `db.almacen.ofertas`: las ofertas de hoy, como 20261125120000_almacen_ofertas.sql ([{ id, pct, tipo }]; sin ponerlas, ninguna).
      if (ALMACEN_RPC.includes(table)) {
        const al = db.almacen;
        al.dias ??= {};
        al.compras ??= {};
        al.salas ??= [];
        al.presencia ??= {};
        const body = req.postDataJSON() ?? {};
        const hoy = madrid();
        const dia = al.dias[`${userId}:${hoy}`] ?? null;
        const estado = () => {
          const d = al.dias[`${userId}:${hoy}`];
          return {
            // 1.134: `db.almacen.hoy` fija el día que dice el servidor (lo nuevo del almacén depende de él)
            dia: al.hoy ?? hoy,
            ahora: Date.now(),
            vuelve: vuelveMadrid(),
            semana_hasta: vuelveMadrid() + 3 * 86400000,
            ofertas: al.ofertas ?? [],
            tickets: cuenta.tickets,
            descuento: d ? descuentoDe(d) : { estado: 'libre' },
            // 1.135: lo que sigues, solo con la migración de los deseados (`db.almacen.deseados`: { [usuario]: [ids] })
            ...(al.deseados ? { deseados: al.deseados[userId] ?? [] } : {}),
          };
        };
        const amigo = (otro) => otro && otro !== userId && db.follows.some((x) => x.follower === userId && x.followed === otro) && db.follows.some((x) => x.follower === otro && x.followed === userId) && !blockedWith(otro);
        const perfil = (uid) => db.profiles.find((p) => p.user_id === uid) ?? {};
        if (table === 'rpc/piso_almacen_estado') return json(estado());
        // 1.135 (SPEC §135): seguir el precio de un mueble, como 20261221120000_almacen_deseados.sql
        if (table === 'rpc/piso_almacen_desear') {
          if (!al.deseados) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function in the schema cache' }) });
          const lista = al.deseados[userId] ?? [];
          const { mueble, quiere } = body;
          if (typeof mueble !== 'string' || typeof quiere !== 'boolean') return fail('almacen:deseo');
          if (!quiere) al.deseados[userId] = lista.filter((x) => x !== mueble);
          else if (!lista.includes(mueble)) {
            if (!cat(mueble) || precio(mueble) == null || isRetirado(mueble) || sinRebajas(mueble)) return fail('almacen:deseo');
            if (lista.length >= 40) return fail('almacen:deseos');
            al.deseados[userId] = [...lista, mueble];
          }
          return json(al.deseados[userId] ?? []);
        }
        if (table === 'rpc/piso_almacen_empezar') {
          if (!['rapido', 'sinprisa'].includes(body.modo)) return fail('almacen:modo');
          al.dias[`${userId}:${hoy}`] ??= { modo: body.modo, empezado: Date.now(), marcas: [null, null, null], usado: false };
          return json(estado());
        }
        if (table === 'rpc/piso_almacen_sellar') {
          if (!dia || dia.usado) return fail('almacen:sin_albaran');
          const { plano, acierto } = body;
          if (!(plano >= 0 && plano <= 2)) return fail('almacen:plano');
          if (dia.marcas[plano] == null) {
            const P = ALBARAN.plano[dia.modo];
            const t = Date.now() - dia.empezado;
            dia.marcas[plano] = Boolean(acierto) && t >= ALBARAN.previo + plano * P - 600 && t <= ALBARAN.previo + (plano + 1) * P + ALBARAN.margen;
          }
          return json(estado());
        }
        if (table === 'rpc/piso_almacen_comprar') {
          const { compra, articulos, esperado, usar_descuento } = body;
          if ((al.caida ?? 0) > 0) {
            al.caida -= 1;
            return route.abort('failed');
          }
          const hecha = al.compras[compra];
          if (hecha) {
            if (hecha.user !== userId) return fail('almacen:clave');
            return json({ ...hecha.r, repetida: true, inventario: mine() });
          }
          if (!Array.isArray(articulos) || !articulos.length || articulos.length > 12) return fail('almacen:vacio');
          const ids = new Set();
          let subtotal = 0;
          let rebajable = 0;
          let ahorro = 0;
          for (const l of articulos) {
            if (typeof l?.id !== 'string' || !Number.isInteger(l.n) || l.n < 1 || l.n > 10 || ids.has(l.id)) return fail('almacen:linea');
            ids.add(l.id);
            if (isRetirado(l.id)) return fail('almacen:retirado');
            if (!cat(l.id) || precio(l.id) == null) return fail('almacen:no_se_vende');
            const especial = sinRebajas(l.id);
            const pctO = especial ? 0 : ((al.ofertas ?? []).find((o) => o.id === l.id)?.pct ?? 0);
            const unidad = precio(l.id) - Math.floor((precio(l.id) * pctO) / 100);
            subtotal += unidad * l.n;
            if (!especial) rebajable += unidad * l.n;
            ahorro += (precio(l.id) - unidad) * l.n;
          }
          let pct = 0;
          if (usar_descuento) {
            if (!dia || descuentoDe(dia).estado !== 'hecho') return fail('almacen:descuento');
            pct = descuentoDe(dia).pct;
          }
          const descuento = Math.floor((rebajable * pct) / 100);
          const total = subtotal - descuento;
          if (esperado !== total) return fail('almacen:precio');
          if (cuenta.tickets < total) return fail('almacen:saldo');
          cuenta.tickets -= total;
          for (const l of articulos) sumar(l.id, l.n);
          if (usar_descuento) dia.usado = true;
          const r = { compra, repetida: false, subtotal, ahorro, pct, descuento, total, articulos };
          al.compras[compra] = { user: userId, r };
          al.cobros = (al.cobros ?? 0) + 1;
          if ((al.cortar ?? 0) > 0) {
            al.cortar -= 1;
            return route.abort('failed');
          }
          return json({ ...r, inventario: mine() });
        }
        // 1.105: la ropa de la planta, como 20261128120000_almacen_ropa.sql (al armario de db.diarias)
        if (table === 'rpc/piso_almacen_ropa_comprar') {
          const { compra, prendas, esperado } = body;
          const armario = ((db.diarias ??= {})[userId] ??= { prendas: [], dias: {} });
          const hecha = al.compras[compra];
          if (hecha) {
            if (hecha.user !== userId || !hecha.r.ropa) return fail('almacen:clave');
            return json({ ...hecha.r, repetida: true, prendas: [...armario.prendas] });
          }
          if (!Array.isArray(prendas) || !prendas.length || prendas.length > 8) return fail('almacen:vacio');
          if (new Set(prendas).size !== prendas.length || prendas.some((p) => typeof p !== 'string')) return fail('almacen:linea');
          if (prendas.some((p) => ROPA_TIENDA[p] == null)) return fail('almacen:no_se_vende');
          if (prendas.some((p) => armario.prendas.includes(p))) return fail('almacen:ya_tuya');
          const total = prendas.reduce((t, p) => t + ROPA_TIENDA[p], 0);
          if (esperado !== total) return fail('almacen:precio');
          if (cuenta.tickets < total) return fail('almacen:saldo');
          cuenta.tickets -= total;
          armario.prendas.push(...prendas);
          const r = { compra, repetida: false, total, ropa: [...prendas] };
          al.compras[compra] = { user: userId, r };
          if ((al.cortar ?? 0) > 0) {
            al.cortar -= 1;
            return route.abort('failed');
          }
          return json({ ...r, prendas: [...armario.prendas] });
        }
        if (table === 'rpc/piso_almacen_amigos') {
          const vivas = al.salas.filter((x) => x.estado !== 'cerrada');
          const amigos = db.follows.filter((x) => x.follower === userId && amigo(x.followed)).map((x) => ({ uid: x.followed, alias: perfil(x.followed).alias, avatar_id: perfil(x.followed).avatar_id }));
          const invitaciones = vivas.filter((x) => x.invitado === userId && amigo(x.anfitrion)).map((x) => ({ sala: x.id, uid: x.anfitrion, alias: perfil(x.anfitrion).alias, avatar_id: perfil(x.anfitrion).avatar_id, estado: x.estado }));
          const m = vivas.find((x) => x.anfitrion === userId);
          return json({ amigos, invitaciones, mia: m ? { sala: m.id, uid: m.invitado, alias: perfil(m.invitado).alias, avatar_id: perfil(m.invitado).avatar_id, estado: m.estado } : null });
        }
        if (table === 'rpc/piso_almacen_invitar') {
          if (!amigo(body.amigo)) return fail('almacen:no_amigo');
          let sala = al.salas.find((x) => x.anfitrion === userId && x.invitado === body.amigo && x.estado !== 'cerrada');
          if (!sala) {
            for (const x of al.salas) if (x.anfitrion === userId) x.estado = 'cerrada';
            sala = { id: randomUUID(), anfitrion: userId, invitado: body.amigo, estado: 'invitada' };
            al.salas.push(sala);
          }
          return json({ sala: sala.id, estado: sala.estado });
        }
        const sala = al.salas.find((x) => x.id === body.sala);
        if (table === 'rpc/piso_almacen_unirse') {
          if (!sala || sala.invitado !== userId || sala.estado === 'cerrada' || !amigo(sala.anfitrion)) return fail('almacen:sala');
          sala.estado = 'abierta';
          return json({ sala: sala.id, estado: 'abierta' });
        }
        if (table === 'rpc/piso_almacen_salir') {
          if (sala) {
            delete al.presencia[`${sala.id}:${userId}`];
            if (sala.anfitrion === userId) sala.estado = 'cerrada';
          }
          return json(null);
        }
        if (table === 'rpc/piso_almacen_pulso') {
          if (!sala || ![sala.anfitrion, sala.invitado].includes(userId)) return fail('almacen:sala');
          if (sala.invitado === userId && sala.estado === 'invitada') return json({ estado: 'invitada', otros: [] });
          if (sala.estado === 'cerrada') return json({ estado: 'cerrada', otros: [] });
          const clamp = (v, a, b, d) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
          const sello = body.sello && ['rapido', 'sinprisa'].includes(body.sello.modo) ? { modo: body.sello.modo, empezado: body.sello.empezado, marcas: (body.sello.marcas ?? []).slice(0, 3).map((m) => (m === true || m === false ? m : null)) } : null;
          al.presencia[`${sala.id}:${userId}`] = { uid: userId, x: clamp(body.x, 0, 29.5, 15.5), y: clamp(body.y, 0, 26, 23.6), yaw: clamp(body.yaw, -7, 7, 3.5), zona: ['pasillos', 'caja', 'mercadillo', 'ropa'].includes(body.zona) ? body.zona : 'pasillos', mira: cat(body.mira) && !isRetirado(body.mira) ? body.mira : null, mira_n: body.mira_n ?? 0, sello, visto: Date.now() };
          const otros = Object.entries(al.presencia)
            .filter(([k, p]) => k.startsWith(`${sala.id}:`) && p.uid !== userId && Date.now() - p.visto < 20000)
            .map(([, p]) => ({ ...p, alias: perfil(p.uid).alias, avatar_id: perfil(p.uid).avatar_id, personaje: db.pisos.find((x) => x.user_id === p.uid)?.personaje ?? null, hace: (Date.now() - p.visto) / 1000 }));
          return json({ estado: sala.estado, otros });
        }
      }
      if (table === 'rpc/piso_abrir_sobre') {
        const { sobre, cuantos } = req.postDataJSON();
        const def = SOBRES.find((s) => s.id === sobre);
        if (!def) return fail('Ese sobre no está a la venta.');
        const coste = { 1: def.coste1, 5: def.coste5 }[cuantos];
        if (!coste) return fail('Los sobres son de 1 o de 5.');
        if (cuenta.tickets < coste) return fail('No tienes tickets suficientes.');
        db.piso_sorteo ??= [];
        const premios = [];
        for (let i = 0; i < cuantos; i += 1) {
          const [mueble, acabado = null] = String(db.piso_sorteo.shift() ?? 'silla').split('@');
          if (acabado) {
            const mios = ((db.piso_acabados ??= {})[userId] ??= {});
            (mios[mueble] ??= {})[acabado] = (mios[mueble][acabado] ?? 0) + 1;
          }
          const nuevo = !(db.piso_inventario[userId][mueble] > 0);
          sumar(mueble, 1);
          cuenta.sin_raro = ['raro', 'mistico', 'legendario'].includes(rareza(mueble)) ? 0 : cuenta.sin_raro + 1;
          premios.push({ mueble, rareza: rareza(mueble), nuevo, acabado });
        }
        cuenta.tickets -= coste;
        return json({ premios, inventario: mine() });
      }
      // 1.71 (SPEC §71): regalar una copia libre a un vecino visible (1.78: con las reglas de 20261108120000)
      if (table === 'rpc/piso_regalar') {
        const { para, mueble } = req.postDataJSON();
        const mio = db.edificio_vecinos.find((v) => v.user_id === userId);
        const suyo = db.edificio_vecinos.find((v) => v.user_id === para);
        const visible = para !== userId && mio && suyo && mio.edificio === suyo.edificio && db.profiles.find((p) => p.user_id === para)?.community_enabled && !blockedWith(para);
        // 1.166: con la migración de los regalos a amigos, también a un amigo
        const amigo = db.regalosAmigos && amigosEntre(userId, para);
        if (!visible && !amigo) return fail(db.regalosAmigos ? 'Solo se puede regalar a un amigo o a un vecino de tu edificio.' : 'Solo se puede regalar a un vecino de tu edificio.');
        // 1.78: solo hasta «raro», uno al día y solo si tienes más de uno
        if (!cat(mueble) || !['comun', 'poco-comun', 'raro'].includes(rareza(mueble))) return fail('Ese mueble no se puede regalar: solo hasta «raro».');
        if ((db.piso_regalos ?? []).some((r) => r.de === userId && !String(r.mueble).startsWith('ramito-') && Date.now() - Date.parse(r.creado) < 864e5)) return fail('Ya has hecho tu regalo de hoy; mañana, otro.');
        const tengo = db.piso_inventario[userId][mueble] ?? 0;
        if (tengo < 2) return fail('Solo se regala un mueble del que tengas más de uno.');
        const puestos = (db.pisos.find((p) => p.user_id === userId)?.layout.items ?? []).filter((i) => i.id === mueble).length;
        if (tengo - puestos < 1) return fail('No tienes copias libres de ese mueble: guárdalo antes de regalarlo.');
        sumar(mueble, -1);
        db.piso_inventario[para] ??= {};
        db.piso_inventario[para][mueble] = (db.piso_inventario[para][mueble] ?? 0) + 1;
        (db.piso_regalos ??= []).push({ id: (db.piso_regalos?.length ?? 0) + 1, de: userId, para, mueble, creado: new Date().toISOString(), abierto: db.regalosAmigos ? null : new Date().toISOString() });
        return json(mine());
      }
      if (table === 'rpc/piso_reciclar') {
        const { mueble } = req.postDataJSON();
        if (!cat(mueble)) return fail('Eso no se puede reciclar.');
        const puestos = (db.pisos.find((p) => p.user_id === userId)?.layout.items ?? []).filter((i) => i.id === mueble).length;
        if ((db.piso_inventario[userId][mueble] ?? 0) - puestos < 1) return fail('No tienes copias libres de ese mueble: guárdalo antes de reciclarlo.');
        sumar(mueble, -1);
        cuenta.tickets += { comun: 3, 'poco-comun': 8, raro: 20 }[rareza(mueble)];
        return json(mine());
      }
      if (table === 'rpc/piso_elegir_inicio') {
        const { muebles } = req.postDataJSON();
        if (db.piso_cuentas[userId].inicio_elegido) return fail('Ya elegiste tus muebles de inicio.');
        if (muebles?.length !== 6) return fail('Elige seis muebles.');
        if (!muebles.every((id) => counted(id) && rareza(id) === 'comun')) return fail('Solo se eligen muebles comunes del catálogo.');
        for (const id of muebles) db.piso_inventario[userId][id] = (db.piso_inventario[userId][id] ?? 0) + 1;
        db.piso_cuentas[userId].inicio_elegido = true;
      }
      return json(mine());
    }
    if (table === 'rpc/accept_club_invite') {
      const { invite_token } = req.postDataJSON();
      const inv = db.club_invites.find((i) => i.token === invite_token && !i.revoked);
      if (!inv) return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message: 'Esta invitación no es válida o ha caducado.' }) });
      if (!memberOf(inv.club_id, userId)) db.club_members.push({ club_id: inv.club_id, user_id: userId, role: 'member', joined_at: new Date().toISOString() });
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(inv.club_id) });
    }
    if (table === 'work_trope_stats') {
      const answered = db.public_reviews.filter((r) => r.status === 'published' && r.tropes != null);
      const out = [];
      for (const workId of new Set(answered.map((r) => r.work_id))) {
        const rs = answered.filter((r) => r.work_id === workId);
        const counts = {};
        rs.forEach((r) => r.tropes.forEach((t) => (counts[t] = (counts[t] ?? 0) + 1)));
        out.push(...Object.entries(counts).map(([trope, votes]) => ({ work_id: workId, trope, votes, respondents: rs.length })), { work_id: workId, trope: null, votes: 0, respondents: rs.length });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out.filter((r) => matches(r, [...url.searchParams.entries()]))) });
    }
    if (table === 'rpc/moderators_among') {
      const { ids } = req.postDataJSON();
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify((db.moderators ?? []).filter((id) => ids.includes(id))) });
    }
    if (table === 'rpc/my_blocked_profiles') {
      const rows = db.blocks.filter((b) => b.blocker === userId).map((b) => {
        const p = db.profiles.find((x) => x.user_id === b.blocked);
        return { user_id: b.blocked, alias: p?.alias ?? null, avatar_id: p?.avatar_id ?? null, blocked_at: b.created_at };
      });
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows) });
    }
    const params = [...url.searchParams.entries()];
    const single = (req.headers().accept ?? '').includes('vnd.pgrst.object');
    const prefer = req.headers().prefer ?? '';
    const send = (rows) => {
      if (single) {
        if (rows.length !== 1) return route.fulfill({ status: 406, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST116', details: `The result contains ${rows.length} rows`, message: 'JSON object requested, multiple (or no) rows returned' }) });
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows[0]) });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows) });
    };
    if (req.method() === 'GET') {
      let rows = table === 'work_review_stats' ? stats(userId) : (db[table] ?? []).filter((r) => table !== 'public_reviews' || r.user_id === userId || (r.status === 'published' && !db.blocks.some((b) => (b.blocker === userId && b.blocked === r.user_id) || (b.blocker === r.user_id && b.blocked === userId))));
      // Como la RLS real (is_blocked_pair): con un bloqueo en cualquier sentido, ni perfil, ni rincón, ni colecciones
      const blockedPair = (other) => other !== userId && db.blocks.some((b) => (b.blocker === userId && b.blocked === other) || (b.blocker === other && b.blocked === userId));
      if (table === 'profiles') rows = rows.filter((p) => p.user_id === userId || (p.community_enabled && !blockedPair(p.user_id)));
      if (table === 'follows') rows = rows.filter((f) => f.follower === userId || f.followed === userId);
      if (table === 'pasaportes_lectores') {
        const miembro = (id) => db.profiles.some((p) => p.user_id === id && p.community_enabled);
        rows = rows.filter((p) => p.user_id === userId || (miembro(userId) && miembro(p.user_id) && !blockedPair(p.user_id)));
      }
      if (table === 'corners') rows = rows.filter((c) => c.user_id === userId || (c.visible && !blockedPair(c.user_id)));
      if (table === 'collections') rows = rows.filter((c) => c.owner === userId || (c.visible && !blockedPair(c.owner)));
      // La biblioteca sincronizada solo la ve su dueño
      if (table === 'libraries') rows = rows.filter((l) => l.user_id === userId);
      if (table === 'piso_sellos') rows = rows.filter((x) => x.de === userId || x.para === userId);
      if (table === 'reading_presence') rows = rows.filter((r) => r.user_id === userId || fresh(r));
      if (table === 'clubs') rows = rows.filter((c) => memberOf(c.id, userId));
      if (table === 'club_members') rows = rows.filter((m) => memberOf(m.club_id, userId));
      if (table === 'club_invites') rows = rows.filter((i) => ownerOf(i.club_id, userId));
      if (table === 'club_messages') rows = rows.filter((m) => memberOf(m.club_id, userId) && (m.status === 'visible' || m.user_id === userId));
      rows = rows.filter((r) => matches(r, params));
      const order = url.searchParams.get('order');
      if (order) rows = [...rows].sort((a, b) => String(b.published_at).localeCompare(String(a.published_at)) || String(b.id).localeCompare(String(a.id)));
      const limit = Number(url.searchParams.get('limit'));
      if (limit) rows = rows.slice(0, limit);
      return send(rows);
    }
    const body = req.postDataJSON();
    // 1.218 · Como pisos_paredes_tuyas: el piso solo se guarda con las paredes que tienes y ya has abierto
    if (table === 'pisos' && (req.method() === 'POST' || req.method() === 'PATCH') && db.paredes) {
      const mias = db.paredes[userId] ?? {};
      const deCompra = (id) => REVESTIMIENTOS.some((r) => r.id === id && r.id !== 'liso') || PAREDES.some((p) => p.id === id && p.precio) || SUELOS.some((x) => x.id === id && x.precio);
      for (const raw of Array.isArray(body) ? body : [body]) {
        for (const cual of [raw?.layout?.pared, raw?.layout?.revest, raw?.layout?.suelo]) {
          const suelo = SUELOS.some((x) => x.id === cual);
          if (deCompra(cual) && (!mias[cual] || mias[cual] === 'envuelta')) return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message: suelo ? 'Ese suelo aún no es tuyo: se consigue en el almacén.' : 'Esa pared aún no es tuya: se consigue en el almacén.' }) });
        }
      }
    }
    if (req.method() === 'POST') {
      const conflict = url.searchParams.get('on_conflict')?.split(',');
      const out = [];
      for (const raw of Array.isArray(body) ? body : [body]) {
        const row = { ...DEFAULTS[table]?.(), [OWNER[table]]: userId, ...raw };
        const existing = conflict && db[table].find((r) => conflict.every((c) => String(r[c]) === String(row[c])));
        if (existing) {
          if (prefer.includes('ignore-duplicates')) continue;
          if (!prefer.includes('merge-duplicates')) return route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ code: '23505', message: 'duplicate key value violates unique constraint' }) });
          Object.assign(existing, raw, { updated_at: new Date().toISOString() });
          if (table === 'reading_presence') existing.last_seen = new Date().toISOString();
          out.push(existing);
        } else {
          if (table === 'profiles' && db.profiles.some((p) => p.alias?.toLowerCase() === row.alias?.toLowerCase())) return route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ code: '23505', message: 'duplicate key value violates unique constraint "profiles_alias_unique"' }) });
          if (table === 'libraries') row.updated_at = new Date().toISOString();
          if (table === 'reading_presence') Object.assign(row, { started_at: new Date().toISOString(), last_seen: new Date().toISOString() });
          if (table === 'clubs') db.club_members.push({ club_id: row.id, user_id: userId, role: 'owner', joined_at: new Date().toISOString() });
          db[table].push(row);
          out.push(row);
        }
      }
      return send(out);
    }
    if (req.method() === 'DELETE') {
      const gone = db[table].filter((r) => (r[OWNER[table]] === userId || (table === 'club_members' && ownerOf(r.club_id, userId) && r.role !== 'owner')) && matches(r, params));
      db[table] = db[table].filter((r) => !gone.includes(r));
      return route.fulfill({ status: 204, body: '' });
    }
    if (req.method() === 'PATCH') {
      // Sin la migración del personaje (1.69), la columna no existe
      if (table === 'pisos' && 'personaje' in body && !db.personajes) return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST204', message: "Could not find the 'personaje' column of 'pisos' in the schema cache" }) });
      // Sin la migración de los místicos, la columna no existe; con ella, solo un legendario que tienes
      if (table === 'pisos' && 'companero' in body) {
        if (!db.misticos) return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST204', message: "Could not find the 'companero' column of 'pisos' in the schema cache" }) });
        const legendario = CATALOG.some((c) => c.id === body.companero && c.rareza === 'legendario');
        if (body.companero !== null && (!legendario || !(db.piso_inventario?.[userId]?.[body.companero] > 0))) return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message: 'Aún no tienes ese místico.' }) });
      }
      const rows = db[table].filter((r) => (r[OWNER[table]] === userId || (['club_invites', 'club_messages'].includes(table) && ownerOf(r.club_id, userId))) && matches(r, params));
      if (table === 'reading_presence') rows.forEach((r) => (r.last_seen = new Date().toISOString()));
      for (const r of rows) Object.assign(r, body, { updated_at: new Date().toISOString() });
      return send(rows);
    }
    return route.fulfill({ status: 405, body: '' });
  }

  return {
    db,
    /** Engancha el simulador a una página con la sesión de `user`. */
    async attach(page, user) {
      await page.addInitScript(sessionScript(user));
      await page.route(`${SUPABASE}/**`, (route) => handle(route, user.id));
      // Catálogo de Open Library (ISBN → obra): solo los ISBN indicados; el resto, sin obra
      await page.route('https://openlibrary.org/isbn/**', (route) => {
        const isbn = new URL(route.request().url()).pathname.split('/').pop().replace('.json', '');
        const key = isbnWorks[isbn];
        return key ? route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ key: `/books/X`, works: [{ key }] }) }) : route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
      });
    },
  };
}
