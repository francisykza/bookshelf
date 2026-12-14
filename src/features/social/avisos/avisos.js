// 1.169 · Los avisos del ordenador (docs/qa/comunidad-amigos.md, bloque 4; Francisco, 28-11-2026: «que donde está ahora de los amigos
// sea para notificaciones de regalos o mensajes»; decidido el mismo día: regalos, post-its, dibujos, recomendaciones, propuestas
// de leer juntos y llaves, sin chat libre). Reglas puras, sin React ni servidor: de lo que ya devuelven el piso (regalos por
// abrir), el tablón (lo recibido) y Amigos (lo que te ha llegado), una sola lista de lo que te espera. Un aviso dura lo que dura
// lo pendiente: el regalo, hasta abrirlo; el post-it o el dibujo, hasta leerlo en tu tablón; la recomendación, hasta verla; la
// propuesta, hasta responderla; la llave, mientras sigue viva. Cada uno lleva a su sitio (`destino`).

/** Adónde lleva cada aviso: tu piso (el regalo envuelto), tu tablón (Recibidas) o la Comunidad (Amigos). */
// 1.183 · «Quiere ser tu amigo» (quien te ha añadido y tú aún no; docs/qa/app-intuitiva.md §5), también a Amigos
// 1.229 · «Te ha devuelto … restaurado»: el libro que mandaste al taller de un amigo, de vuelta en tu café (su carta y su franja dorada)
export const DESTINOS = { regalo: 'piso', postit: 'tablon', dibujo: 'tablon', recomendacion: 'amigos', juntos: 'amigos', llave: 'amigos', amigo: 'amigos', restaurado: 'cafe', porRestaurar: 'taller', mudanza: 'mudanza' };

/** El botón de cada aviso. */
export const BOTONES = { piso: 'Abrirlo en tu piso', tablon: 'Verlo en tu tablón', amigos: 'Verlo en Amigos', cafe: 'Verlo en tu café', taller: 'Restaurarlo en tu taller', mudanza: 'Contestar' };

const quien = (x) => x?.alias || 'Alguien';
const fecha = (v) => {
  const t = Date.parse(v ?? '');
  return Number.isFinite(t) ? t : 0;
};

/** Lo que dice un aviso, en una frase (sin el nombre, que va aparte en negrita). */
export function fraseDe(a) {
  switch (a.tipo) {
    case 'regalo':
      return 'te ha dejado un regalo envuelto en tu piso.';
    case 'postit':
      return 'te ha dejado un post-it en tu tablón.';
    case 'dibujo':
      return 'te ha dejado un dibujo en tu tablón.';
    case 'recomendacion':
      return a.titulo ? `te recomienda «${a.titulo}».` : 'te recomienda un libro.';
    case 'juntos':
      return a.titulo ? `te propone leer «${a.titulo}» a la vez.` : 'te propone leer un libro a la vez.';
    case 'llave':
      return 'te ha dado la llave de su edificio.';
    case 'mudanza':
      return 'quiere vivir en tu edificio.';
    case 'amigo':
      return 'quiere ser tu amigo.';
    case 'porRestaurar':
      return a.titulo ? `te ha mandado «${a.titulo}» para que se lo restaures.` : 'te ha mandado un libro para que se lo restaures.';
    case 'restaurado':
      return a.titulo ? `te ha devuelto «${a.titulo}» restaurado en su taller.` : 'te ha devuelto un libro restaurado en su taller.';
    default:
      return '';
  }
}

/**
 * La lista de avisos, lo más reciente primero (lo que no trae fecha, como las llaves y las propuestas, va delante: suele ser lo
 * más importante y no caduca solo). Cada fuente puede faltar (null): sin su migración, o si no se ha podido pedir.
 */
