// 1.120 · El café-librería del bajo en el Supabase simulado: las RPC de `20261210120000_cafe_local.sql` con las mismas
// reglas que el servidor (nombre de la lista, una sola inauguración, plano dentro de la cuadrícula y sin solapes, copias
// del café y de casa contando el piso). Se engancha después de `mock.attach` (la última ruta manda). Sin `cafe`, el
// servidor no tiene la migración (404 PGRST202), como antes de aplicarla.
import { MEJORAS, equipoDe, granosMolinillo, granosSello } from '../src/features/edificio/cafe/cafeMejoras';
import { TAREAS, gradoDe } from '../src/features/edificio/cafe/cafeCuaderno';
import { CAFE_MUEBLES, CAFE_NOMBRES, PLANO_INICIAL, asientosDe, cabe, cuenta, deCasa, maxCosas, medidas } from '../src/features/edificio/cafe/cafeCatalogo';
import { BONO_TUESTE, TAZAS_MAX, TAZAS_SACO, TICKETS_NIVEL, cartaDe, desdeNivel, granosHito, nivelDe, novedades, sacoListo, ticketsDelDia, tuesteAbierto, umbralHito } from '../src/features/edificio/cafe/cafeNiveles';
import { ARENA_MARGEN, ARENA_SEGUNDOS, INFLUENCERS, NIVELES_INFLUENCER, VIRALES } from '../src/features/edificio/cafe/cafeInfluencers';
import { BONO_TURNO, FIEL } from '../src/features/edificio/cafe/cafeMemoria';
import { buenaMano, propinaDe } from '../src/features/edificio/cafe/cafeRitmo';
import { SUPABASE } from './mockSupabase';
import {
  BIENVENIDA,
  CAJA_GENERO,
  CAJA_TITULO,
  EXTRA_LLEVADO,
  GENEROS,
  MAX_HABITUALES,
  aciertosDe,
  recetaValida,
  clientesDelNivel,
  estrellasDe,
  huecosDelNivel,
  premio,
  recetaPide,
} from '../src/features/edificio/cafe/cafeClientes';
import { estrellasTotal, extraLibro, repartoDelNivel, REPARTO_TUYOS_CADA } from '../src/features/edificio/cafe/cafeLibreria';
import { CATALOGO_LIBROS } from '../src/features/edificio/cafe/cafeCatalogoLibros';
import { PRIMER_ENCARGO, TALLER_NIVEL, estrellasTaller, premioAmigo, premioTaller } from '../src/features/edificio/cafe/cafeTaller';
import { FAVORITOS, HITOS_OBRADOR, bandejaLibre, BANDEJAS, CABE_VITRINA, CUPO_MOSTRADOR, enVitrina, estrellasBebida, estrellasHornada, HORNABLES, maestriaDe, MEJORAS_OBRADOR, OBRADOR_NIVEL, PIDE_COMIDA_CADA, piezasDe, precioMesa, PRIMERA_HORNADA, recetaObrador, siguienteMejora, TARTAS, tartasEn, TOPE_HORNADAS } from '../src/features/edificio/cafe/cafeObrador';

const json = (route, data, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) });
const falla = (route, message) => json(route, { code: 'P0001', message }, 400);

/**
 * `estado`: { inaugurado, nombre, granos, plano, inventario } o null (sin migración). `piso()`: { copias, layout } de casa.
 * `clientes`: { hoy, semillas, quienes, frases } (el último cliente es el excéntrico: `quien` = semilla % 6) para simular también `20261211120000_cafe_clientes.sql` (1.121): el día solo
 * vale `hoy` o el anterior, los clientes los da el nivel, cada uno se atiende una vez y hay como mucho 2 habituales; sin él,
 * el servidor no tiene esa migración.
 * Libros en cajas (§121.3): `estado.libros` = { bienvenida, libros: [{ clave, titulo, genero, caja, balda }] }; el azar de
 * las cajas de género, aquí, en orden (para que las capturas sean siempre iguales).
 * Jornadas de prueba (1.126, `20261215120000_cafe_probador.sql`): con `clientes.jornada` (AAAA-MM-DD), la cuenta prueba y
 * juega ese día; `cafe_nueva_jornada` abre el siguiente si ya está todo el mundo atendido. `clientes.atendidosEn`: los días
 * (AAAA-MM-DD) que empiezan con todo el mundo ya atendido (2 estrellas, sin libro).
 * El tostadero (1.127, `20261216120000_cafe_tostadero.sql`): `estado.tazas` y `estado.sacoDia` (AAAA-MM-DD o null);
 * `cafe_recoger_saco` da 5 tazas una vez al día, y servir el tueste gasta una y, a quien lo pidió, paga el bono.
 * 1.130 (`20261218120000_cafe_libreria.sql`): `cafe_entregar` (el libro en tres partes, estrellas de siete, +4 si aciertas el
 * género), el reparto al abrir un día nuevo (lo vendido sin reponer, hasta 10, a 2 granos) y el dominio de Pilar en el café
 * (`estado.dominio`: lo que ya se trae servido, por ejemplo { cafe: 12 }); `clientes.vendidos`: lo vendido otro día, sin
 * reponer (las claves). Con `estado.sinEntregar`, el servidor aún no
 * tiene la migración (`cafe_entregar` da 404 y la app sirve con `cafe_servir`).
 * 1.132 (`20261219120000_cafe_influencer.sql`), solo con `clientes.influencer` ({ segundos }: los que dice el servidor que
 * pasaron desde la barra; sin ellos, los de verdad): con la barra llena, la reputación de más espera aparte (`estado.espera`) y
 * llega el influencer de la subida (300 + nivel); `cafe_influencer_empezar` da la vuelta al reloj y `cafe_influencer_entregar`
 * le sirve (a tiempo, como el excéntrico; viral con 3 estrellas) y sube el café. `estado.influencers`: { [nivel]: { despedido,
 * dia, estrellas, a_tiempo, viral, viral_dia } } de antes. El siguiente día nuevo, 3 virales (201 a 203). La pizarra ya no va.
 * 1.139 (`20261222120000_cafe_catalogo.sql`): el catálogo del café (CATALOGO_LIBROS) entra en las cajas y en la bienvenida,
 * `cafe_mis_titulos` guarda tus leídos, el reparto del día nuevo es gratis (6 / 8 / 10 según el nivel, nunca más que los huecos
 * libres: primero lo vendido, después uno de cada tres tuyo y el resto del catálogo, con al menos 3 géneros) y el ejemplar
 * tuyo que se lleva el cliente paga 6. Aquí sin azar: el catálogo, en orden. Solo con `clientes.reparto` el día nuevo
 * trae reparto (las pruebas de antes no lo esperan).
 */
