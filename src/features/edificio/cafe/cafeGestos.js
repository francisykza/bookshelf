// El café-librería del bajo · preparar en la barra (Francisco, 12-11-2026: «quiero que el proceso de hacer el cafe sea
// divertido y adictivo, y que cada paso se sienta unico, tanto por los movimientos que haga el usuario como por los objetos
// que tenga que ver»). La receta no cambia (bebida, grano u hoja, leche y toque; las mismas que el servidor); cambia cómo se
// hace: cada etapa tiene su objeto y su gesto.
// - Bebida: tocar la cafetera o la tetera.
// - Grano: el tarro y la manivela del molinillo (dos vueltas). Hoja: el tarro y la cuchara hasta el colador.
// - Extracción: apisonar (deslizar hacia abajo) y bajar la palanca y mantenerla. Infusión: levantar la tetera y mantenerla,
//   y subir y bajar el colador.
// - Leche: inclinar la jarra bajo el vapor y mantenerla, y servirla con pulso (un trazo hacia abajo; ondulado, sale una hoja).
// - Toque: agitar el bote de canela o dibujar un hilo de miel.
// Bloque 4a (1.122), una receta nueva por nivel con su gesto y su objeto (Francisco, 12-11-2026):
// - Chocolate (nivel 2): el cacao se elige en su tarro; en el cazo de cobre, remover con el molinillo de madera (círculos
//   amplios, tres vueltas: se espesa) y servir inclinando el cazo sobre la taza (deslizar a la izquierda y mantener).
// - Nata montada (nivel 3): batir girando las varillas en el bol (vueltas pequeñas y seguidas, hasta que hace picos).
// Bloque 4b (1.123), con su gesto y su objeto (Francisco, 12-11-2026):
// - Vainilla (nivel 4): en la tabla, rascar la vaina con la punta del cuchillo, de arriba abajo, tres trazos (cada uno se
//   vuelve a armar subiendo el dedo o soltándolo); las semillas negras caen en la taza.
// - Café con hielo (nivel 5): se muele y se extrae como el café; después, en la coctelera con hielo, agitar de lado a lado
//   con vaivenes amplios (diez, el hielo suena). La leche, fría: sin vapor, solo servirla.
// Bloque 6c (1.129), la sala de catas (Francisco, 13-11-2026):
// - Chai con especias (nivel 8): las especias en el mortero, cuatro golpes secos (cada toque es un golpe); después, la tetera
//   y el colador, como el té.
// - Café brûlée (nivel 8, un toque): el soplete en zigzag sobre el azúcar sin soltar hasta que se dora (seis pasadas).
// 1.130, el libro (Francisco, 14-11-2026: «especial mimo de detalle, sonido, atractivo visual y mecanicas»), en la tabla
// extraíble de la estantería: sacar el lomo (tirar hacia ti); para regalar, cortar el papel de estraza (deslizar hacia abajo,
// se rasga), doblarlo (dos pasadas de lado) y atarlo con el cordel (una vuelta y media: sale el lazo); para leerlo aquí,
// abrirlo (la tapa a la izquierda) y meter el marcapáginas (hacia abajo); para llevar, abrir la bolsa (un toque), meterlo
// (hacia abajo) y doblar el borde (a la derecha); y siempre, el sello del café (apretar y mantener).
// Reglas: ningún gesto falla ni tiene tiempo límite; lo hecho no se pierde al soltar; los gestos no cambian las estrellas
// (solo cuenta la receta); con movimiento reducido o con el teclado, cada gesto se hace de una vez (`completar`).
// Aquí, solo cuentas (sin React ni Three): los reconocedores reciben puntos en píxeles y dan el progreso y la postura.

import { ajusteDe } from './cafeMejoras';

export const ETAPAS = ['bebida', 'grano', 'extraer', 'leche', 'toque'];

/** El nombre corto de una etapa (en la fila de arriba del cuadro), según la bebida. */
export function nombreEtapa(id, receta = {}) {
  const te = receta.bebida === 'te' || receta.bebida === 'chai';
  const choco = receta.bebida === 'chocolate';
  const frio = receta.bebida === 'frio';
  return { bebida: 'Bebida', grano: receta.bebida === 'chai' ? 'Especias' : te ? 'Hoja' : choco ? 'Cacao' : 'Grano', extraer: te ? 'Reposar' : choco ? 'Remover' : frio ? 'Agitar' : 'Extraer', leche: 'Leche', toque: 'Toque' }[id] ?? id;
}

/** Qué se elige en cada etapa (la extracción no tiene elección: sale de la bebida). */
export const ELIGE = { bebida: 'bebida', grano: 'grano', extraer: null, leche: 'leche', toque: 'toque' };

/** Los gestos de una etapa, en orden, para la receta elegida hasta ahí. */
export function gestosDe(etapa, receta = {}) {
  // El chai: las especias en el mortero y, después, como el té
  const te = receta.bebida === 'te' || receta.bebida === 'chai';
  if (receta.bebida === 'chai' && etapa === 'grano') return ['mortero'];
  // El chocolate: el cacao va directo al cazo (se elige el tarro y ya); lo suyo es remover y servir
  if (receta.bebida === 'chocolate') {
    if (etapa === 'grano') return [];
    if (etapa === 'extraer') return ['molinillo', 'cazo'];
  }
  const frio = receta.bebida === 'frio';
  if (etapa === 'grano') return [te ? 'cuchara' : 'manivela'];
  // El café con hielo: después de extraer, a la coctelera
  if (etapa === 'extraer') return te ? ['tetera', 'colador'] : frio ? ['apisonar', 'palanca', 'coctelera'] : ['apisonar', 'palanca'];
  // La leche del café con hielo va fría: sin vapor
  if (etapa === 'leche') return receta.leche && receta.leche !== 'sin' ? (frio ? ['verter'] : ['vapor', 'verter']) : [];
  if (etapa === 'toque') return { canela: ['agitar'], miel: ['hilo'], nata: ['batir'], vainilla: ['rascar'], brulee: ['soplete'] }[receta.toque] ?? [];
  return [];
}