// 1.230 · Cada aviso lleva también `t`, la hora a la que se dejó (0 si no se sabe), para decirla («Hoy, 18:42»); `cuando` sigue
// siendo solo el orden. Y `quitados`: los que has quitado de la lista en este aparato (por su `id`), que no vuelven.
export function avisosDe({ regalos = null, recibidas = null, amigos = null, ahoraNo = null, restaurados = null, porRestaurar = null, quitados = null } = {}) {
  const lista = [];
  // El libro de un amigo en el banco de tu taller, hasta que lo restauras (lleva directo al taller)
  if (porRestaurar) {
    const a = porRestaurar.amigo ?? {};
    lista.push({ id: `porRestaurar:${porRestaurar.id}`, tipo: 'porRestaurar', de: a.de ?? null, alias: quien(a), avatar_id: a.avatar_id ?? null, titulo: porRestaurar.titulo ?? '', cuando: Infinity, t: fecha(porRestaurar.creado) });
  }
  // Hasta verlo en tu café (al cerrar su carta queda visto)
  for (const r of restaurados ?? []) {
    if (r.visto) continue;
    lista.push({ id: `restaurado:${r.id}`, tipo: 'restaurado', de: r.por ?? null, alias: quien(r), avatar_id: r.avatar_id ?? null, titulo: r.titulo ?? '', cuando: fecha(r.hecho), t: fecha(r.hecho) });
  }
  for (const r of regalos ?? []) {
    lista.push({ id: `regalo:${r.id}`, tipo: 'regalo', de: r.de ?? null, alias: quien(r), avatar_id: r.avatar_id ?? null, cuando: fecha(r.creado), t: fecha(r.creado) });
  }
  for (const n of recibidas ?? []) {
    if (n.read_at || n.withdrawn_at) continue;
    const tipo = n.dibujo ? 'dibujo' : 'postit';
    lista.push({ id: `${tipo}:${n.id}`, tipo, de: n.sender_id ?? null, alias: quien(n), avatar_id: null, cuando: fecha(n.created_at), t: fecha(n.created_at) });
  }
  if (amigos) {
    // Quien te ha añadido, mientras no le contestes (ni le digas «Ahora no» en este dispositivo); espera respuesta, como las
    // llaves y las propuestas: va delante
    for (const p of amigos.solicitudes ?? []) {
      if (!p?.user_id || ahoraNo?.has(p.user_id)) continue;
      lista.push({ id: `amigo:${p.user_id}`, tipo: 'amigo', de: p.user_id, alias: quien(p), avatar_id: p.avatar_id ?? null, cuando: Infinity, t: fecha(p.desde) });
    }
    // 1.250 · Quien te pide una puerta: se contesta ahí mismo (la hoja de HojaMudanza.jsx), sin ir a ningún sitio
    for (const m of amigos.mudanza?.recibidas ?? []) {
      lista.push({ id: `mudanza:${m.id}`, tipo: 'mudanza', de: m.de ?? null, alias: quien(m), avatar_id: m.avatar_id ?? null, peticion: m, cuando: Infinity, t: fecha(m.creada) });
    }
    for (const k of amigos.llaves ?? []) {
      lista.push({ id: `llave:${k.codigo}`, tipo: 'llave', de: k.de ?? null, alias: quien(k), avatar_id: k.avatar_id ?? null, cuando: Infinity, t: fecha(k.creada) });
    }
    for (const j of amigos.juntos ?? []) {
      if (j.estado !== 'invitada' || j.propuse) continue;
      lista.push({ id: `juntos:${j.id}`, tipo: 'juntos', de: j.con ?? null, alias: quien(j), avatar_id: j.avatar_id ?? null, titulo: j.titulo ?? '', cuando: Infinity, t: fecha(j.creada) });
    }
    for (const r of amigos.recomendaciones ?? []) {
      if (r.vista) continue;
      lista.push({ id: `recomendacion:${r.id}`, tipo: 'recomendacion', de: r.de ?? null, alias: quien(r), avatar_id: r.avatar_id ?? null, titulo: r.titulo ?? '', cuando: fecha(r.creada), t: fecha(r.creada) });
    }
  }
  return lista
    .filter((a) => !quitados?.has(a.id))
    .map((a) => ({ ...a, destino: DESTINOS[a.tipo] }))
    .sort((x, y) => y.cuando - x.cuando);
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
const inicioDia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** 1.230 · La hora a la que llegó un aviso: «Hoy, 18:42», «Ayer, 9:05», «3 dic, 18:42» (y el año si no es este); nada sin fecha. */
export function horaDe(t, ahora = Date.now()) {
  if (!Number.isFinite(t) || t <= 0) return '';
  const d = new Date(t);
  const hoy = new Date(ahora);
  const hora = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  const dias = Math.round((inicioDia(hoy) - inicioDia(d)) / 86400000);
  if (dias <= 0) return `Hoy, ${hora}`;
  if (dias === 1) return `Ayer, ${hora}`;
  const año = d.getFullYear() === hoy.getFullYear() ? '' : ` ${d.getFullYear()}`;
  return `${d.getDate()} ${MESES[d.getMonth()]}${año}, ${hora}`;
}

/** «Hace un rato», «ayer», «el 3 de noviembre»… (nada si no hay fecha). */
export function cuandoDe(t, ahora = Date.now()) {
  if (!Number.isFinite(t) || t <= 0) return '';
  const min = Math.round((ahora - t) / 60000);
  if (min < 60) return 'hace un rato';
  if (min < 60 * 24) {
    const h = Math.round(min / 60);
    return h === 1 ? 'hace una hora' : `hace ${h} horas`;
  }
  const dias = Math.floor(min / (60 * 24));
  if (dias === 1) return 'ayer';
  if (dias < 7) return `hace ${dias} días`;
  return `el ${new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}`;
}

/** «1 aviso nuevo» / «3 avisos nuevos». */
export const cuantosDe = (n) => (n === 1 ? '1 nuevo' : `${n} nuevos`);