export async function simularCafe(page, estado, { piso = () => ({ copias: {}, layout: { items: [] } }), clientes = null, taller = null, social = null, pilar = null, obrador = null, equipo = null } = {}) {
  const c = estado ? { inaugurado: false, nombre: null, nivel: 1, reputacion: 0, granos: 0, plano: { v: 1, items: [] }, inventario: {}, escaparate: [], tazas: 0, sacoDia: null, llamadas: [], espera: 0, influencers: {}, ...estado } : null;
  if (c) c.influencers = structuredClone(c.influencers);
  const conInf = Boolean(clientes?.influencer);
  // 1.142: el cuaderno de Pilar (`pilar`: { caja, hucha, pizarra, guardado }); sin `pilar`, sin la migración
  const pil = pilar ? { caja: 0, hucha: 0, pizarra: 0, guardado: 0, dado: { hucha: 0, colocados: 0, clientes: 0, pedidos: 0 }, ...pilar } : null;
  if (c && pil) c.pilar = pil;
  // 1.248: las mejoras del local (`equipo`: los cuatro niveles; sin él, sin la migración)
  const eq = equipo ? equipoDe(equipo) : null;
  if (c && eq) c.equipo = eq;
  const HUCHA_DIA = [0, 8, 15, 25];
  const vista = () => ({
    nombre: c.nombre,
    nivel: c.nivel,
    reputacion: c.reputacion,
    granos: c.granos,
    plano: c.plano,
    inaugurado: c.inaugurado,
    inventario: c.inventario,
    escaparate: c.escaparate,
    tostadero: { tazas: c.tazas, saco_dia: c.sacoDia },
    dominio: dominio(),
    ...(conInf ? { espera: c.espera, fotos: NIVELES_INFLUENCER.filter((n) => c.influencers[n]?.viral) } : {}),
    ...(eq ? { equipo: { ...eq } } : {}),
    ...(pil ? { pilar: { caja: pil.caja, hucha: pil.hucha, pizarra: pil.pizarra, hucha_dia: HUCHA_DIA[pil.hucha], hucha_lista: pil.guardado, dado: pil.dado } } : {}),
  });
  // 1.130: las servidas de 2 estrellas o más por bebida (y lo de la carta con gesto), sobre lo que ya se traía
  const dominio = () => {
    const out = { ...(c.dominio ?? {}) };
    for (const d of Object.values(dias))
      for (const sv of Object.values(d.servidos))
        if (sv.receta && sv.estrellas >= 2)
          for (const k of [sv.receta[0], sv.receta[1] === 'casa' ? 'grano:casa' : null, ['nata', 'vainilla', 'brulee'].includes(sv.receta[3]) ? `toque:${sv.receta[3]}` : null]) if (k) out[k] = (out[k] ?? 0) + 1;
    return out;
  };
  // ── Libros en cajas ──
  const lib = { bienvenida: Boolean(estado?.libros?.bienvenida), libros: Object.fromEntries((estado?.libros?.libros ?? []).map((b) => [b.clave, { ...b }])) };
  if (c) c.lib = lib;
  const librosJson = () => ({
    huecos: huecosDelNivel(c.nivel),
    bienvenida: lib.bienvenida,
    libros: Object.values(lib.libros)
      .filter((b) => b.caja > 0 || b.balda > 0)
      .sort((a, b) => a.titulo.localeCompare(b.titulo) || a.clave.localeCompare(b.clave)),
  });
  // 1.139: tus leídos (los guarda cafe_mis_titulos) y los títulos de una compra: los tuyos que manda la app y el catálogo
  let tuyos = [];
  const conCatalogo = (ts) => [...ts.filter((x) => !String(x.clave).startsWith('cat:')), ...CATALOGO_LIBROS.map(({ clave, titulo, genero }) => ({ clave, titulo, genero }))];
  const titulosValidos = (ts) => Array.isArray(ts) && ts.length <= 200 && ts.every((x) => x?.clave && x.titulo && GENEROS.some((g) => g.id === x.genero));
  const aLaCaja = (x, n) => {
    const b = (lib.libros[x.clave] ??= { clave: x.clave, titulo: x.titulo, genero: x.genero, caja: 0, balda: 0 });
    b.caja += n;
  };
  let giro = 0;
  /** 1.142: Pilar sube lo que espera en las cajas a la balda, por título, hasta llenar los huecos. */
  function colocaPilar() {
    if (!(pil?.caja >= 1)) return;
    let libres = huecosDelNivel(c.nivel) - Object.values(lib.libros).reduce((n, b) => n + b.balda, 0);
    for (const b of Object.values(lib.libros).sort((x, y) => x.titulo.localeCompare(y.titulo) || x.clave.localeCompare(y.clave))) {
      if (libres <= 0) break;
      const n = Math.min(b.caja, libres);
      Object.assign(b, { caja: b.caja - n, balda: b.balda + n });
      pil.dado.colocados += n;
      libres -= n;
    }
  }
  function libros(route, rpc, body) {
    if (!c.inaugurado) return falla(route, 'cafe:cerrado');
    const caja = [];
    if (rpc === 'cafe_bienvenida') {
      if (lib.bienvenida) return falla(route, 'cafe:bienvenida');
      if (!titulosValidos(body.titulos)) return falla(route, 'cafe:titulos');
      // Repartidos por género: uno de cada género por vuelta (los tuyos, primero en su género)
      const todos = conCatalogo(body.titulos);
      const porGenero = {};
      for (const x of todos) (porGenero[x.genero] ??= []).push(x);
      const filas = [];
      for (let k = 0; filas.length < todos.length; k += 1) for (const g of Object.values(porGenero)) if (g[k]) filas.push(g[k]);
      for (let k = 0; filas.length && caja.length < BIENVENIDA; k += 1) {
        const x = filas[k % filas.length];
        aLaCaja(x, 1);
        caja.push(x.clave);
      }
      lib.bienvenida = true;
    }
    if (rpc === 'cafe_comprar_caja') {
      if (!titulosValidos(body.titulos)) return falla(route, 'cafe:titulos');
      if (body.clave) {
        const x = conCatalogo(body.titulos).find((y) => y.clave === body.clave);
        if (!x) return falla(route, 'cafe:titulo');
        if (c.granos < CAJA_TITULO.precio) return falla(route, 'cafe:granos');
        aLaCaja(x, CAJA_TITULO.ejemplares);
        caja.push(...Array(CAJA_TITULO.ejemplares).fill(x.clave));
        c.granos -= CAJA_TITULO.precio;
      } else {
        const del = conCatalogo(body.titulos).filter((y) => y.genero === body.genero);
        if (!del.length) return falla(route, 'cafe:genero');
        if (c.granos < CAJA_GENERO.precio) return falla(route, 'cafe:granos');
        for (let k = 0; k < CAJA_GENERO.ejemplares; k += 1) {
          const x = del[(giro + k) % del.length];
          aLaCaja(x, 1);
          caja.push(x.clave);
        }
        giro += 1;
        c.granos -= CAJA_GENERO.precio;
      }
    }
    if (rpc === 'cafe_colocar') {
      if ((body.poner?.length ?? 0) > 50 || (body.quitar?.length ?? 0) > 50) return falla(route, 'cafe:colocar');
      for (const k of body.quitar ?? []) {
        const b = lib.libros[k];
        if (b?.balda > 0) Object.assign(b, { balda: b.balda - 1, caja: b.caja + 1 });
      }
      for (const k of body.poner ?? []) {
        const puestos = Object.values(lib.libros).reduce((s, b) => s + b.balda, 0);
        if (puestos >= huecosDelNivel(c.nivel)) break;
        const b = lib.libros[k];
        if (b?.caja > 0) Object.assign(b, { caja: b.caja - 1, balda: b.balda + 1 });
      }
    }
    return json(route, { cafe: vista(), libros: librosJson(), caja });
  }
  await page.route(`${SUPABASE}/rest/v1/rpc/cafe_*`, async (route) => {
    const rpc = new URL(route.request().url()).pathname.split('/').pop();
    if (!c) return json(route, { code: 'PGRST202', message: 'Could not find the function' }, 404);
    const body = route.request().postDataJSON() ?? {};
    c.llamadas.push({ rpc, body });
    if (rpc === 'cafe_mio') return json(route, vista());
    // 1.141: los cafés de los demás (`social`: { ranking: { edificio, seguidos }, visitas: { [user_id]: café } }); sin `social`, sin la migración
    if (rpc === 'cafe_ranking' || rpc === 'cafe_visita') {
      if (!social) return json(route, { code: 'PGRST202', message: 'Could not find the function' }, 404);
      if (rpc === 'cafe_ranking') return json(route, social.ranking?.[body.ambito] ?? []);
      return json(route, social.visitas?.[body.lector] ?? null);
    }
    if (rpc === 'cafe_inaugurar') {
      if (!CAFE_NOMBRES.includes(body.nombre)) return falla(route, 'cafe:nombre');
      if (c.inaugurado) return falla(route, 'cafe:ya');
      Object.assign(c, { inaugurado: true, nombre: body.nombre, plano: structuredClone(PLANO_INICIAL), inventario: cuenta(PLANO_INICIAL) });
      return json(route, vista());
    }
    if (rpc === 'cafe_guardar') {
      if (!c.inaugurado) return falla(route, 'cafe:cerrado');
      const items = body.plano?.items;
      const limpio = { v: 1, items: [] };
      const uids = new Set();
      for (const it of Array.isArray(items) ? items : []) {
        const valido = medidas(it.id) && (CAFE_MUEBLES.some((m) => m.id === it.id) || deCasa(it.id)) && !uids.has(it.uid) && cabe(limpio, it, it.uid, c.nivel);
        if (!valido) return falla(route, 'cafe:plano');
        uids.add(it.uid);
        limpio.items.push(it);
      }
      if (!Array.isArray(items) || items.length > maxCosas(c.nivel)) return falla(route, 'cafe:plano');
      const n = cuenta(limpio);
      const casa = piso();
      const enPiso = cuenta(casa.layout);
      for (const [id, k] of Object.entries(n)) {
        const delCafe = CAFE_MUEBLES.some((m) => m.id === id);
        if (delCafe ? k > (c.inventario[id] ?? 0) : k + (enPiso[id] ?? 0) > (casa.copias[id] ?? 0)) return falla(route, `cafe:copias:${id}`);
      }
      c.plano = limpio;
      return json(route, vista());
    }
    if (rpc === 'cafe_comprar') {
      const m = CAFE_MUEBLES.find((x) => x.id === body.mueble);
      if (!m || m.nivel > c.nivel || (m.hito && c.reputacion < umbralHito(m.nivel, m.hito))) return falla(route, 'cafe:mueble');
      if (c.granos < m.precio) return falla(route, 'cafe:granos');
      c.granos -= m.precio;
      c.inventario[m.id] = (c.inventario[m.id] ?? 0) + 1;
      return json(route, vista());
    }
    // Bloque 4b (1.123): el escaparate (nivel 5, hasta tres títulos) y lo que se ve desde la calle
    if (rpc === 'cafe_poner_escaparate') {
      if (!c.inaugurado) return falla(route, 'cafe:cerrado');
      if (c.nivel < 5) return falla(route, 'cafe:nivel');
      if (!Array.isArray(body.titulos) || body.titulos.length > 3 || !titulosValidos(body.titulos)) return falla(route, 'cafe:titulos');
      c.escaparate = body.titulos.map(({ clave, titulo, genero }) => ({ clave, titulo, genero }));
      return json(route, vista());
    }
    if (rpc === 'cafe_fachada') return json(route, { inaugurado: c.inaugurado, nombre: c.nombre, nivel: c.nivel, escaparate: c.nivel >= 5 ? c.escaparate : [] });
    if (clientes?.jornada && rpc === 'cafe_jornada') return json(route, jornada);
    if (clientes?.jornada && rpc === 'cafe_nueva_jornada') {
      const d = dias[jornada];
      const atendidos = d ? Object.keys(d.servidos).filter((n) => Number(n) < 300).length : 0;
      const inf = d && conInf ? influencerDe(d.dia) : null;
      if (d && (atendidos < d.clientes + d.habituales + (d.virales ?? 0) || (inf && !inf.servido))) return falla(route, 'cafe:pendientes');
      const sig = new Date(`${jornada}T12:00:00Z`);
      sig.setUTCDate(sig.getUTCDate() + 1);
      jornada = sig.toISOString().slice(0, 10);
      c.llamadas.push({ rpc, jornada });
      return json(route, jornada);
    }
    if (clientes && rpc === 'cafe_recoger_saco') {
      if (body.dia !== clientes.hoy && body.dia !== ayer && body.dia !== jornada) return falla(route, 'cafe:dia');
      if (!c.inaugurado) return falla(route, 'cafe:cerrado');
      if (!tuesteAbierto(c.reputacion)) return falla(route, 'cafe:tueste');
      if (!sacoListo(c.reputacion, c.sacoDia, body.dia)) return falla(route, 'cafe:saco');
      if (c.tazas + TAZAS_SACO > TAZAS_MAX) return falla(route, 'cafe:tazas');
      c.tazas += TAZAS_SACO;
      c.sacoDia = body.dia;
      return json(route, { cafe: vista(), tazas: TAZAS_SACO });
    }
    if (clientes && rpc === 'cafe_mis_titulos') {
      if (!titulosValidos(body.titulos)) return falla(route, 'cafe:titulos');
      tuyos = body.titulos.filter((x) => !String(x.clave).startsWith('cat:')).map(({ clave, titulo, genero }) => ({ clave, titulo, genero }));
      return json(route, tuyos.length);
    }
    if (clientes && rpc === 'cafe_entregar' && c.sinEntregar) return json(route, { code: 'PGRST202', message: 'no existe' }, 404);
    if (rpc === 'cafe_equipo_mejorar') {
      if (!eq) return json(route, { code: 'PGRST202', message: 'Could not find the function' }, 404);
      const m = MEJORAS.find((x) => x.id === body.mejora);
      const precio = m?.precios[body.nivel - 1];
      if (!precio || body.nivel !== eq[m.id] + 1) return falla(route, 'cafe:equipo');
      if (c.granos < precio) return falla(route, 'cafe:granos');
      c.granos -= precio;
      eq[m.id] += 1;
      return json(route, { cafe: vista() });
    }
    if (rpc === 'cafe_pilar_mejorar' || rpc === 'cafe_hucha') {
      if (!pil) return json(route, { code: 'PGRST202', message: 'Could not find the function' }, 404);
      if (!c.inaugurado) return falla(route, 'cafe:cerrado');
      if (rpc === 'cafe_hucha') {
        const n = pil.guardado;
        c.granos = Math.min(100000, c.granos + n);
        pil.dado.hucha += n;
        pil.guardado = 0;
        return json(route, { recogido: n, cafe: vista() });
      }
      const t = TAREAS.find((x) => x.id === body.mejora);
      const g = t ? gradoDe(pil, t.id) : 0;
      const sig = t?.grados[g];
      if (!sig) return falla(route, 'cafe:cuaderno');
      if (c.nivel < sig.nivel) return falla(route, 'cafe:cuaderno_nivel');
      if (c.granos < sig.precio) return falla(route, 'cafe:granos');
      c.granos -= sig.precio;
      pil[t.id] = g + 1;
      if (t.id === 'caja') colocaPilar();
      return json(route, { cafe: vista(), libros: librosJson(), caja: [] });
    }
    // 1.143: el obrador (`obrador`: { abierto, horno, vitrina, piezas, horneando, piden, segundos }); sin `obrador`, sin la migración
    if (['cafe_obrador', 'cafe_obrador_abrir', 'cafe_hornear', 'cafe_sacar_hornada', 'cafe_servir_comida', 'cafe_hornear_pilar', 'cafe_obrador_mejorar', 'cafe_mostrador', 'cafe_masa_reposar'].includes(rpc)) {
      if (!obr) return json(route, { code: 'PGRST202', message: 'Could not find the function' }, 404);
      return obradorDelCafe(route, rpc, body);
    }
    // 1.247: la propina y la buena mano (con `clientes.ritmo`; sin él, como sin la migración)
    if (clientes?.cierre && rpc === 'cafe_cierre') return diaDelCafe(route, rpc, body);
    if (clientes?.ritmo && rpc === 'cafe_despachar') return diaDelCafe(route, rpc, body);
    if (clientes && ['cafe_dia', 'cafe_habitual', 'cafe_servir', 'cafe_entregar'].includes(rpc)) return diaDelCafe(route, rpc, body);
    if (conInf && ['cafe_influencer_empezar', 'cafe_influencer_entregar'].includes(rpc)) return diaDelCafe(route, rpc, body);
    if (clientes && ['cafe_bienvenida', 'cafe_comprar_caja', 'cafe_colocar'].includes(rpc)) return libros(route, rpc, body);
    if (clientes && taller && ['cafe_taller', 'cafe_restaurar'].includes(rpc)) return tallerDelCafe(route, rpc, body);
    // 1.228: el libro del taller (con `taller.segunda`; sin ella, como sin la migración)
    if (taller?.segunda && rpc === 'cafe_libro_taller') return json(route, libroTaller());
    // 1.229: el encargo de un amigo (con `taller.amigos`; sin él, como sin la migración)
    if (am && ['cafe_taller_amigos', 'cafe_mandar_libro', 'cafe_restaurar_amigo', 'cafe_restaurados', 'cafe_restaurado_visto', 'cafe_por_restaurar'].includes(rpc)) return amigosDelTaller(route, rpc, body);
    return json(route, { code: 'PGRST202', message: 'no existe' }, 404);
  });
  // ── 1.133: el taller de la trastienda (`20261220120000_cafe_taller.sql`): un encargo al día como mucho, que no caduca ──
  // 1.228 (`20270204120000_cafe_taller_segunda.sql`, con `taller.segunda`): `taller.hallazgos`, lo que trae cada encargo que se
  // termina, en orden (un índice de HALLAZGOS o null)
  const tal = taller ? { encargos: structuredClone(taller.encargos ?? []), siguientes: structuredClone(taller.siguientes ?? []), hallazgos: structuredClone(taller.hallazgos ?? []) } : null;
  // 1.229 (`20270205120000_cafe_taller_amigo.sql`, con `taller.amigos`): { amigos: [{ user_id, alias, avatar_id, motivo }], libros:
  // [{ clave, titulo, genero }] (tus leídos), mandado, fuera: [{ id, titulo, alias, dia }], llega: el libro de un amigo en tu banco
  // ({ id, titulo, genero, danos, de, alias, avatar_id, llega }) o null, restaurados: los tuyos que han vuelto (como `cafe_restaurados`) }
  const am = taller?.amigos ? structuredClone(taller.amigos) : null;
  if (am) {
    am.fuera ??= [];
    am.restaurados ??= [];
    am.hechos ??= [];
    am.mandado ??= false;
  }
  if (c && am) c.amigos = am;
  const amigosJson = () => ({
    amigos: am.amigos,
    mandado: am.mandado,
    libros: am.libros.filter((b) => !am.fuera.some((f) => f.clave === b.clave)),
    fuera: am.fuera.map(({ id, titulo, alias, dia }) => ({ id, titulo, alias, dia })),
  });
  function amigosDelTaller(route, rpc, body) {
    if (rpc === 'cafe_restaurados') return json(route, am.restaurados);
    if (rpc === 'cafe_por_restaurar') return json(route, am.llega ? { ...am.llega } : null);
    if (rpc === 'cafe_restaurado_visto') {
      const v = am.restaurados.find((x) => x.id === body.envio);
      if (v) v.visto = true;
      return json(route, am.restaurados);
    }
    if (!c?.inaugurado) return falla(route, 'cafe:cerrado');
    if (c.nivel < TALLER_NIVEL) return falla(route, 'cafe:taller');
    if (rpc === 'cafe_taller_amigos') return json(route, amigosJson());
    if (rpc === 'cafe_mandar_libro') {
      const a = am.amigos.find((x) => x.user_id === body.para);
      if (!a) return falla(route, 'cafe:envio_amigo');
      const b = am.libros.find((x) => x.clave === body.clave);
      if (!b || am.fuera.some((f) => f.clave === b.clave)) return falla(route, 'cafe:envio_libro');
      if (am.mandado) return falla(route, 'cafe:envio_mandado');
      if (a.motivo) return falla(route, 'cafe:envio_ocupado');
      am.mandado = true;
      a.motivo = 'espera';
      am.fuera.push({ id: 500 + am.fuera.length, clave: b.clave, titulo: b.titulo, alias: a.alias, dia: body.dia });
      return json(route, amigosJson());
    }
    // cafe_restaurar_amigo
    const e = am.llega;
    if (!e || e.id !== body.envio) return falla(route, 'cafe:encargo');
    if (!Array.isArray(body.mimo) || body.mimo.length !== e.danos.length || body.mimo.some((m) => m !== 1 && m !== 2)) return falla(route, 'cafe:mimo');
    const estrellas = estrellasTaller(body.mimo);
    const p = premioAmigo(estrellas);
    am.llega = null;
    am.hechos.unshift({ amigo: true, id: e.id, titulo: e.titulo, alias: e.alias, dia: body.dia, estrellas });
    const d = (dias[body.dia] ??= { dia: body.dia, clientes: clientesDelNivel(c.nivel, asientosDe(c.plano)), habituales: 0, servidos: {}, carta: cartaDe(c.reputacion), tickets: 0 });
    c.granos = Math.min(100000, c.granos + p.granos);
    c.reputacion += p.reputacion;
    const progreso = { de: c.nivel, a: c.nivel, niveles: [], hitos: [], granos: 0, tickets_dia: 0, tickets: 0 };
    return json(route, { cafe: vista(), dia: diaJson(d), libros: librosJson(), taller: tallerDe(body.dia), dado: { ...p, estrellas, mimo: body.mimo, amigo: true }, progreso });
  }
  const libroTaller = () => ({
    registro: [
      ...(am?.hechos ?? []),
      ...tal.encargos
        .filter((x) => x.hecho)
        .sort((a, b) => b.n - a.n)
        .map((x) => ({ n: x.n, libro: x.libro, quien: x.quien, dia: x.dia_hecho, estrellas: x.estrellas, hallazgo: x.hallazgo ?? null })),
    ],
    hallazgos: [...new Set(tal.encargos.filter((x) => Number.isInteger(x.hallazgo)).map((x) => x.hallazgo))].sort((a, b) => a - b),
  });
  if (c && tal) c.taller = tal;
  const tallerDe = (dia) => {
    let e = tal.encargos.find((x) => !x.hecho);
    if (!e && !tal.encargos.some((x) => x.llega === dia || x.dia_hecho === dia)) {
      const n = tal.encargos.length + 1;
      const sig = n === 1 ? PRIMER_ENCARGO : (tal.siguientes.shift() ?? { libro: 9, quien: 3, danos: ['manchas', 'lomo'] });
      e = { n, llega: dia, libro: sig.libro, quien: sig.quien, danos: [...sig.danos], hecho: false };
      tal.encargos.push(e);
    }
    const h = [...tal.encargos].reverse().find((x) => x.dia_hecho === dia);
    return {
      encargo: e ? { n: e.n, libro: e.libro, quien: e.quien, danos: e.danos, llega: e.llega } : null,
      hechos: tal.encargos.filter((x) => x.hecho).length,
      hoy: h ? { n: h.n, libro: h.libro, quien: h.quien, estrellas: h.estrellas, granos: h.granos, reputacion: h.reputacion } : null,
      ...(am ? { amigo: am.llega ? { ...am.llega } : null } : {}),
    };
  };
  function tallerDelCafe(route, rpc, body) {
    if (body.dia !== clientes.hoy && body.dia !== ayer && body.dia !== jornada) return falla(route, 'cafe:dia');
    if (!c.inaugurado) return falla(route, 'cafe:cerrado');
    if (c.nivel < TALLER_NIVEL) return falla(route, 'cafe:taller');
    c.llamadas.push({ rpc, ...body });
    if (rpc === 'cafe_taller') return json(route, tallerDe(body.dia));
    const e = tal.encargos.find((x) => x.n === body.n);
    if (!e || e.hecho) return falla(route, 'cafe:encargo');
    if (!Array.isArray(body.mimo) || body.mimo.length !== e.danos.length || body.mimo.some((m) => m !== 1 && m !== 2)) return falla(route, 'cafe:mimo');
    const estrellas = estrellasTaller(body.mimo);
    const p = premioTaller(estrellas);
    const hallazgo = taller.segunda ? (tal.hallazgos.length ? tal.hallazgos.shift() : null) : undefined;
    Object.assign(e, { hecho: true, dia_hecho: body.dia, estrellas, mimo: body.mimo, ...p, hallazgo: hallazgo ?? null });
    const d = (dias[body.dia] ??= { dia: body.dia, clientes: clientesDelNivel(c.nivel, asientosDe(c.plano)), habituales: 0, servidos: {}, carta: cartaDe(c.reputacion), tickets: 0 });
    c.granos = Math.min(100000, c.granos + p.granos);
    const antes = c.reputacion;
    c.reputacion += p.reputacion;
    if (conInf) apartar();
    const nov = novedades(antes, c.reputacion);
    const de = c.nivel;
    c.nivel = Math.max(c.nivel, nivelDe(c.reputacion));
    const granosDeHitos = nov.hitos.filter((h) => h.hito === 3).reduce((s, h) => s + granosHito(h.nivel), 0);
    c.granos = Math.min(100000, c.granos + granosDeHitos);
    const progreso = { de, a: c.nivel, niveles: nov.niveles, hitos: nov.hitos.map(({ nivel, hito }) => ({ nivel, hito })), granos: granosDeHitos, tickets_dia: 0, tickets: nov.niveles.reduce((s, x) => s + x.tickets, 0) };
    return json(route, { cafe: vista(), dia: diaJson(d), libros: librosJson(), taller: tallerDe(body.dia), dado: { ...p, estrellas, mimo: body.mimo, ...(taller.segunda ? { hallazgo } : {}) }, progreso });
  }
  // ── Los clientes del día (bloque 3) ──
  const dias = {};
  if (c) c.dias = dias;
  // 1.130: lo que se vendió otro día y aún no se ha repuesto (las claves de los ejemplares): el reparto lo trae al abrir el día
  if (clientes?.vendidos?.length) {
    const servidos = Object.fromEntries(clientes.vendidos.map((libro, i) => [i + 1, { encaja: true, receta: null, estrellas: 3, libro, repuesto: false, orden: i + 1 }]));
    dias['2000-01-01'] = { dia: '2000-01-01', clientes: clientes.vendidos.length, habituales: 0, servidos, carta: [], tickets: 0 };
    c.orden = clientes.vendidos.length;
  }
  let jornada = clientes?.jornada ?? null;
  const ayer = clientes ? new Date(new Date(`${clientes.hoy}T12:00:00Z`).getTime() - 864e5).toISOString().slice(0, 10) : null;
  const semilla = (k) => clientes.semillas?.[k] ?? 1000 + k * 7919;
  // Los virales (201 a 203) tienen su propia semilla, aparte de la de los clientes del día
  const semillaDe = (n) => (n >= 201 && n <= 203 ? semilla(30 + n - 201) : semilla(n - 1));
  // ── 1.132: el influencer de cada subida (cafe_techo, cafe_apartar y cafe_influencer_de de la migración) ──
  const despedido = (n) => Boolean(c.influencers[n]?.despedido);
  // Hasta dónde llega la reputación: lo que falta, menos uno, para el primer nivel cuyo influencer no se ha despedido
  const techo = () => {
    for (let m = c.nivel + 1; m <= 8; m += 1) if (!despedido(m)) return desdeNivel(m) - 1;
    return null;
  };
  // Lo que esperaba vuelve y lo que pase del techo se aparta otra vez (nunca se pierde nada)
  const apartar = () => {
    c.reputacion += c.espera;
    c.espera = 0;
    const t = techo();
    if (t !== null && c.reputacion > t) {
      c.espera = c.reputacion - t;
      c.reputacion = t;
    }
  };
  // El que ya despediste ese día; si no, el de la subida (la barra llena); si no, el más antiguo de los niveles que ya tenías
  function influencerDe(dia) {
    const hoy = Object.entries(c.influencers)
      .filter(([, i]) => i.despedido && i.dia === dia)
      .sort((a, b) => (a[1].orden ?? 0) - (b[1].orden ?? 0))[0];
    if (hoy) return { nivel: Number(hoy[0]), servido: true, sube: false, estrellas: hoy[1].estrellas ?? null, a_tiempo: Boolean(hoy[1].a_tiempo), viral: Boolean(hoy[1].viral) };
    if (c.nivel < 8 && c.reputacion + c.espera >= desdeNivel(c.nivel + 1) && !despedido(c.nivel + 1)) return { nivel: c.nivel + 1, servido: false, sube: true };
    for (let k = 2; k <= c.nivel; k += 1) if (!despedido(k)) return { nivel: k, servido: false, sube: false };
    return null;
  }
  // 1.247: los clientes seguidos de 3 estrellas, desde el último atendido (el influencer, 300 y pico, ni suma ni corta)
  const rachaDe = (d) => {
    const orden = Object.entries(d.servidos)
      .filter(([n]) => Number(n) < 300)
      .map(([, s]) => s)
      .sort((x, y) => (y.orden ?? 0) - (x.orden ?? 0));
    const k = orden.findIndex((s) => s.estrellas < 3);
    return k < 0 ? orden.length : k;
  };
  const diaJson = (d) => ({
    ...(clientes.ritmo ? { racha: rachaDe(d) } : {}),
    // 1.249: el cierre y los lectores que vuelven (`clientes.cierre`; `clientes.vuelven`: { [n]: { clave, titulo, genero, cara } })
    ...(clientes.cierre ? { cerrado: Boolean(d.cerrado) } : {}),
    dia: d.dia,
    carta: d.carta,
    tickets: d.tickets,
    reparto: d.reparto ?? null,
    clientes: Array.from({ length: d.clientes }, (_, i) => ({
      n: i + 1,
      semilla: semilla(i),
      servido: Boolean(d.servidos[i + 1]),
      encaja: d.servidos[i + 1]?.encaja ?? null,
      estrellas: d.servidos[i + 1]?.estrellas ?? null,
      excentrico: i + 1 === d.clientes,
      quien: i + 1 === d.clientes ? semilla(i) % 6 : null,
      ...(clientes.cierre ? { vuelve: i + 1 < d.clientes ? (clientes.vuelven?.[i + 1] ?? null) : null } : {}),
    })),
    habituales: Array.from({ length: d.habituales }, (_, i) => ({
      n: 101 + i,
      quien: clientes.quienes?.[i] ?? i * 5,
      semilla: semilla(10 + i),
      servido: Boolean(d.servidos[101 + i]),
      encaja: d.servidos[101 + i]?.encaja ?? null,
      estrellas: d.servidos[101 + i]?.estrellas ?? null,
    })),
    ...(conInf
      ? {
          virales: Array.from({ length: d.virales ?? 0 }, (_, i) => ({
            n: 201 + i,
            semilla: semillaDe(201 + i),
            servido: Boolean(d.servidos[201 + i]),
            encaja: d.servidos[201 + i]?.encaja ?? null,
            estrellas: d.servidos[201 + i]?.estrellas ?? null,
          })),
          virales_de: d.virales_de ?? null,
          influencer: influencerDe(d.dia),
        }
      : {}),
  });
  function diaDelCafe(route, rpc, body) {
    if (body.dia !== clientes.hoy && body.dia !== ayer && body.dia !== jornada) return falla(route, 'cafe:dia');
    if (!c.inaugurado) return falla(route, 'cafe:cerrado');
    const nuevo = !dias[body.dia];
    const d = (dias[body.dia] ??= { dia: body.dia, clientes: Math.min(13, clientesDelNivel(c.nivel, asientosDe(c.plano)) + (pil?.pizarra ?? 0)), habituales: 0, servidos: {}, carta: cartaDe(c.reputacion), tickets: 0 });
    // 1.130: el día nuevo trae el reparto de lo vendido (de los otros días, del más antiguo al más nuevo)
    if (nuevo) {
      const vendidos = Object.values(dias)
        .filter((x) => x !== d)
        .flatMap((x) => Object.values(x.servidos))
        .filter((sv) => sv.encaja && sv.libro && !sv.repuesto)
        .sort((a, b) => a.orden - b.orden);
      // 1.139: gratis, con cupo del nivel y sin pasar de los huecos libres
      const ocupados = Object.values(lib.libros).reduce((s, b) => s + b.balda + b.caja, 0);
      if (pil) pil.dado.clientes += d.clientes - clientesDelNivel(c.nivel, asientosDe(c.plano));
      // 1.142: con el 2.º grado de «Colocar la caja», Pilar pide 3 más
      const base = repartoDelNivel(c.nivel);
      const cupo = !clientes.reparto ? 0 : Math.max(0, Math.min(base + (pil?.caja >= 2 ? 3 : 0), huecosDelNivel(c.nivel) - ocupados));
      const claves = [];
      let repuestos = 0;
      for (const sv of vendidos) {
        if (claves.length < cupo && lib.libros[sv.libro]) {
          lib.libros[sv.libro].caja += 1;
          claves.push(sv.libro);
          repuestos += 1;
        }
        sv.repuesto = true;
      }
      let k = 0;
      let kt = 0;
      while (claves.length < cupo) {
        let x;
        if (tuyos.length && claves.length % REPARTO_TUYOS_CADA === 0) x = tuyos[kt++ % tuyos.length];
        else {
          const presentes = new Set(Object.values(lib.libros).filter((b) => b.balda + b.caja > 0).map((b) => b.genero));
          const vale = (y) => presentes.size >= 3 || !presentes.has(y.genero);
          const lista = CATALOGO_LIBROS.filter(vale);
          x = lista[k++ % lista.length];
        }
        aLaCaja(x, 1);
        claves.push(x.clave);
      }
      const pedidos = Math.max(0, claves.length - base);
      if (pil) pil.dado.pedidos += pedidos;
      d.reparto = claves.length ? { claves, granos: 0, gratis: true, repuestos, faltan: 0, pilar: pedidos } : null;
      colocaPilar();
      // 1.132: si un influencer se fue contento otro día anterior, hoy llegan 3 más por su vídeo (una vez por influencer)
      if (conInf) {
        const v = Object.entries(c.influencers)
          .filter(([, i]) => i.viral && !i.viral_dia && i.dia && i.dia < d.dia)
          .sort((a, b) => (a[1].orden ?? 0) - (b[1].orden ?? 0))[0];
        if (v) {
          v[1].viral_dia = d.dia;
          Object.assign(d, { virales: VIRALES, virales_de: Number(v[0]) });
        }
      }
    }
    if (clientes.atendidosEn?.includes(d.dia) && !d.preparado) {
      d.preparado = true;
      for (let k = 1; k <= d.clientes; k += 1) d.servidos[k] = { encaja: false, receta: null, estrellas: 2, libro: null };
    }
    let dado = null;
    let progreso = null;
    if (rpc === 'cafe_cierre') {
      const orden = Object.entries(d.servidos).map(([n, s]) => ({ n: Number(n), ...s })).sort((x, y) => (x.orden ?? 0) - (y.orden ?? 0));
      const inf = conInf ? influencerDe(d.dia) : null;
      const nuevo_ = !d.cerrado;
      if (nuevo_ && (orden.filter((s) => s.n < 300).length < d.clientes + d.habituales + (d.virales ?? 0) || (inf && !inf.servido))) return falla(route, 'cafe:pendientes');
      if (nuevo_) c.granos += BONO_TURNO;
      d.cerrado = true;
      let va = 0;
      let mejor = 0;
      for (const s of orden) if (s.n < 300) mejor = Math.max(mejor, (va = s.estrellas === 3 ? va + 1 : 0));
      const suma = (k) => orden.reduce((x, s) => x + (s[k] ?? 0), 0);
      return json(route, { cafe: vista(), dia: diaJson(d), cierre: { clientes: orden.length, racha: mejor, granos: suma('granos'), reputacion: suma('reputacion'), bono: BONO_TURNO, nuevo: nuevo_ } });
    }
    if (rpc === 'cafe_habitual') d.habituales = Math.min(MAX_HABITUALES, d.habituales + 1);
    // 1.132: ir a la barra con el influencer da la vuelta al reloj de arena (cada vez; volver a empezar no castiga)
    const hoyInf = conInf && rpc.startsWith('cafe_influencer_') ? influencerDe(d.dia) : null;
    if (conInf && rpc.startsWith('cafe_influencer_') && (!hoyInf || hoyInf.servido || hoyInf.nivel !== body.nivel)) return falla(route, 'cafe:influencer');
    if (rpc === 'cafe_influencer_empezar') {
      (c.influencers[body.nivel] ??= {}).empezado = Date.now();
      return json(route, { nivel: body.nivel, segundos: ARENA_SEGUNDOS });
    }
    if (rpc === 'cafe_servir' || rpc === 'cafe_entregar' || rpc === 'cafe_despachar' || rpc === 'cafe_influencer_entregar') {
      const inf = rpc === 'cafe_influencer_entregar' ? c.influencers[body.nivel] : null;
      if (rpc === 'cafe_influencer_entregar' && !inf?.empezado) return falla(route, 'cafe:influencer');
      const entrega = rpc !== 'cafe_servir';
      const n = inf ? 300 + body.nivel : body.cliente;
      if (!inf && !((n >= 1 && n <= d.clientes) || (n >= 101 && n <= 100 + d.habituales) || (conInf && n >= 201 && n <= 200 + (d.virales ?? 0)))) return falla(route, 'cafe:cliente');
      const r = body.receta;
      const carta = cartaDe(c.reputacion);
      if (!recetaValida(r, carta)) return falla(route, 'cafe:receta');
      // El tueste de la casa sale del saco: sin tazas, no hay
      if (r[1] === 'casa' && c.tazas < 1) return falla(route, 'cafe:tueste');
      if (d.servidos[n]) return falla(route, 'cafe:servido');
      const habitual = n >= 101 && n <= 199;
      const excentrico = !habitual && n === d.clientes;
      const quien = habitual ? (clientes.quienes?.[n - 101] ?? (n - 101) * 5) : semillaDe(n) % 6;
      const pide = inf ? [...INFLUENCERS[body.nivel].pide] : recetaPide(habitual ? { n, quien } : { n, semilla: semillaDe(n) }, d.carta);
      const aciertos = aciertosDe(r, pide);
      // 1.143: quien pide comida no pide libro (máximo dos cosas): si llegara uno, ni cuenta ni se lo lleva
      const comida = obr && entrega && !inf ? pideComida(d.dia, n) : null;
      // El libro solo cuenta si está en la balda; si encaja (con `cafe_entregar`, si el género es), se lo lleva y paga más
      const enLaBalda = !comida && Boolean(body.libro) && lib.libros[body.libro]?.balda > 0;
      if (entrega && body.libro && (!Array.isArray(body.libro_ok) || body.libro_ok.length !== 3)) return falla(route, 'cafe:libro');
      const ok = entrega && enLaBalda ? body.libro_ok.map(Boolean) : [false, false, false];
      const la = ok.filter(Boolean).length;
      const lleva = entrega ? ok[0] : Boolean(body.encaja) && enLaBalda;
      const extra = lleva ? (entrega ? extraLibro(body.libro) : EXTRA_LLEVADO) : 0;
      if (lleva) lib.libros[body.libro].balda -= 1;
      const estrellas = comida ? estrellasBebida(aciertos) : entrega ? estrellasTotal(aciertos, la) : estrellasDe(aciertos, lleva);
      // El influencer: a tiempo (con el margen del servidor), como el excéntrico y, con 3 estrellas, viral; si no, como un cliente
      const segundos = inf ? (clientes.influencer.segundos ?? Math.max(0, Math.floor((Date.now() - inf.empezado) / 1000))) : null;
      const aTiempo = inf ? segundos <= ARENA_SEGUNDOS + ARENA_MARGEN : false;
      const viral = aTiempo && estrellas === 3;
      const base = premio(inf ? (aTiempo ? 'excentrico' : 'cliente') : habitual ? 'habitual' : excentrico ? 'excentrico' : 'cliente', estrellas);
      // Bloque 6b: servir el tueste gasta una taza; a quien lo pidió, +3 granos y +4 de reputación
      const tueste = r[1] === 'casa' && pide[1] === 'casa';
      const bono = tueste ? BONO_TUESTE : { granos: 0, reputacion: 0 };
      const p = { granos: base.granos + bono.granos, reputacion: base.reputacion + bono.reputacion };
      if (r[1] === 'casa') c.tazas -= 1;
      d.servidos[n] = { encaja: lleva, receta: r, estrellas, libro: enLaBalda ? body.libro : null, repuesto: false, orden: (c.orden = (c.orden ?? 0) + 1) };
      c.granos = Math.min(100000, c.granos + p.granos + extra);
      const antes = c.reputacion;
      c.reputacion += p.reputacion;
      // 1.132: despedirle quita el techo de su nivel; lo que esperaba entra y lo que pase del siguiente techo se aparta
      if (inf) Object.assign(inf, { despedido: true, dia: d.dia, estrellas, segundos, a_tiempo: aTiempo, viral, orden: c.orden });
      if (conInf) apartar();
      // El progreso (bloque 4a): niveles con sus tickets (el 1, con el primer servicio), hitos (el 3.º, 15 granos) y los del día
      const nov = novedades(antes, c.reputacion);
      const niveles = [...(c.cobrados?.includes(1) ? [] : [{ nivel: 1, tickets: TICKETS_NIVEL[1] }]), ...nov.niveles];
      c.cobrados = [...new Set([...(c.cobrados ?? []), ...niveles.map((x) => x.nivel)])];
      const granosDeHitos = nov.hitos.filter((h) => h.hito === 3).reduce((s, h) => s + granosHito(h.nivel), 0);
      const de = c.nivel;
      c.nivel = Math.max(c.nivel, nivelDe(c.reputacion));
      const ticketsDia = d.tickets ? 0 : ticketsDelDia(c.nivel);
      d.tickets ||= ticketsDia;
      c.granos = Math.min(100000, c.granos + granosDeHitos);
      const tk = niveles.reduce((s, x) => s + x.tickets, 0) + ticketsDia;
      c.tickets = (c.tickets ?? 0) + tk;
      progreso = { de, a: c.nivel, niveles, hitos: nov.hitos.map(({ nivel, hito }) => ({ nivel, hito })), granos: granosDeHitos, tickets_dia: ticketsDia, tickets: tk };
      dado = { ...p, granos: p.granos + extra, llevado: lleva, extra, estrellas, aciertos, pide, frase: null, dorada: false, tueste, bono_granos: bono.granos, bono_reputacion: bono.reputacion };
      if (entrega) Object.assign(dado, { libro_aciertos: la, libro_ok: ok, en_balda: enLaBalda });
      if (entrega && !inf) dado.comida = comida;
      if (rpc === 'cafe_despachar') {
        const racha = rachaDe(d);
        const propina = propinaDe(body.al_punto);
        const mano = buenaMano(base.granos, racha);
        const molinillo = granosMolinillo(eq);
        const sello = lleva && !String(body.libro).startsWith('cat:') ? granosSello(eq) : 0;
        const fidelidad = clientes.cierre && clientes.vuelven?.[n] && n < d.clientes && estrellas === 3 ? FIEL : 0;
        const mas = propina + mano + molinillo + sello + fidelidad;
        Object.assign(dado, { fidelidad, base: base.granos, propina, buena_mano: mano, racha, molinillo, sello, granos: dado.granos + mas });
        c.granos = Math.min(100000, c.granos + mas);
      }
      Object.assign(d.servidos[n], { granos: dado.granos, reputacion: dado.reputacion });
      if (inf) dado.influencer = { nivel: body.nivel, a_tiempo: aTiempo, viral, segundos, sube: Boolean(hoyInf.sube) };
      // La nota del habitual y la reseña dorada se ven en su bocadillo (la pizarra ya no está, 1.132)
      if (habitual) dado.frase = clientes.frases?.[n - 101] ?? 2;
      else if (excentrico && estrellas === 3) Object.assign(dado, { frase: quien, dorada: true });
    }
    return json(route, { cafe: vista(), dia: diaJson(d), libros: librosJson(), dado, progreso });
  }
  // ── 1.143: el obrador (`20261225120000_cafe_obrador.sql`), con las reglas del servidor. `obrador.piden`: { [n]: 'dulce' |
  // 'salado' } (quién pide comida, para que las pruebas sean siempre iguales; sin él, uno de cada tres por la semilla, menos el
  // excéntrico; quien pide comida no pide libro y sus estrellas, solo de la bebida); `obrador.segundos`: { [receta]: s } para no esperar el minuto de verdad.
  // 1.144 (`20261226120000_cafe_obrador_mejoras.sql`): `obrador.especialidad` (la del día; sin ella, la primera abierta),
  // `obrador.buenas` ({ [receta]: n }, las hornadas buenas de antes, para la maestría), `obrador.mostrador` ({ dias }: los que
  // esperan) y `obrador.sinMejoras` (el servidor aún sin la migración 2: sin especialidad, mostrador, mejoras ni Pilar).
  const obr = obrador
    ? { abierto: false, horno: 1, vitrina: 1, piezas: {}, horneando: [], hornadas: 0, vendidas: 0, ventas: {}, piden: null, segundos: {}, buenas: {}, dadoHorno: 0, dadoPilar: 0, hitos: 0, masa: null, quiere: null, ...structuredClone(obrador) }
    : null;
  if (obr) obr.mostrador = { dias: 0, piezas: 0, granos: 0, ...obr.mostrador };
  const especialidadHoy = () => (obr.sinMejoras ? null : (obr.especialidad ?? HORNABLES.find((id) => recetaObrador(id).nivel <= c.nivel) ?? null));
  const capacidad = () => CABE_VITRINA[obr.vitrina] + (obr.sinMejoras ? 0 : TARTAS.huecos * tartasEn(c.plano));
  if (c && obr) c.obrador = obr;
  // 1.145 (`20261227120000_cafe_obrador_recetario.sql`): `obrador.quiere` ({ [n]: receta }, para fijarlo en las pruebas); sin él, el
  // excéntrico la mitad de los días y el habitual su favorito, como el servidor. `obrador.masa`: { lista, amasado } o null.
  const abiertas = () => HORNABLES.filter((id) => recetaObrador(id).nivel <= c.nivel);
  const quiereComida = (dia, n) => {
    const d = dias[dia];
    if (!obr.abierto || !d) return null;
    if (obr.quiere) return obr.quiere[n] ?? null;
    if (obr.piden) return null;
    const ab = abiertas();
    if (!ab.length) return null;
    if (n === d.clientes) return semilla(50) % 2 ? null : ab[semilla(51) % ab.length];
    if (n >= 101 && n <= 102) {
      if (semilla(10 + n - 101) % PIDE_COMIDA_CADA) return null;
      const fav = FAVORITOS[(clientes.quienes?.[n - 101] ?? (n - 101) * 5) % FAVORITOS.length];
      return ab.includes(fav) ? fav : null;
    }
    return null;
  };
  const vendidasTotal = () => obr.vendidas + obr.mostrador.piezas;
  const darHitos = () => {
    const ahora = HITOS_OBRADOR.cifras.filter((x) => x <= vendidasTotal()).length;
    const nuevos = [];
    for (let k = obr.hitos + 1; k <= ahora; k += 1) nuevos.push(k);
    obr.hitos = Math.max(obr.hitos, ahora);
    c.granos = Math.min(100000, c.granos + nuevos.length * HITOS_OBRADOR.granos);
    return nuevos;
  };
  const segundosDe = (id) => obr.segundos?.[id] ?? recetaObrador(id)?.segundos ?? 60;
  const obradorJson = () =>
    !obr.abierto
      ? null
      : {
          horno: obr.horno,
          vitrina: obr.vitrina,
          bandejas: BANDEJAS[obr.horno],
          cabe: capacidad(),
          tartas: tartasEn(c.plano),
          ...(obr.sinMejoras ? {} : { cupo: CUPO_MOSTRADOR[obr.vitrina] }),
          mostrador: { ...obr.mostrador },
          recetas: Object.fromEntries(HORNABLES.map((id) => [id, { buenas: obr.buenas[id] ?? 0, maestria: maestriaDe(obr.buenas[id] ?? 0) }])),
          dado: { horno: obr.dadoHorno, pilar: obr.dadoPilar },
          horneando: obr.horneando.map(({ bandeja, receta, piezas, estrellas, metida }) => ({ bandeja, receta, piezas, estrellas, falta: Math.max(0, Math.ceil((metida + segundosDe(receta) * 1000 - Date.now()) / 1000)) })),
          piezas: Object.fromEntries(Object.entries(obr.piezas).filter(([, n]) => n > 0)),
          hornadas_hoy: obr.hornadas,
          vendidas: obr.vendidas,
          vendidas_total: vendidasTotal(),
          hitos: obr.hitos,
          masa: obr.masa ? { lista: Boolean(obr.masa.lista), puesta: obr.masa.puesta ?? null } : null,
        };
  const pideComida = (dia, n) => {
    const d = dias[dia];
    if (!obr.abierto || !d) return null;
    const q = quiereComida(dia, n);
    if (q) return recetaObrador(q).tipo;
    if (obr.piden) return obr.piden[n] ?? null;
    if (n === d.clientes) return null;
    if (!((n >= 1 && n < d.clientes) || (n >= 101 && n <= 100 + d.habituales) || (n >= 201 && n <= 200 + (d.virales ?? 0)))) return null;
    const s = n >= 101 && n <= 199 ? semilla(10 + n - 101) : semillaDe(n);
    // Uno de cada tres (máximo dos cosas por cliente: quien pide comida no pide libro)
    return s % PIDE_COMIDA_CADA ? null : Math.floor(s / PIDE_COMIDA_CADA) % 2 ? 'salado' : 'dulce';
  };
  const diaValido = (dia) => !clientes || dia === clientes.hoy || dia === ayer || dia === jornada;
  /** Lo que vendió Pilar en el mostrador (los días que esperan, a su cupo; primero la especialidad y después lo que más haya). */
  function cobrar() {
    const dias = obr.mostrador.dias;
    const out = { dias, piezas: 0, granos: 0, vendidas: {} };
    if (dias <= 0) return out;
    let quedan = dias * CUPO_MOSTRADOR[obr.vitrina];
    const esp = especialidadHoy();
    const orden = Object.entries(obr.piezas)
      .filter(([, n]) => n > 0)
      .sort((a, b) => (b[0] === esp) - (a[0] === esp) || b[1] - a[1] || a[0].localeCompare(b[0]));
    for (const [id, n] of orden) {
      if (quedan <= 0) break;
      const v = Math.min(quedan, n);
      obr.piezas[id] -= v;
      out.vendidas[id] = v;
      out.piezas += v;
      out.granos += v * (recetaObrador(id).precio + (id === esp ? 1 : 0));
      quedan -= v;
    }
    obr.mostrador = { dias: 0, piezas: obr.mostrador.piezas + out.piezas, granos: obr.mostrador.granos + out.granos };
    c.granos = Math.min(100000, c.granos + out.granos);
    out.hitos = out.piezas > 0 ? darHitos() : [];
    return out;
  }
  function obradorDelCafe(route, rpc, body) {
    if (!c.inaugurado) return falla(route, 'cafe:cerrado');
    if (rpc === 'cafe_obrador') {
      if (!diaValido(body.dia)) return falla(route, 'cafe:dia');
      const d = dias[body.dia];
      const todos = d ? [...Array.from({ length: d.clientes }, (_, i) => i + 1), ...Array.from({ length: d.habituales }, (_, i) => 101 + i), ...Array.from({ length: d.virales ?? 0 }, (_, i) => 201 + i)] : [];
      const piden = todos
        .map((n) => ({ n, tipo: pideComida(body.dia, n) }))
        .filter((p) => p.tipo)
        .map((p) => ({ ...p, quiere: quiereComida(body.dia, p.n), servido: Boolean(obr.ventas[`${body.dia}:${p.n}`]), receta: obr.ventas[`${body.dia}:${p.n}`] ?? null }));
      return json(route, obr.sinMejoras || !obr.abierto ? { obrador: obradorJson(), piden } : { obrador: obradorJson(), piden, especialidad: especialidadHoy() });
    }
    if (rpc === 'cafe_obrador_abrir') {
      if (c.nivel < OBRADOR_NIVEL) return falla(route, 'cafe:obrador');
      const nuevo = !obr.abierto;
      if (nuevo) {
        obr.abierto = true;
        obr.piezas[PRIMERA_HORNADA.receta] = (obr.piezas[PRIMERA_HORNADA.receta] ?? 0) + PRIMERA_HORNADA.piezas;
      }
      return json(route, { obrador: obradorJson(), nuevo });
    }
    if (!obr.abierto) return falla(route, 'cafe:obrador');
    if (obr.sinMejoras && ['cafe_hornear_pilar', 'cafe_obrador_mejorar', 'cafe_mostrador'].includes(rpc)) return json(route, { code: 'PGRST202', message: 'no existe' }, 404);
    if (rpc === 'cafe_obrador_mejorar') {
      const sig = siguienteMejora(body.mejora, obr[body.mejora]);
      if (!MEJORAS_OBRADOR[body.mejora] || !sig) return falla(route, 'cafe:obrador_mejora');
      if (c.nivel < sig.nivel) return falla(route, 'cafe:obrador_nivel');
      const cobrado = body.mejora === 'vitrina' ? cobrar() : null;
      if (c.granos < sig.precio) return falla(route, 'cafe:granos');
      c.granos -= sig.precio;
      obr[body.mejora] = sig.grado;
      return json(route, { cafe: vista(), obrador: obradorJson(), cobrado });
    }
    if (rpc === 'cafe_mostrador') {
      if (!diaValido(body.dia)) return falla(route, 'cafe:dia');
      const cobrado = cobrar();
      return json(route, { cobrado, cafe: vista(), obrador: obradorJson() });
    }
    if (rpc === 'cafe_masa_reposar') {
      if (recetaObrador('pan').nivel > c.nivel) return falla(route, 'cafe:receta');
      if (body.amasado !== 1 && body.amasado !== 2) return falla(route, 'cafe:mimo');
      if (obr.masa) return falla(route, 'cafe:masa');
      // En las jornadas de prueba, lista en la jornada siguiente; aquí, con `masaLista`, ya lista (para no esperar a mañana)
      obr.masa = { amasado: body.amasado, lista: Boolean(obr.masaLista), puesta: clientes?.hoy ?? null };
      return json(route, { obrador: obradorJson() });
    }
    if (rpc === 'cafe_hornear' || rpc === 'cafe_hornear_pilar') {
      const pilar = rpc === 'cafe_hornear_pilar';
      if (pilar && maestriaDe(obr.buenas[body.receta] ?? 0) < 3) return falla(route, 'cafe:maestria');
      if (pilar) body.mimo = [2, 2];
      const r = recetaObrador(body.receta);
      if (!r || !HORNABLES.includes(r.id) || r.nivel > c.nivel) return falla(route, 'cafe:receta');
      if (!Array.isArray(body.mimo) || body.mimo.length !== 2 || body.mimo.some((m) => m !== 1 && m !== 2)) return falla(route, 'cafe:mimo');
      if (obr.hornadas >= TOPE_HORNADAS) return falla(route, 'cafe:hornadas');
      if (r.id === 'pan') {
        if (!obr.masa?.lista) return falla(route, 'cafe:masa');
        body.mimo = [obr.masa.amasado, body.mimo[1]];
      }
      const b = bandejaLibre(obradorJson());
      if (!b) return falla(route, 'cafe:horno');
      const estrellas = estrellasHornada(body.mimo);
      const piezas = piezasDe(r.id, estrellas, obr.sinMejoras ? 0 : (obr.buenas[r.id] ?? 0));
      if (r.id === 'pan') obr.masa = null;
      obr.horneando.push({ bandeja: b, receta: r.id, piezas, estrellas, metida: Date.now() });
      obr.hornadas += 1;
      if (estrellas >= 2) obr.buenas[r.id] = (obr.buenas[r.id] ?? 0) + 1;
      if (b > 1) obr.dadoHorno += 1;
      if (pilar) obr.dadoPilar += 1;
      return json(route, { obrador: obradorJson(), dado: { bandeja: b, estrellas, piezas, mimo: body.mimo, pilar } });
    }
    if (rpc === 'cafe_sacar_hornada') {
      const h = obr.horneando.find((x) => x.bandeja === body.bandeja);
      if (!h) return falla(route, 'cafe:bandeja');
      if (Date.now() < h.metida + Math.max(0, segundosDe(h.receta) - 5) * 1000) return falla(route, 'cafe:pronto');
      const hueco = capacidad() - enVitrina(obr);
      if (hueco <= 0) return falla(route, 'cafe:vitrina');
      const mete = Math.min(hueco, h.piezas);
      obr.piezas[h.receta] = (obr.piezas[h.receta] ?? 0) + mete;
      h.piezas -= mete;
      if (h.piezas <= 0) obr.horneando = obr.horneando.filter((x) => x !== h);
      return json(route, { obrador: obradorJson(), dado: { receta: h.receta, sacadas: mete, quedan: h.piezas, estrellas: h.estrellas } });
    }
    // cafe_servir_comida
    if (!diaValido(body.dia)) return falla(route, 'cafe:dia');
    if (!dias[body.dia]?.servidos[body.cliente]) return falla(route, 'cafe:cliente');
    const t = pideComida(body.dia, body.cliente);
    const r = recetaObrador(body.receta);
    const q = quiereComida(body.dia, body.cliente);
    const exc = body.cliente === dias[body.dia].clientes;
    if (!t || !r || !abiertas().includes(r.id) || r.tipo !== t || (exc && r.id !== q)) return falla(route, 'cafe:comida');
    const fav = !exc && q != null && r.id === q;
    if (!(obr.piezas[r.id] > 0)) return falla(route, 'cafe:agotado');
    const k = `${body.dia}:${body.cliente}`;
    if (obr.ventas[k]) return falla(route, 'cafe:servido');
    obr.ventas[k] = r.id;
    obr.piezas[r.id] -= 1;
    obr.vendidas += 1;
    const esp = especialidadHoy();
    const precio = obr.sinMejoras ? r.precio : precioMesa(r.id, { especialidad: esp, buenas: obr.buenas[r.id] ?? 0, excentrico: exc, favorito: fav ? r.id : null });
    const hitos = obr.sinMejoras ? [] : darHitos();
    c.granos = Math.min(100000, c.granos + precio);
    return json(route, { cafe: vista(), obrador: obradorJson(), dado: { granos: precio, receta: r.id, especialidad: r.id === esp, maestria: maestriaDe(obr.buenas[r.id] ?? 0) >= 2, excentrico: exc, favorito: fav, hitos } });
  }
  return c;
}