/** Lo que dice el cuadro para cada gesto: la orden, la ayuda y el botón de un toque (movimiento reducido). */
export const GESTOS = {
  manivela: { orden: 'Gira la manivela del molinillo', ayuda: 'Dale vueltas, hacia el lado que quieras.', atajo: 'Moler', pista: 'giro' },
  apisonar: { orden: 'Apisona el café', ayuda: 'Desliza el prensador hacia abajo, con firmeza.', atajo: 'Apisonar', pista: 'abajo' },
  palanca: { orden: 'Baja la palanca y mantenla', ayuda: 'Mantenla abajo y suelta en la zona dorada.', atajo: 'Extraer', pista: 'abajo-mantener' },
  cuchara: { orden: 'Lleva una cucharada al colador', ayuda: 'Arrastra la cuchara del tarro hasta la taza.', atajo: 'Echar las hojas', pista: 'derecha' },
  tetera: { orden: 'Levanta la tetera y vierte', ayuda: 'Desliza hacia arriba, mantén y suelta en la zona dorada.', atajo: 'Verter el agua', pista: 'arriba-mantener' },
  colador: { orden: 'Sube y baja el colador', ayuda: 'Un par de veces, para que el té suelte su color.', atajo: 'Infusionar', pista: 'vaiven-vertical' },
  vapor: { orden: 'Inclina la jarra bajo el vapor', ayuda: 'Desliza hacia un lado, mantén y suelta en la zona dorada.', atajo: 'Cremar la leche', pista: 'lado-mantener' },
  verter: { orden: 'Sirve la leche con pulso', ayuda: 'Un trazo hacia abajo; suelta en la zona dorada. Recto, un corazón; ondulado, una hoja.', atajo: 'Servir la leche', pista: 'trazo' },
  agitar: { orden: 'Agita la canela sobre la taza', ayuda: 'Sacude de lado a lado.', atajo: 'Espolvorear', pista: 'vaiven' },
  hilo: { orden: 'Dibuja un hilo de miel', ayuda: 'Pasa el dedo por encima de la taza, como quieras.', atajo: 'Echar la miel', pista: 'dibujo' },
  molinillo: { orden: 'Remueve el chocolate con el molinillo', ayuda: 'Círculos amplios dentro del cazo: dos vueltas y se espesa.', atajo: 'Remover', pista: 'remover' },
  cazo: { orden: 'Inclina el cazo sobre la taza', ayuda: 'Desliza hacia la izquierda, mantén y suelta en la zona dorada.', atajo: 'Servir el chocolate', pista: 'izquierda-mantener' },
  batir: { orden: 'Bate la nata girando las varillas', ayuda: 'Vueltas pequeñas y seguidas, hasta que haga picos.', atajo: 'Montar la nata', pista: 'batir' },
  rascar: { orden: 'Rasca la vaina de vainilla', ayuda: 'Pasa el cuchillo a lo largo de la vaina, de arriba abajo: dos trazos.', atajo: 'Rascar la vaina', pista: 'rascar' },
  coctelera: { orden: 'Agita la coctelera con hielo', ayuda: 'De lado a lado, con brío, hasta que el hielo cante.', atajo: 'Agitar', pista: 'coctelera' },
  // Bloque 6c (1.129): el chai y el brûlée
  mortero: { orden: 'Machaca las especias en el mortero', ayuda: 'Tres golpes secos: toca el mortero cada vez.', atajo: 'Machacar', pista: 'golpes' },
  soplete: { orden: 'Dora el azúcar con el soplete', ayuda: 'En zigzag, de lado a lado, sin soltar hasta que se dore.', atajo: 'Dorar el azúcar', pista: 'zigzag' },
  // 1.130: el libro, en la estantería y en su tabla
  sacar: { orden: 'Tira del lomo hacia ti', ayuda: 'Desliza hacia abajo y sale de la balda.', atajo: 'Sacarlo', pista: 'tirar-lomo' },
  papel: { orden: 'Corta un trozo de papel de estraza', ayuda: 'Desliza hacia abajo para desenrollarlo; al final, se rasga.', atajo: 'Cortar el papel', pista: 'desenrollar' },
  doblar: { orden: 'Dobla el papel sobre el libro', ayuda: 'Un lado y luego el otro: dos pasadas de lado a lado.', atajo: 'Doblar el papel', pista: 'solapas' },
  cordel: { orden: 'Átalo con el cordel', ayuda: 'Una vuelta y media alrededor del libro, y sale el lazo.', atajo: 'Atar el cordel', pista: 'lazo' },
  abrir: { orden: 'Ábrelo por la primera página', ayuda: 'Pasa la tapa hacia la izquierda.', atajo: 'Abrirlo', pista: 'izquierda' },
  marca: { orden: 'Mete el marcapáginas', ayuda: 'Desliza hacia abajo, entre las páginas.', atajo: 'Poner el marcapáginas', pista: 'marcapaginas' },
  bolsa: { orden: 'Abre una bolsa de papel', ayuda: 'Un toque en la bolsa: se abre de un soplido.', atajo: 'Abrir la bolsa', pista: 'toque' },
  meter: { orden: 'Mete el libro en la bolsa', ayuda: 'Desliza hacia abajo, despacio.', atajo: 'Meterlo', pista: 'meter' },
  pliegue: { orden: 'Dobla el borde de la bolsa', ayuda: 'Desliza hacia la derecha.', atajo: 'Doblar el borde', pista: 'derecha-recta' },
  sello: { orden: 'Pon el sello del café', ayuda: 'Aprieta, mantén y suelta en la zona dorada.', atajo: 'Sellar', pista: 'mantener' },
  // Bloque 6b (1.127): en el tostador del sótano, no en la barra
  tambor: { orden: 'Tira del asa de la trampilla y mantén', ayuda: 'Hacia ti (hacia abajo) y sin soltar, mientras caen los granos al enfriador.', atajo: 'Abrir la trampilla', pista: 'tirar' },
};

/** Tiempos de los gestos que se mantienen (lo mantenido se suma: soltar no pierde nada). */
export const MANTENER_MS = { palanca: 1600, tetera: 1600, vapor: 1600, cazo: 1600, tambor: 1600, sello: 1200 };
/**
 * 1.247 · La Zona Dorada (Francisco, 13-12-2026): el tramo del progreso en el que conviene soltar. Soltar dentro acaba el gesto
 * ahí; si es a la primera (sin haberlo soltado antes a medias), además queda «al punto» (`punto`), con su propina. Soltar antes
 * o pasarse no pierde nada: se sigue, o se acaba, como siempre.
 */
export const ZONAS = { palanca: [0.7, 0.9], tetera: [0.7, 0.9], vapor: [0.7, 0.9], cazo: [0.7, 0.9], verter: [0.75, 0.92], sello: [0.65, 0.9] };
/** 1.248: la zona de un gesto, más ancha con el Espumador de Latón (crece desde su centro, sin llegar nunca al final). */
export function zonaDe(tipo, equipo = null) {
  const z = ZONAS[tipo];
  if (!z) return null;
  const { ancho } = ajusteDe(tipo, equipo);
  if (ancho === 1) return z;
  const centro = (z[0] + z[1]) / 2;
  const medio = ((z[1] - z[0]) / 2) * ancho;
  return [centro - medio, Math.min(0.98, centro + medio)];
}
/**
 * Vueltas de la manivela, vaivenes y trazos (en píxeles a 390 px de ancho; se escalan con la pantalla). 1.247: los que se
 * repetían, más cortos (cada paso, de 2 a 3 segundos).
 */
export const MEDIDAS = {
  vueltas: 1.5,
  radioMin: 18,
  /** El molinillo remueve en círculos amplios (más radio, dos vueltas); las varillas, en vueltas pequeñas (tres). */
  vueltasMolinillo: 2,
  radioMolinillo: 34,
  vueltasBatir: 3,
  radioBatir: 10,
  cazo: 70,
  apisonar: 70,
  palanca: 100,
  cuchara: 140,
  tetera: 80,
  vaivenColador: 22,
  vecesColador: 3,
  vapor: 70,
  verter: 150,
  ondaVerter: 10,
  ondasHoja: 3,
  vaivenAgitar: 20,
  vecesAgitar: 4,
  /** La coctelera: vaivenes mucho más amplios que la canela, y más. */
  vaivenCoctelera: 46,
  vecesCoctelera: 5,
  /** La vainilla: dos trazos hacia abajo de este largo; se vuelve a armar subiendo esto o soltando. */
  rascar: 60,
  rearmeRascar: 24,
  trazosRascar: 2,
  hilo: 200,
  /** El mortero: golpes (toques) para machacar las especias. */
  golpesMortero: 3,
  /** El soplete: pasadas de lado a lado sin soltar. */
  vaivenSoplete: 22,
  vecesSoplete: 4,
  /** El asa de la trampilla del tambor: tanto hacia abajo para abrirla del todo. */
  tambor: 90,
  // 1.130, el libro: los recorridos (a 390 px de ancho), las solapas y las vueltas del cordel
  sacar: 70,
  papel: 100,
  doblar: 60,
  pliegues: 2,
  vueltasCordel: 1.5,
  radioCordel: 24,
  abrir: 80,
  marca: 70,
  meter: 80,
  pliegue: 60,
};

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** La postura de cada objeto al empezar su gesto. */
function poseInicial(tipo) {
  return {
    manivela: { angulo: 0, molido: 0 },
    apisonar: { bajada: 0 },
    palanca: { bajada: 0, extraido: 0 },
    cuchara: { t: 0 },
    tetera: { alzada: 0, lleno: 0 },
    colador: { altura: 0, inmersiones: 0 },
    vapor: { inclina: 0, espuma: 0 },
    verter: { vertido: 0, x: 0, ondas: 0, arte: null },
    agitar: { x: 0, golpes: 0 },
    hilo: { puntos: [] },
    molinillo: { angulo: 0, espeso: 0 },
    cazo: { inclina: 0, servido: 0 },
    batir: { angulo: 0, montada: 0 },
    rascar: { t: 0, raspados: 0 },
    coctelera: { x: 0, agitado: 0, golpes: 0 },
    tambor: { abierta: 0, caido: 0 },
    mortero: { maza: 0, golpes: 0 },
    soplete: { x: 0, dorado: 0, llama: false },
    sacar: { fuera: 0 },
    papel: { papel: 0, rasgado: false },
    doblar: { pliegues: 0 },
    cordel: { angulo: 0, atado: 0 },
    abrir: { abierto: 0 },
    marca: { dentro: 0 },
    bolsa: { abierta: 0 },
    meter: { dentro: 0 },
    pliegue: { doblado: 0 },
    sello: { baja: 0, presion: 0, sellado: false },
  }[tipo];
}
/** Con `bajoDedo`, desde qué distancia al eje (en metros de la escena) cuenta el giro (el puño está a 0,125). */
const RADIO_ESCENA = 0.035;
/** Los gestos que giran alrededor de un centro: cuántas vueltas y desde qué distancia cuenta. */
const GIROS = { manivela: ['vueltas', 'radioMin', 'molido'], molinillo: ['vueltasMolinillo', 'radioMolinillo', 'espeso'], batir: ['vueltasBatir', 'radioBatir', 'montada'], cordel: ['vueltasCordel', 'radioCordel', 'atado'] };

/** Cuenta vaivenes en un eje: un cambio de sentido cuenta si el recorrido desde el último extremo pasa de `amplitud`. */
function vaiven(amplitud) {
  let dir = 0;
  let extremo = null;
  let veces = 0;
  return {
    empezar(v) {
      dir = 0;
      extremo = v;
    },
    /** Devuelve true si este punto ha sido un cambio de sentido. */
    mover(v) {
      if (extremo == null) extremo = v;
      if (dir === 0) {
        if (Math.abs(v - extremo) >= amplitud) {
          dir = Math.sign(v - extremo);
          extremo = v;
        }
        return false;
      }
      if ((v - extremo) * dir > 0) {
        extremo = v;
        return false;
      }
      if (Math.abs(v - extremo) >= amplitud) {
        dir = -dir;
        extremo = v;
        veces += 1;
        return true;
      }
      return false;
    },
    get veces() {
      return veces;
    },
  };
}

/**
 * Un gesto de la barra. `escala`: ancho de la pantalla / 390 (las distancias crecen con ella); `centro`: dónde está el
 * objeto en la pantalla (la manivela gira a su alrededor; la miel se dibuja sobre la taza). Cada llamada devuelve el
 * estado nuevo: { progreso (0 a 1), hecho, pose, pulsado, eventos (para los sonidos) }.
 * 1.139, `bajoDedo(x, y)`: si se da, un giro se mide sobre la propia pieza 3D ({ angulo, radio } en la escena, o null) en vez
 * de alrededor de `centro` en la pantalla, y la pieza queda bajo el dedo. Lo usa la manivela: alrededor de un punto de la
 * pantalla, si el dedo tocaba antes de que la cámara llegase, se medía alrededor de un sitio equivocado y casi no avanzaba.
 */
export function crearGesto(tipo, { escala = 1, centro = null, bajoDedo = null, equipo = null } = {}) {
  const e = Math.max(0.6, escala);
  const M = MEDIDAS;
  // 1.248: con las mejoras del local, la zona más ancha y menos vueltas, vaivenes o espera (lo que se ve acaba igual de hecho)
  const { menos } = ajusteDe(tipo, equipo);
  const zona = zonaDe(tipo, equipo);
  const enZona = (p) => Boolean(zona) && p >= zona[0] && p <= zona[1];
  const veces = (n) => Math.max(1, Math.round(n * menos));
  let progreso = 0;
  let hecho = false;
  let pose = poseInicial(tipo);
  let pulsado = false;
  let x0 = 0;
  let y0 = 0;
  let ultimo = null;
  let base = 0;
  let ang = 0;
  let total = 0;
  let clics = 0;
  let largo = 0;
  let tAntes = 0;
  const c = centro ?? { x: 0, y: 0 };
  const vv = vaiven((tipo === 'colador' ? M.vaivenColador : tipo === 'verter' ? M.ondaVerter : tipo === 'coctelera' ? M.vaivenCoctelera : tipo === 'soplete' ? M.vaivenSoplete : M.vaivenAgitar) * e * menos);
  // La vainilla: dónde empezó el trazo, si está armado y lo más abajo que ha llegado
  let armado = true;
  let yTrazo = 0;
  let yArriba = 0;
  let trazos = 0;
  // 1.247: al punto (soltado en la Zona Dorada a la primera) y si ya se soltó a medias
  let punto = false;
  let aMedias = false;

  const estado = (eventos = []) => ({ tipo, progreso, hecho, pose, pulsado, punto, eventos });
  /** Al pasar a la Zona Dorada, un aviso (la barra brilla y suena una nota). */
  const avisarZona = (antes, eventos) => {
    if (!aMedias && !enZona(antes) && enZona(progreso)) eventos.push('zona');
  };
  const acabar = (eventos) => {
    if (hecho) return;
    hecho = true;
    progreso = 1;
    eventos.push('hecho');
  };

  return {
    tipo,
    get estado() {
      return estado();
    },
    abajo(x, y, t = 0) {
      if (hecho) return estado();
      pulsado = true;
      x0 = x;
      y0 = y;
      ultimo = { x, y };
      base = progreso;
      tAntes = t;
      ang = Math.atan2(y - c.y, x - c.x);
      if (bajoDedo && GIROS[tipo]) {
        const b = bajoDedo(x, y);
        if (b) {
          ang = b.angulo;
          // La pieza salta bajo el dedo (girarla así no cuenta vueltas)
          if (b.radio >= RADIO_ESCENA) pose = { ...pose, angulo: pose.angulo + wrap(b.angulo - pose.angulo) };
        }
      }
      vv.empezar(tipo === 'colador' ? y : x);
      armado = true;
      yTrazo = y;
      yArriba = y;
      const eventos = ['toca'];
      // El mortero: cada toque es un golpe de la maza
      if (tipo === 'mortero') {
        const golpes = pose.golpes + 1;
        pose = { maza: 1, golpes };
        progreso = clamp(golpes / M.golpesMortero);
        eventos.push('machaca');
        if (golpes >= M.golpesMortero) acabar(eventos);
      }
      // El soplete: se enciende al apretar y se apaga al soltar
      if (tipo === 'soplete') {
        pose = { ...pose, llama: true };
        eventos.push('chispa');
      }
      if (tipo === 'hilo') pose = { puntos: [...pose.puntos, [clamp((x - c.x) / (110 * e), -1, 1), clamp((y - c.y) / (110 * e), -1, 1)]].slice(-48) };
      // 1.130: la bolsa se abre de un toque; el sello baja al apretar
      if (tipo === 'bolsa') {
        pose = { abierta: 1 };
        eventos.push('bolsa');
        acabar(eventos);
      }
      if (tipo === 'sello') {
        pose = { ...pose, baja: 1 };
        eventos.push('selloBaja');
      }
      return estado(eventos);
    },
    mover(x, y, t = 0) {
      if (!pulsado || hecho) return estado();
      const eventos = [];
      const dx = x - x0;
      const dy = y - y0;
      const b = GIROS[tipo] && bajoDedo ? bajoDedo(x, y) : null;
      if (GIROS[tipo]) {
        const [kV, kR, kP] = GIROS[tipo];
        if (b ? b.radio >= RADIO_ESCENA : !bajoDedo && Math.hypot(x - c.x, y - c.y) >= M[kR] * e) {
          const a = b ? b.angulo : Math.atan2(y - c.y, x - c.x);
          const d = wrap(a - ang);
          ang = a;
          total += Math.abs(d);
          progreso = clamp(total / (M[kV] * menos * 2 * Math.PI));
          pose = { angulo: pose.angulo + d, [kP]: progreso };
          // El sonido de cada uno: el clic de la manivela, el chocolate que se arrastra en el cazo, el batido de las varillas
          const paso = tipo === 'batir' ? Math.PI / 2 : Math.PI / 4;
          const n = Math.floor(total / paso);
          if (n > clics) {
            clics = n;
            eventos.push({ manivela: 'clic', molinillo: 'remueve', batir: 'bate', cordel: 'cordel' }[tipo]);
          }
          if (progreso >= 1) {
            if (tipo === 'cordel') eventos.push('lazo');
            acabar(eventos);
          }
        } else if (b) ang = b.angulo;
        else if (!bajoDedo) ang = Math.atan2(y - c.y, x - c.x);
      } else if (tipo === 'apisonar') {
        const b = clamp(dy / (M.apisonar * e));
        progreso = Math.max(progreso, b);
        pose = { bajada: b };
        if (b >= 1) {
          eventos.push('golpe');
          acabar(eventos);
        }
      } else if (tipo === 'palanca') {
        const b = clamp(dy / (M.palanca * e));
        if (b >= 0.85 && pose.bajada < 0.85) eventos.push('abajo');
        pose = { ...pose, bajada: b };
      } else if (tipo === 'tambor') {
        // Tirar del asa hacia ti: la trampilla se abre; abierta del todo, caen los granos mientras la mantienes
        const b = clamp(dy / (M.tambor * e));
        if (b >= 0.85 && pose.abierta < 0.85) eventos.push('abre');
        pose = { ...pose, abierta: b };
      } else if (tipo === 'cuchara') {
        const tt = clamp(dx / (M.cuchara * e));
        pose = { t: tt };
        progreso = Math.max(progreso, tt);
        if (tt >= 0.9) {
          pose = { t: 1 };
          eventos.push('hojas');
          acabar(eventos);
        }
      } else if (tipo === 'tetera') {
        const al = clamp(-dy / (M.tetera * e));
        pose = { ...pose, alzada: al };
      } else if (tipo === 'colador') {
        if (vv.mover(y)) {
          eventos.push('plop');
          progreso = clamp(vv.veces / veces(M.vecesColador));
          if (progreso >= 1) acabar(eventos);
        }
        pose = { altura: clamp(-dy / (60 * e), -1, 1), inmersiones: progreso * M.vecesColador };
      } else if (tipo === 'vapor') {
        pose = { ...pose, inclina: clamp(dx / (M.vapor * e), -1, 1) };
      } else if (tipo === 'cazo') {
        pose = { ...pose, inclina: clamp(-dx / (M.cazo * e)) };
      } else if (tipo === 'verter') {
        if (vv.mover(x)) eventos.push('onda');
        const antesV = progreso;
        progreso = Math.max(progreso, clamp(base + Math.max(0, dy) / (M.verter * e)));
        avisarZona(antesV, eventos);
        pose = { vertido: progreso, x: clamp(dx / (50 * e), -1, 1), ondas: vv.veces, arte: null };
        if (progreso >= 1) {
          pose = { ...pose, arte: vv.veces >= M.ondasHoja ? 'hoja' : 'corazon' };
          acabar(eventos);
        }
      } else if (tipo === 'agitar') {
        if (vv.mover(x)) {
          eventos.push('sacudida');
          progreso = clamp(vv.veces / veces(M.vecesAgitar));
          if (progreso >= 1) acabar(eventos);
        }
        pose = { x: clamp(dx / (40 * e), -1, 1), golpes: progreso * M.vecesAgitar };
      } else if (tipo === 'rascar') {
        // Cada trazo de arriba abajo cuenta una vez; subir el dedo (o soltarlo) lo vuelve a armar
        if (armado) {
          const tt = clamp((y - yTrazo) / (M.rascar * e));
          pose = { t: tt, raspados: trazos };
          progreso = Math.max(progreso, clamp((trazos + tt) / M.trazosRascar));
          if (tt >= 1) {
            trazos += 1;
            armado = false;
            yArriba = y;
            eventos.push('raspa');
            pose = { t: 1, raspados: trazos };
            progreso = clamp(trazos / M.trazosRascar);
            if (trazos >= M.trazosRascar) acabar(eventos);
          }
        } else {
          yArriba = Math.max(yArriba, y);
          if (yArriba - y >= M.rearmeRascar * e) {
            armado = true;
            yTrazo = y;
            pose = { t: 0, raspados: trazos };
          }
        }
      } else if (tipo === 'coctelera') {
        if (vv.mover(x)) {
          eventos.push('hielo');
          progreso = clamp(vv.veces / veces(M.vecesCoctelera));
          if (progreso >= 1) acabar(eventos);
        }
        pose = { x: clamp(dx / (60 * e), -1, 1), agitado: progreso, golpes: vv.veces };
      } else if (tipo === 'soplete') {
        // Solo dora mientras está encendido (pulsado): cada pasada de lado a lado, un poco más
        if (vv.mover(x)) {
          progreso = clamp(vv.veces / M.vecesSoplete);
          if (progreso >= 1) acabar(eventos);
        }
        pose = { x: clamp(dx / (40 * e), -1, 1), dorado: progreso, llama: !hecho };
      } else if (tipo === 'sacar' || tipo === 'marca' || tipo === 'meter') {
        // Tirar del lomo, meter el marcapáginas o el libro en la bolsa: hacia abajo; al llegar, hecho
        const k = { sacar: 'fuera', marca: 'dentro', meter: 'dentro' }[tipo];
        const b = clamp(dy / (M[tipo] * e));
        progreso = Math.max(progreso, b);
        pose = { [k]: b };
        if (b >= 1) {
          eventos.push(tipo);
          acabar(eventos);
        }
      } else if (tipo === 'papel') {
        // El papel se desenrolla y lo desenrollado se queda (como la leche); al final, se rasga
        const antes = Math.floor(progreso * 4);
        progreso = Math.max(progreso, clamp(base + Math.max(0, dy) / (M.papel * e)));
        if (Math.floor(progreso * 4) > antes && progreso < 1) eventos.push('kraft');
        pose = { papel: progreso, rasgado: false };
        if (progreso >= 1) {
          pose = { papel: 1, rasgado: true };
          eventos.push('rasga');
          acabar(eventos);
        }
      } else if (tipo === 'doblar') {
        // Cada pasada de lado (de este largo, hacia donde sea) dobla una solapa; seguir sin soltar cuenta la siguiente
        const hechos = Math.floor(pose.pliegues);
        const t = clamp(Math.abs(x - x0) / (M.doblar * e));
        if (t >= 1) {
          x0 = x;
          eventos.push('pliegue');
          pose = { pliegues: hechos + 1 };
          progreso = clamp((hechos + 1) / M.pliegues);
          if (hechos + 1 >= M.pliegues) acabar(eventos);
        } else pose = { pliegues: hechos + t * 0.9 };
      } else if (tipo === 'abrir') {
        const b = clamp(-dx / (M.abrir * e));
        progreso = Math.max(progreso, b);
        pose = { abierto: b };
        if (b >= 1) {
          eventos.push('paginas');
          acabar(eventos);
        }
      } else if (tipo === 'pliegue') {
        const b = clamp(dx / (M.pliegue * e));
        progreso = Math.max(progreso, b);
        pose = { doblado: b };
        if (b >= 1) {
          eventos.push('pliegue');
          acabar(eventos);
        }
      } else if (tipo === 'hilo') {
        const d = Math.hypot(x - ultimo.x, y - ultimo.y);
        if (d >= 4 * e) {
          const antes = Math.floor(largo / (60 * e));
          largo += d;
          progreso = clamp(largo / (M.hilo * e));
          pose = { puntos: [...pose.puntos, [clamp((x - c.x) / (110 * e), -1, 1), clamp((y - c.y) / (110 * e), -1, 1)]].slice(-48) };
          if (Math.floor(largo / (60 * e)) > antes) eventos.push('hilo');
          if (progreso >= 1) acabar(eventos);
        }
      }
      ultimo = { x, y };
      tAntes = Math.max(tAntes, t);
      return estado(eventos);
    },
    /** Mientras se mantiene pulsado (cada cuadro): la palanca, la tetera y el vapor suman tiempo. */
    paso(t) {
      const dt = Math.max(0, Math.min(100, t - tAntes));
      tAntes = t;
      if (!pulsado || hecho || !MANTENER_MS[tipo]) return estado();
      const eventos = [];
      const listo = tipo === 'sello' ? true : tipo === 'palanca' ? pose.bajada >= 0.85 : tipo === 'tambor' ? pose.abierta >= 0.85 : tipo === 'tetera' ? pose.alzada >= 0.6 : tipo === 'cazo' ? pose.inclina >= 0.6 : Math.abs(pose.inclina) >= 0.5;
      if (listo) {
        const antes = progreso;
        // 1.248: la Tetera de Cobre vierte más deprisa hasta la Zona Dorada; dentro, al ritmo de siempre (si no, duraría menos)
        const falta = menos < 1 && zona ? Math.max(0, zona[0] - progreso) * MANTENER_MS[tipo] * menos : 0;
        const deprisa = Math.min(dt, falta);
        progreso = clamp(progreso + (deprisa / menos + (dt - deprisa)) / MANTENER_MS[tipo]);
        const k = { palanca: 'extraido', tetera: 'lleno', vapor: 'espuma', cazo: 'servido', tambor: 'caido', sello: 'presion' }[tipo];
        pose = { ...pose, [k]: progreso };
        avisarZona(antes, eventos);
        if (progreso >= 1) {
          if (tipo === 'sello') {
            pose = { ...pose, sellado: true };
            eventos.push('sello');
          }
          acabar(eventos);
        }
      }
      return estado(eventos);
    },
    arriba() {
      const soltado = pulsado;
      pulsado = false;
      const eventos = [];
      // 1.247: soltar en la Zona Dorada acaba el gesto; a la primera, al punto
      if (soltado && !hecho && enZona(progreso)) {
        punto = !aMedias;
        if (punto) eventos.push('punto');
        if (tipo === 'sello') {
          pose = { ...pose, presion: 1, sellado: true };
          eventos.push('sello');
        } else if (tipo === 'verter') pose = { ...pose, vertido: 1, arte: vv.veces >= M.ondasHoja ? 'hoja' : 'corazon' };
        else pose = { ...pose, [{ palanca: 'extraido', tetera: 'lleno', vapor: 'espuma', cazo: 'servido' }[tipo]]: 1 };
        acabar(eventos);
      } else if (soltado && !hecho && progreso > 0) aMedias = true;
      // Lo que se mueve con el dedo vuelve a su sitio; lo hecho se queda
      if (tipo === 'apisonar') pose = { bajada: hecho ? 1 : 0 };
      else if (tipo === 'palanca') pose = { ...pose, bajada: 0 };
      else if (tipo === 'tambor') pose = { ...pose, abierta: 0 };
      else if (tipo === 'cuchara' && !hecho) pose = { t: 0 };
      else if (tipo === 'tetera') pose = { ...pose, alzada: 0 };
      else if (tipo === 'colador') pose = { ...pose, altura: 0 };
      else if (tipo === 'vapor' || tipo === 'cazo') pose = { ...pose, inclina: 0 };
      else if (tipo === 'verter') pose = { ...pose, x: 0 };
      else if (tipo === 'agitar' || tipo === 'coctelera') pose = { ...pose, x: 0 };
      else if (tipo === 'rascar') pose = { ...pose, t: hecho ? 1 : 0 };
      else if (tipo === 'mortero') pose = { ...pose, maza: 0 };
      else if (tipo === 'soplete') pose = { ...pose, x: 0, llama: false };
      // 1.130: lo que se mueve con el dedo vuelve si no se terminó; el papel desenrollado y las solapas dobladas, no
      else if (tipo === 'sacar' && !hecho) pose = { fuera: 0 };
      else if ((tipo === 'marca' || tipo === 'meter') && !hecho) pose = { dentro: 0 };
      else if (tipo === 'abrir' && !hecho) pose = { abierto: 0 };
      else if (tipo === 'pliegue' && !hecho) pose = { doblado: 0 };
      else if (tipo === 'doblar' && !hecho) pose = { pliegues: Math.floor(pose.pliegues) };
      else if (tipo === 'sello') pose = { ...pose, baja: 0 };
      return estado(eventos);
    },
    /** De una vez (movimiento reducido, teclado): el gesto acabado, con su resultado más sencillo. */
    completar() {
      const eventos = [];
      pulsado = false;
      // De un toque también queda al punto: quien reduce el movimiento no cobra menos
      if (!hecho && zona) {
        punto = true;
        eventos.push('punto');
      }
      pose = {
        manivela: { angulo: M.vueltas * 2 * Math.PI, molido: 1 },
        apisonar: { bajada: 1 },
        palanca: { bajada: 0, extraido: 1 },
        cuchara: { t: 1 },
        tetera: { alzada: 0, lleno: 1 },
        colador: { altura: 0, inmersiones: M.vecesColador },
        vapor: { inclina: 0, espuma: 1 },
        verter: { vertido: 1, x: 0, ondas: 0, arte: 'corazon' },
        agitar: { x: 0, golpes: M.vecesAgitar },
        hilo: { puntos: pose.puntos?.length ? pose.puntos : ESPIRAL },
        molinillo: { angulo: M.vueltasMolinillo * 2 * Math.PI, espeso: 1 },
        cazo: { inclina: 0, servido: 1 },
        batir: { angulo: M.vueltasBatir * 2 * Math.PI, montada: 1 },
        rascar: { t: 1, raspados: M.trazosRascar },
        coctelera: { x: 0, agitado: 1, golpes: M.vecesCoctelera },
        tambor: { abierta: 0, caido: 1 },
        mortero: { maza: 0, golpes: M.golpesMortero },
        soplete: { x: 0, dorado: 1, llama: false },
        sacar: { fuera: 1 },
        papel: { papel: 1, rasgado: true },
        doblar: { pliegues: M.pliegues },
        cordel: { angulo: Math.PI * 3, atado: 1 },
        abrir: { abierto: 1 },
        marca: { dentro: 1 },
        bolsa: { abierta: 1 },
        meter: { dentro: 1 },
        pliegue: { doblado: 1 },
        sello: { baja: 0, presion: 1, sellado: true },
      }[tipo];
      acabar(eventos);
      return estado(eventos);
    },
  };
}

/** El hilo de miel por defecto (de una vez): una espiral pequeña. */
const ESPIRAL = Array.from({ length: 24 }, (_, k) => {
  const a = k * 0.55;
  const r = 0.15 + k * 0.028;
  return [Math.round(Math.cos(a) * r * 100) / 100, Math.round(Math.sin(a) * r * 100) / 100];
});

/**
 * Lo que se ve en la barra con lo hecho hasta ahora (para la escena): cuánto lleva la taza y de qué, la espuma, el dibujo de
 * la leche, la canela y la miel. `hechos`: { gesto: pose final }; `actual`: el gesto en curso y su postura.
 */
/** El dibujo de la leche: el de verdad al acabar; mientras se sirve, el que va saliendo (con el mismo criterio), de arriba abajo. */
function arteDe(v) {
  if (!v) return { arte: null };
  if (v.arte) return { arte: v.arte };
  if ((v.vertido ?? 0) <= 0.5) return { arte: null };
  return { arte: (v.ondas ?? 0) >= MEDIDAS.ondasHoja ? 'hoja' : 'corazon', arteParcial: ((v.vertido ?? 0) - 0.5) * 2 };
}
export function vistaTaza(receta = {}, hechos = {}, actual = null) {
  const pose = (g) => (actual?.tipo === g ? actual.pose : hechos[g]) ?? null;
  const te = receta.bebida === 'te' || receta.bebida === 'chai';
  const chai = receta.bebida === 'chai';
  const conLeche = receta.leche && receta.leche !== 'sin';
  const base = conLeche ? 0.55 : 0.85;
  const choco = receta.bebida === 'chocolate';
  const frio = receta.bebida === 'frio';
  const primero = te ? (pose('tetera')?.lleno ?? 0) : choco ? (pose('cazo')?.servido ?? 0) : (pose('palanca')?.extraido ?? 0);
  const leche = conLeche ? (pose('verter')?.vertido ?? 0) : 0;
  // El té coge color con cada inmersión del colador
  const color = te ? clamp(0.35 + (pose('colador')?.inmersiones ?? 0) / MEDIDAS.vecesColador) : 1;
  return {
    lleno: clamp(primero * base + leche * (1 - base)),
    leche: conLeche ? clamp(leche) : 0,
    color,
    crema: !te && !choco && !frio && primero > 0.4,
    // El café con hielo: los cubitos aparecen en la taza al acabar de agitar
    hielo: frio ? (hechos.coctelera ? 1 : 0) : 0,
    // Las semillas de vainilla, según los trazos
    vainilla: receta.toque === 'vainilla' ? clamp((pose('rascar')?.raspados ?? 0) / MEDIDAS.trazosRascar) : 0,
    // La nata, que crece en picos según se bate y se posa en la taza al acabar
    nata: receta.toque === 'nata' ? (hechos.batir ? 1 : 0) : 0,
    espeso: choco ? (pose('molinillo')?.espeso ?? 0) : 0,
    ...(frio ? { arte: null } : arteDe(pose('verter'))),
    canela: clamp((pose('agitar')?.golpes ?? 0) / MEDIDAS.vecesAgitar),
    miel: pose('hilo')?.puntos ?? [],
    hojas: chai ? (pose('mortero')?.golpes ?? 0) >= MEDIDAS.golpesMortero : te && (pose('cuchara')?.t ?? 0) >= 1,
    // Bloque 6c: el chai tiene su color (más cobrizo) y el brûlée, su costra de azúcar, que se dora con el soplete
    chai,
    especias: chai ? clamp((pose('mortero')?.golpes ?? 0) / MEDIDAS.golpesMortero) : 0,
    brulee: receta.toque === 'brulee' && pose('soplete') ? 1 : 0,
    dorado: receta.toque === 'brulee' ? (pose('soplete')?.dorado ?? 0) : 0,
  };
}

/**
 * Las ayudas visuales (Francisco, 12-11-2026: «para que la gente no se líe a causa del pixel art»): una «!» de píxel sobre lo
 * siguiente que hay que tocar. 'auto': en los niveles 1 y 2 siempre y, después, si alguien se queda parado; 'siempre'; 'nunca'.
 * Al elegir, sobre todas las opciones de esa parte (nunca delata cuál es la buena).
 */
/** Dónde va la notita del cómo: a un lado de la pista si cabe (148 de ancho a 50 del centro), y si no, debajo. */
const NOTA = { ancho: 148, aparte: 50, margen: 8 };
export function ladoNota(x, ancho) {
  const hueco = NOTA.aparte + NOTA.ancho + NOTA.margen;
  if (x + hueco <= ancho) return 'der';
  if (x - hueco >= 0) return 'izq';
  return 'abajo';
}
export const AYUDA_NIVELES = 2;
export const AYUDA_PARADO_MS = 6000;
export function verAyuda(ayudas, nivel, parado) {
  if (ayudas === 'nunca') return false;
  if (ayudas === 'siempre') return true;
  return (nivel ?? 1) <= AYUDA_NIVELES || Boolean(parado);
}
