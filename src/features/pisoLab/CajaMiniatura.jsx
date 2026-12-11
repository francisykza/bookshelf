// 1.172 · La caja de cartón de cada pieza de miniatura (docs/qa/miniaturas-cola.md §7). Francisco, 29-11-2026: «Me gustaría que
// todo el proceso de las miniaturas sea más artesanal, que puedas abrir una caja de cartón con la pieza dentro y se coloque en el
// expositor o donde la tengas» y, al ver la primera versión, «la caja querría que se viese físicamente en 3D no como una imagen
// plana». La caja es un objeto 3D de tu piso (caja3d.js, en el suelo junto a la puerta; paquetesMiniatura.js recuerda cuáles has
// abierto). Al tocarla (o «Abrirlo» en el aviso de Libo), la cámara baja hasta ella y se abre ahí mismo con el dedo sobre la
// escena, cada paso con su gesto, su objeto y su sonido (cajaSfx.js): el cúter por la cinta, las dos solapas, la viruta y el
// paquete de papel de seda, del que sale la pieza flotando. Aquí solo va lo de encima: la banda con lo que es, la «!» de lo
// siguiente, qué hacer en cada paso y la hoja de instrucciones. Al colocarla, la pieza vuela hasta donde la tienes (la miniatura
// colocada o, si no, tu vitrina) y encaja: la miniatura cambia delante de ti, sin volver a montar la habitación. Un toque sin
// arrastrar (o Intro) hace cada paso solo; con movimiento reducido, todo es directo.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, FilterBar } from '../../components/ui';
import { useAtras } from '../../hooks/useAtras';
import { CATALOG, REVESTIMIENTOS } from '../edificio/catalog';
import { COLA, PIEZAS_MINIATURA, colaDe, idMiniatura, plumasDe } from '../edificio/miniatura';

/** 1.244 · De dónde viene el paquete de una pieza: del taller de Olmo (con Plumas) o, la serie de socio, de LiboPremium+. */
const deDonde = (cola) => (cola.socio ? 'De LiboPremium+, tu serie de socio' : 'Del taller de Olmo');
import { pasoDe } from '../edificio/paquetesMiniatura';
import { renderThumb } from '../edificio/render';
import { claseDeBulto } from './bultos';
import { sonarCaja } from './cajaSfx';
import { CajaEnvuelta } from './CajaEnvuelta';
import { muestraPared } from './revestimientos';
import './caja-miniatura.css';

const MARGEN = 30;
const ARRIBA = 76;
const ABAJO = 180; // Libo y su moneda, en la esquina de abajo, y la barra del piso
const reducido = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/** Lo que dice cada paso. */
const PASO = {
  cerrada: 'La caja, junto a la puerta…',
  cinta: 'Desliza el cúter por la cinta',
  solapas: 'Abre las dos solapas',
  viruta: 'Aparta la viruta con el dedo',
  sacar: 'Saca el paquete: tira hacia arriba',
  sacando: 'Con cuidado…',
  pieza: '',
  // 1.220 · La caja grande, con varios paquetes
  dentro: 'Toca el que quieras abrir',
};

/**
 * 1.193 · Lo que dice cada paso en un pedido del almacén (la misma caja de cartón) y en el regalo de un vecino (papel de regalo:
 * se tira de la cinta y se rasga el papel; dentro, papel de seda).
 */
const PASO_DE = {
  pedido: { ...PASO, sacar: 'Saca tu pedido: tira hacia arriba' },
  regalo: {
    ...PASO,
    cerrada: 'El regalo, junto a la puerta…',
    cinta: 'Tira de la cinta: desliza el dedo por ella',
    solapas: 'Rasga el papel: abre las dos solapas',
    viruta: 'Aparta el papel de seda con el dedo',
    sacar: 'Saca el regalo: tira hacia arriba',
  },
  // 1.201 · El premio de una obra (la miniatura única): envuelto como un regalo
  premio: {
    ...PASO,
    cerrada: 'Tu premio, junto a la puerta…',
    cinta: 'Tira de la cinta: desliza el dedo por ella',
    solapas: 'Rasga el papel: abre las dos solapas',
    viruta: 'Aparta el papel de seda con el dedo',
    sacar: 'Saca tu premio: tira hacia arriba',
  },
  // 1.218 · El regalo de la hucha a mitad de camino: una pared nueva, en un rollo de papel pintado
  pared: {
    ...PASO,
    cerrada: 'El regalo de tu hucha, junto a la puerta…',
    cinta: 'Tira de la cinta: desliza el dedo por ella',
    solapas: 'Rasga el papel: abre las dos solapas',
    viruta: 'Aparta el papel de seda con el dedo',
    sacar: 'Saca el rollo: tira hacia arriba',
  },
  // 1.219 · La mesita o la estantería que trae una obra (no se venden)
  obra: {
    ...PASO,
    cerrada: 'El regalo de tu obra, junto a la puerta…',
    cinta: 'Tira de la cinta: desliza el dedo por ella',
    solapas: 'Rasga el papel: abre las dos solapas',
    viruta: 'Aparta el papel de seda con el dedo',
    sacar: 'Saca el regalo: tira hacia arriba',
  },
};
/** Las cajas son de cuatro clases: la pieza de una miniatura (sin `tipo`), un pedido del almacén, el regalo de un vecino y el premio de una obra. */
/** Un mueble entero, más pequeño que una pieza al salir (un puf, a 0,4, tapaba la caja y media pantalla). */
const LADO_MUEBLE = 0.26;
const esMiniaturaCaja = (c) => !c?.tipo || c.tipo === 'miniatura';
const temaDe = (c) => (c?.tipo === 'regalo' || c?.tipo === 'premio' || c?.tipo === 'pared' || c?.tipo === 'obra' ? 'regalo' : 'carton');
const nombrePared = (id) => REVESTIMIENTOS.find((r) => r.id === id)?.nombre ?? 'Una pared nueva';
const nombreMueble = (id) => CATALOG.find((c) => c.id === id)?.nombre ?? 'Un mueble';

/** Dibujo con píxeles enteros, para una <img> nítida. */
const urlDe = (lienzo) => {
  try {
    return lienzo.toDataURL();
  } catch {
    return null;
  }
};

/**
 * La caja abierta a mano en la escena 3D: lo que va encima. `onColocar(uid)`, `onCerrar`; `destinoDe(caja, uid)`: dónde se va a
 * colocar (con `opciones` si hay que elegir expositor; `uid`, el elegido, o null para el de siempre).
 */
function AbrirCaja({ apiRef, caja, quedan, destinoDe, primeraDeTodas, todas = false, deVarios = false, onColocar, onCerrar }) {
  const [etapa, setEtapa] = useState(deVarios ? 'sacando' : 'cerrada');
  // 1.192 · El expositor elegido en la hoja (null: el que propone, el primero)
  const [uid, setUid] = useState(null);
  const destino = destinoDe(caja, uid);
  const avisoRef = useRef(null);
  const capaRef = useRef(null);
  const cola = colaDe(caja.id) ?? COLA[0];
  const antes = idMiniatura(caja.fase - 1, caja.serie);
  const modelo = useMemo(() => {
    try {
      return urlDe(renderThumb(caja.id, 0, 56, null, 22));
    } catch {
      return null;
    }
  }, [caja.id]);

  // La cámara baja hasta la caja y empieza; la «!» sigue a lo siguiente que hay que tocar
  useEffect(() => {
    const api = apiRef.current;
    let vivo = true;
    if (deVarios) api?.caja?.sacarBulto(caja.id, { id: caja.id, antes, destino }, { onEtapa: (e) => vivo && setEtapa(e) });
    else api?.caja?.abrir({ id: caja.id, antes, destino, tema: 'carton' }, { onEtapa: (e) => vivo && setEtapa(e), onSonido: (nombre, dato) => sonarCaja(nombre, dato) });
    const poner = () => {
      const el = avisoRef.current;
      if (!el) return;
      const p = apiRef.current?.caja?.aviso();
      const r = apiRef.current?.canvas?.getBoundingClientRect?.();
      el.hidden = !p || !r;
      if (p && r) el.style.transform = `translate(${Math.round(r.left + p.x)}px, ${Math.round(r.top + p.y - 10)}px)`;
    };
    api?.onFrame(poner, 'caja-mesa');
    return () => {
      vivo = false;
      api?.onFrame(null, 'caja-mesa');
    };
    // Una vez por caja
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enEscena = (e) => {
    const r = apiRef.current?.canvas?.getBoundingClientRect?.() ?? { left: 0, top: 0 };
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const alBajar = (e) => {
    capaRef.current?.setPointerCapture?.(e.pointerId);
    apiRef.current?.caja?.gesto('down', ...enEscena(e));
  };
  const alMover = (e) => apiRef.current?.caja?.gesto('move', ...enEscena(e));
  const alSoltar = (e) => apiRef.current?.caja?.gesto('up', ...enEscena(e));
  const alTeclado = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    apiRef.current?.caja?.auto();
  };

  useAtras(true, onCerrar);
  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [onCerrar]);

  const paso = pasoDe(caja.id);
  const acabada = caja.fase >= PIEZAS_MINIATURA;
  // 1.195 · Se eligen en cualquier orden: la última es la que acaba todas (`todas`, de quien la abre)
  const ultima = acabada && todas;
  const boton = destino ? (destino.donde === 'sitio' ? 'Montarla en su sitio' : destino.donde === 'peana' ? 'Montarla en su peana' : `Ponerla en ${destino.nombre}`) : 'Colocarla en Decorar';
  // 1.192 · Con dos o más expositores y ninguno elegido para esta miniatura, se elige aquí (Francisco: «Cada una en uno»)
  const opciones = destino?.opciones ?? null;
  const elegir = (nuevo) => {
    const n = Number(nuevo);
    if (n === destino?.uid) return;
    setUid(n);
    apiRef.current?.caja?.destino?.(destinoDe(caja, n));
  };
  const nota = destino
    ? destino.donde === 'sitio'
      ? 'Encaja en tu miniatura, ahí donde la tienes.'
      : destino.donde === 'peana'
        ? caja.fase === 1
          ? `Viene en ${cola.expositor}: se monta en su peana de la galería.`
          : `Encaja en tu ${cola.nombre}, en su peana de la galería.`
      : opciones
        ? caja.fase === 1
          ? 'Las seis piezas irán al mismo expositor.'
          : `Tu ${cola.nombre} entera irá a ese expositor.`
        : `Va a su balda, en ${destino.nombre}.`
    : primeraDeTodas
      ? 'La caja traía también una vitrina de cristal para enseñarlas: están las dos en tu balda de Decorar.'
      : cola.especial
        ? `Viene en ${cola.expositor}: lo tienes en tu balda de Decorar para ponerlo en el suelo.`
        : 'La tienes en tu balda de Decorar: ponla encima de una mesa o coloca una vitrina.';
  const manos = etapa === 'cinta' || etapa === 'solapas' || etapa === 'viruta' || etapa === 'sacar';
  return (
    <section className="caja-mini__capa" role="dialog" aria-modal="true" aria-label={cola.socio ? 'Un paquete de tu serie de socio' : 'Un paquete del taller de Olmo'} data-etapa={etapa} data-escape-local="open">
      <header className="caja-mini__banda">
        <img src={cola.socio ? '/assets/premium/corona-plus.webp' : '/assets/libo/plumas-48.webp'} alt="" width={28} height={28} />
        <div>
          <p className="caja-mini__de">{deDonde(cola)} · {quedan > 1 ? `${quedan} paquetes` : 'un paquete'}</p>
          <p className="caja-mini__para">{cola.nombre.charAt(0).toUpperCase() + cola.nombre.slice(1)}</p>
        </div>
        <button type="button" className="caja-mini__x" onClick={onCerrar} aria-label="Cerrar (la caja te espera junto a la puerta)">
          ×
        </button>
      </header>
      <div
        ref={capaRef}
        className="caja-mini__toque"
        tabIndex={0}
        role="application"
        aria-label={etapa === 'pieza' ? 'La caja, abierta' : `La caja. ${PASO[etapa]} (o pulsa Intro)`}
        data-manos={manos ? 'si' : 'no'}
        onPointerDown={alBajar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
        onKeyDown={alTeclado}
      />
      <span ref={avisoRef} className="caja-mini__exclamacion" aria-hidden="true" hidden />
      {etapa !== 'pieza' ? (
        <p className="caja-mini__paso" role="status">
          {PASO[etapa]}
        </p>
      ) : (
        <div className="caja-mini__pie">
          <div className="caja-mini__ficha" role="status">
            <div className="caja-mini__hoja" aria-hidden="true">
              {modelo && <img src={modelo} alt="" width={56} height={56} />}
              <span>
                Paso {caja.fase}/{PIEZAS_MINIATURA}
              </span>
            </div>
            <div className="caja-mini__texto">
              <p className="caja-mini__num">
                Pieza {caja.fase} de {PIEZAS_MINIATURA}
              </p>
              <h2>{paso}</h2>
              <p>
                {acabada ? `Con ella, tu ${cola.nombre} queda ${cola.acabada}.${ultima ? ' Ya tienes todas las miniaturas.' : ''} ` : ''}
                {nota}
              </p>
            </div>
          </div>
          {opciones && (
            <div className="caja-mini__elige">
              <p id="caja-mini-elige">¿Dónde la enseñas?</p>
              <FilterBar
                rol="radio"
                reparto
                etiqueta="¿Dónde la enseñas?"
                opciones={opciones.map((o) => ({ id: String(o.uid), etiqueta: o.nombre.charAt(0).toUpperCase() + o.nombre.slice(1) }))}
                valor={String(destino.uid)}
                onCambiar={elegir}
              />
            </div>
          )}
          <button type="button" className="px-btn caja-mini__colocar" onClick={() => onColocar(destino?.uid ?? null)}>
            {boton}
          </button>
        </div>
      )}
    </section>
  );
}

/**
 * 1.193 · Un pedido del almacén o el regalo de un vecino, abierto a mano igual que la caja de una pieza (el mismo 3D y los mismos
 * gestos). Dentro, los muebles salen de uno en uno, cada uno con su hoja: «Colocarlo ahora» (a Decorar) o a la balda («Siguiente»
 * si quedan más; en el regalo, «Gracias»). Ya son tuyos desde que se pagaron o se regalaron: la caja es cómo los recibes.
 * `onAbierta(caja)`: ya ha salido lo de dentro (el regalo se da por abierto en el servidor); `onTerminar(decorar, mueble)`.
 * 1.219 · `cambiaPor(id)`: si puede ser tu estantería o tu mesita y cabe en su sitio, cuál ('estanteria' | 'mesita'): se cambia ahí mismo.
 */
function AbrirPaquete({ apiRef, caja, quedan, cambiaPor = null, deVarios = false, onAbierta, onTerminar, onCerrar }) {
  const [etapa, setEtapa] = useState(deVarios ? 'sacando' : 'cerrada');
  const [k, setK] = useState(0);
  const avisoRef = useRef(null);
  const capaRef = useRef(null);
  const regalo = caja.tipo === 'regalo';
  const premio = caja.tipo === 'premio';
  const pared = caja.tipo === 'pared';
  const obra = caja.tipo === 'obra';
  // 1.209 · El premio del calendario de visitas (la miniatura de la visita 28), no de una obra
  const deVisitas = premio && caja.origen === 'calendario';
  // 1.235 · El regalo de bienvenida de LiboPremium (un mueble), no un pedido del almacén
  const deSocio = caja.tipo === 'pedido' && caja.origen === 'socio';
  const muebles = regalo || obra ? [caja.mueble] : pared ? [`pared:${caja.pared}`] : caja.muebles;
  const id = muebles[Math.min(k, muebles.length - 1)];
  const modelo = useMemo(() => {
    if (pared) return muestraPared(caja.pared, caja.tono ?? [226, 204, 178], 56);
    try {
      // 1.214 · El ramito es pequeño (va encima de un mueble): se encuadra más de cerca para que se vea
      return urlDe(renderThumb(id, 0, 56, regalo ? (caja.acabado ?? null) : null, String(id).startsWith('ramito-') ? 90 : 22));
    } catch {
      return null;
    }
  }, [id, regalo, pared, caja.pared, caja.tono, caja.acabado]);
  const avisada = useRef(false);

  useEffect(() => {
    const api = apiRef.current;
    let vivo = true;
    if (deVarios) api?.caja?.sacarBulto(caja.id, { id: muebles[0], lado: LADO_MUEBLE }, { onEtapa: (e) => vivo && setEtapa(e) });
    else api?.caja?.abrir({ id: muebles[0], antes: null, destino: null, tema: temaDe(caja), lado: LADO_MUEBLE }, { onEtapa: (e) => vivo && setEtapa(e), onSonido: (nombre, dato) => sonarCaja(nombre, dato) });
    const poner = () => {
      const el = avisoRef.current;
      if (!el) return;
      const p = apiRef.current?.caja?.aviso();
      const r = apiRef.current?.canvas?.getBoundingClientRect?.();
      el.hidden = !p || !r;
      if (p && r) el.style.transform = `translate(${Math.round(r.left + p.x)}px, ${Math.round(r.top + p.y - 10)}px)`;
    };
    api?.onFrame(poner, 'caja-mesa');
    return () => {
      vivo = false;
      api?.onFrame(null, 'caja-mesa');
    };
    // Una vez por caja
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (etapa !== 'pieza' || avisada.current) return;
    avisada.current = true;
    onAbierta?.(caja);
  }, [etapa, caja, onAbierta]);

  const enEscena = (e) => {
    const r = apiRef.current?.canvas?.getBoundingClientRect?.() ?? { left: 0, top: 0 };
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const alBajar = (e) => {
    capaRef.current?.setPointerCapture?.(e.pointerId);
    apiRef.current?.caja?.gesto('down', ...enEscena(e));
  };
  const alMover = (e) => apiRef.current?.caja?.gesto('move', ...enEscena(e));
  const alSoltar = (e) => apiRef.current?.caja?.gesto('up', ...enEscena(e));
  const alTeclado = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    apiRef.current?.caja?.auto();
  };
  // Con lo de dentro ya fuera, cerrar es dejarlo en la balda; antes, la caja vuelve a quedarse junto a la puerta
  const salir = () => (etapa === 'pieza' ? onTerminar(false) : onCerrar());
  useAtras(true, salir);
  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && salir();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  });

  const siguiente = () => {
    const n = k + 1;
    setK(n);
    apiRef.current?.caja?.mostrarPieza?.(muebles[n]);
    sonarCaja('pieza');
  };
  const pasos = PASO_DE[caja.tipo] ?? PASO;
  // Con un acabado (un regalo de un vecino), a Decorar: allí se elige esa copia
  const papel = pared || caja.acabado ? null : (cambiaPor?.(id) ?? null);
  const ultimo = k >= muebles.length - 1;
  // 1.220 · En la caja grande, con más paquetes dentro, guardarlo es pasar al siguiente
  const sigue = deVarios && quedan > 1;
  const manos = etapa === 'cinta' || etapa === 'solapas' || etapa === 'viruta' || etapa === 'sacar';
  const titulo = pared ? 'Un regalo de tu hucha' : obra ? 'El regalo de tu obra' : regalo ? `Un regalo de ${caja.alias}` : premio ? (deVisitas ? 'Tu premio de las visitas' : 'Tu premio de las obras') : deSocio ? 'Tu regalo de bienvenida' : 'Tu pedido del Almacén del Puerto';
  return (
    <section className="caja-mini__capa" role="dialog" aria-modal="true" aria-label={titulo} data-etapa={etapa} data-tipo={caja.tipo} data-escape-local="open">
      <header className="caja-mini__banda">
        {regalo || premio || pared || obra ? (
          <span className="caja-mini__envuelta" aria-hidden="true">
            <CajaEnvuelta />
          </span>
        ) : (
          <img src="/assets/libo/libocoin-48.webp" alt="" width={28} height={28} />
        )}
        <div>
          <p className="caja-mini__de">{pared ? 'Un regalo de tu hucha, a mitad de camino' : obra ? 'El regalo de tu obra' : regalo ? `Un regalo de ${caja.alias}` : premio ? (deVisitas ? 'El premio de tus 28 visitas' : 'El premio de tu obra') : deSocio ? 'El regalo de bienvenida de LiboPremium' : `Del Almacén del Puerto · ${quedan > 1 ? `${quedan} paquetes` : 'tu pedido'}`}</p>
          <p className="caja-mini__para">{pared ? (etapa === 'pieza' ? nombrePared(caja.pared) : 'Una pared nueva') : premio && etapa !== 'pieza' ? 'Una miniatura única' : obra && etapa !== 'pieza' ? 'Un mueble que no se vende' : etapa === 'pieza' || !regalo ? (muebles.length > 1 && etapa !== 'pieza' ? `${muebles.length} muebles` : nombreMueble(id)) : 'Una sorpresa'}</p>
        </div>
        <button type="button" className="caja-mini__x" onClick={salir} aria-label={etapa === 'pieza' ? 'Cerrar (lo de dentro, a tu balda de Decorar)' : 'Cerrar (la caja te espera junto a la puerta)'}>
          ×
        </button>
      </header>
      <div
        ref={capaRef}
        className="caja-mini__toque"
        tabIndex={0}
        role="application"
        aria-label={etapa === 'pieza' ? 'La caja, abierta' : `La caja. ${pasos[etapa]} (o pulsa Intro)`}
        data-manos={manos ? 'si' : 'no'}
        onPointerDown={alBajar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
        onKeyDown={alTeclado}
      />
      <span ref={avisoRef} className="caja-mini__exclamacion" aria-hidden="true" hidden />
      {etapa !== 'pieza' ? (
        <p className="caja-mini__paso" role="status">
          {pasos[etapa]}
        </p>
      ) : (
        <div className="caja-mini__pie">
          <div className="caja-mini__ficha" role="status">
            <div className="caja-mini__hoja" aria-hidden="true">
              {modelo && <img src={modelo} alt="" width={56} height={56} />}
            </div>
            <div className="caja-mini__texto">
              <p className="caja-mini__num">{pared ? 'Pared nueva · regalo de tu hucha' : obra ? 'No se vende · regalo de tu obra' : regalo ? `Un regalo de ${caja.alias}` : premio ? (deVisitas ? 'Miniatura única · el premio de tus visitas' : 'Miniatura única · el premio de tu obra') : deSocio ? 'De socio · tu regalo de bienvenida' : `Tu pedido · ${k + 1} de ${muebles.length}`}</p>
              <h2>{pared ? nombrePared(caja.pared) : nombreMueble(id)}</h2>
              <p>{pared ? 'No se vende en el almacén. Ya es tuya: ponla ahora o elígela cuando quieras en Decorar, en Paredes.' : premio ? 'Solo se gana con las obras. Ya es tuya: colócala ahora o déjala en tu balda de Decorar.' : papel ? `Puede ser tu ${papel === 'mesita' ? 'mesita, con tu libro encima' : 'estantería, con tus libros'}: va a su mismo sitio y la de ahora vuelve a tu balda. O cámbiala otro día en Decorar, en Esenciales.` : 'Ya es tuyo: colócalo ahora o déjalo en tu balda de Decorar.'}</p>
            </div>
          </div>
          {pared ? (
            <div className="caja-mini__botones">
              <Button variant="primary" className="caja-mini__colocar" onClick={() => onTerminar('poner')}>
                Ponerla ahora
              </Button>
              <Button variant="secondary" onClick={() => onTerminar(false)}>
                {sigue ? 'Siguiente' : 'Guardarla'}
              </Button>
            </div>
          ) : (
          <div className="caja-mini__botones">
            {papel ? (
              <Button variant="primary" className="caja-mini__colocar" onClick={() => onTerminar('cambiar', id)}>
                {papel === 'mesita' ? 'Cambiar mi mesita' : 'Cambiar mi estantería'}
              </Button>
            ) : (
              <Button variant="primary" className="caja-mini__colocar" onClick={() => onTerminar(true)}>
                {premio ? 'Colocarla ahora' : 'Colocarlo ahora'}
              </Button>
            )}
            {regalo ? (
              <Button variant="secondary" onClick={() => onTerminar(false)}>
                {sigue ? 'Siguiente' : 'Gracias'}
              </Button>
            ) : ultimo ? (
              <Button variant="secondary" onClick={() => onTerminar(false)}>
                {sigue ? 'Siguiente' : 'A la balda'}
              </Button>
            ) : (
              <Button variant="secondary" onClick={siguiente}>
                Siguiente
              </Button>
            )}
          </div>
          )}
        </div>
      )}
    </section>
  );
}

/** 1.220 · Qué es cada paquete, para la hoja de «Guardarlo todo». */
const contenido = (c) => {
  if (c.tipo === 'pared') return { nombre: nombrePared(c.pared), donde: 'En tus paredes, en Decorar' };
  if (c.tipo === 'pedido') return { nombre: c.muebles.map(nombreMueble).join(', '), donde: 'En tu balda de Decorar' };
  if (!esMiniaturaCaja(c)) return { nombre: nombreMueble(c.mueble), donde: c.alias ? `Regalo de ${c.alias}, en tu balda` : 'En tu balda de Decorar' };
  const cola = colaDe(c.id) ?? COLA[0];
  return { nombre: `${pasoDe(c.id)} (pieza ${c.fase})`, donde: `De ${cola.nombre}` };
};

/**
 * 1.220 · La caja grande (docs/qa/caja-grande.md; Francisco, 7-12-2026, «Sí, constrúyela»): con dos paquetes o más, una sola caja que
 * se abre una vez (la cinta y las solapas) y dentro asoman todos, cada uno con su envoltorio. Se toca el que se quiera y sale con su
 * hoja de siempre (`children`, mientras hay uno fuera); «Guardarlo todo» los saca seguidos y dice qué era cada uno. `ya`: se había
 * abierto antes y no se vuelve a cortar.
 */
function AbrirVarios({ apiRef, lista, tema, ya, onAbierta, onElegir, onTodo, onListo, onCerrar, children: hijos }) {
  const children = (Array.isArray(hijos) ? hijos.find(Boolean) : hijos) || null;
  const [etapa, setEtapa] = useState('cerrada');
  const [hecho, setHecho] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const avisoRef = useRef(null);
  const capaRef = useRef(null);
  const elegirRef = useRef(onElegir);
  useEffect(() => {
    elegirRef.current = onElegir;
  });
  useEffect(() => {
    const api = apiRef.current;
    let vivo = true;
    const onEtapa = (e) => {
      if (!vivo) return;
      setEtapa(e);
      if (e === 'dentro') onAbierta();
    };
    api?.caja?.abrirVarios(lista.map((c) => ({ id: c.id, clase: claseDeBulto(c) })), { tema, ya, onEtapa, onSonido: (nombre, dato) => sonarCaja(nombre, dato), onElegir: (id) => vivo && elegirRef.current(id) });
    api?.onFrame(() => {
      const el = avisoRef.current;
      if (!el) return;
      const p = apiRef.current?.caja?.aviso();
      const r = apiRef.current?.canvas?.getBoundingClientRect?.();
      el.hidden = !p || !r;
      if (p && r) el.style.transform = `translate(${Math.round(r.left + p.x)}px, ${Math.round(r.top + p.y - 10)}px)`;
    }, 'caja-varios');
    return () => {
      vivo = false;
      api?.onFrame(null, 'caja-varios');
    };
    // Una vez por caja
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const salir = () => {
    if (hecho) onListo();
    else if (!guardando) onCerrar();
  };
  useAtras(!children, salir);
  useEffect(() => {
    if (children) return undefined;
    const tecla = (e) => e.key === 'Escape' && salir();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  });
  if (children) return children;
  const gesto = (tipo) => (e) => {
    if (tipo === 'down') capaRef.current?.setPointerCapture?.(e.pointerId);
    const r = apiRef.current?.canvas?.getBoundingClientRect?.() ?? { left: 0, top: 0 };
    apiRef.current?.caja?.gesto(tipo, e.clientX - r.left, e.clientY - r.top);
  };
  const guardarTodo = async () => {
    setGuardando(true);
    const [res] = await Promise.all([onTodo(), apiRef.current?.caja?.sacarTodo()]);
    setHecho(res);
  };
  const n = lista.length;
  return (
    <section className="caja-mini__capa" role="dialog" aria-modal="true" aria-label="Tus paquetes" data-etapa={hecho ? 'pieza' : etapa} data-tipo="varios" data-escape-local="open">
      <header className="caja-mini__banda">
        <span className="caja-mini__envuelta" aria-hidden="true">
          <CajaEnvuelta />
        </span>
        <div>
          <p className="caja-mini__de">{hecho ? 'Ya está todo fuera' : n === 1 ? 'Queda un paquete' : `${n} paquetes en una caja`}</p>
          <p className="caja-mini__para">Tus paquetes</p>
        </div>
        <button type="button" className="caja-mini__x" onClick={salir} aria-label={hecho ? 'Cerrar' : 'Cerrar (la caja te espera junto a la puerta)'}>
          ×
        </button>
      </header>
      <div
        ref={capaRef}
        className="caja-mini__toque"
        tabIndex={0}
        role="application"
        aria-label={hecho ? 'La caja, vacía' : `La caja. ${PASO[etapa] ?? ''} (o pulsa Intro)`}
        data-manos={etapa === 'cinta' || etapa === 'solapas' || etapa === 'dentro' ? 'si' : 'no'}
        onPointerDown={gesto('down')}
        onPointerMove={gesto('move')}
        onPointerUp={gesto('up')}
        onPointerCancel={gesto('up')}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          apiRef.current?.caja?.auto();
        }}
      />
      <span ref={avisoRef} className="caja-mini__exclamacion" aria-hidden="true" hidden />
      {hecho ? (
        <div className="caja-mini__pie">
          <ul className="caja-mini__lista" role="status">
            {hecho.map(({ caja, bien }) => {
              const c = contenido(caja);
              return (
                <li key={caja.id}>
                  <b>{c.nombre}</b>
                  <span>{bien ? c.donde : 'No se ha podido abrir: te espera junto a la puerta'}</span>
                </li>
              );
            })}
          </ul>
          <div className="caja-mini__botones">
            <Button variant="primary" onClick={onListo}>
              Listo
            </Button>
          </div>
        </div>
      ) : etapa === 'dentro' ? (
        <div className="caja-mini__pie">
          <p className="caja-mini__elige-uno" role="status">
            {guardando ? 'Sacándolo todo…' : PASO.dentro}
          </p>
          <div className="caja-mini__botones">
            <Button variant="secondary" disabled={guardando} onClick={guardarTodo}>
              Guardarlo todo
            </Button>
          </div>
        </div>
      ) : (
        <p className="caja-mini__paso" role="status">
          {PASO[etapa]}
        </p>
      )}
    </section>
  );
}

/**
 * 1.192 · La pieza ya en su sitio (Francisco: «que cuando la pieza se mueve al expositor aparezca una vista de la figura o pieza en
 * el mismo»): la cámara se queda mirándola hasta «Seguir»; «Verla de cerca» abre tus miniaturas en la suya. Atrás, como «Seguir».
 */
function VistaPieza({ caja, destino, onSeguir, onVerCerca }) {
  const cola = colaDe(caja.id) ?? COLA[0];
  const acabada = caja.fase >= PIEZAS_MINIATURA;
  const modelo = useMemo(() => {
    try {
      return urlDe(renderThumb(caja.id, 0, 56, null, 22));
    } catch {
      return null;
    }
  }, [caja.id]);
  const seguirRef = useRef(null);
  useAtras(true, onSeguir);
  useEffect(() => seguirRef.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && onSeguir();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [onSeguir]);
  const sitio = destino.donde === 'sitio';
  const peana = destino.donde === 'peana';
  const nombre = cola.nombre.charAt(0).toUpperCase() + cola.nombre.slice(1);
  return (
    <section className="caja-mini__capa caja-mini__capa--vista" role="dialog" aria-modal="true" aria-label={`${nombre}, ${sitio ? 'en su sitio' : `en ${destino.nombre}`}`} data-escape-local="open">
      <p className="caja-mini__donde">{sitio ? 'En su sitio' : peana ? 'En su peana de la galería' : `En ${destino.nombre}`}</p>
      <div className="caja-mini__pie">
        <div className="caja-mini__ficha" role="status">
          <div className="caja-mini__hoja" aria-hidden="true">
            {modelo && <img src={modelo} alt="" width={56} height={56} />}
            <span>
              Paso {caja.fase}/{PIEZAS_MINIATURA}
            </span>
          </div>
          <div className="caja-mini__texto">
            <p className="caja-mini__num">{sitio ? 'Ya en su sitio' : peana ? 'Ya en su peana' : 'Ya en su balda'}</p>
            <h2>{nombre}</h2>
            <p>{acabada ? `${cola.acabada.charAt(0).toUpperCase() + cola.acabada.slice(1)}, con sus seis piezas.` : cola.socio ? 'La siguiente pieza llega el mes que viene, con LiboPremium+.' : `La siguiente pieza, con ${plumasDe(cola.serie)} Plumas.`}</p>
            <span className="caja-mini__piezas" role="img" aria-label={`${caja.fase} de ${PIEZAS_MINIATURA} piezas`}>
              {Array.from({ length: PIEZAS_MINIATURA }, (_, i) => (
                <i key={i} data-puesta={i < caja.fase ? 'si' : undefined} />
              ))}
            </span>
          </div>
        </div>
        <div className="caja-mini__botones">
          {onVerCerca && (
            <Button variant="secondary" onClick={onVerCerca}>
              Verla de cerca
            </Button>
          )}
          <Button variant="secondary" ref={seguirRef} onClick={onSeguir}>
            Seguir
          </Button>
        </div>
      </div>
    </section>
  );
}

/**
 * Las cajas de las piezas en tu piso. `apiRef`: la escena (su `caja`, onFrame, rehacer, canvas); `listo`: dibujada; `oculto`: con
 * algo abierto encima; `cajas`: las que esperan (paquetesMiniatura.js); `abrir`: un número que, al cambiar, abre la primera (el
 * botón de Libo); `destinoDe(caja)`: dónde va ({ uid, local, distancia, donde, nombre } o null); `alColocar(caja, uid)`: la
 * apunta como abierta (y, si se eligió, en qué expositor) y cambia la escena; `onDecorar`; `onHecho(caja)`: al acabar (Libo lo
 * celebra); `onVerCerca(serie)`: tus miniaturas de cerca, en esa. `escena`: cuántas veces se ha dibujado la escena (1.201: al
 * volver de Decorar se rehace, y la caja se vuelve a poner en la nueva).
 */
export function CajaMiniatura({ apiRef, listo, escena = 0, oculto = false, cajas, abrir = 0, abrirId = null, destinoDe, alColocar, alAbrirPaquete = () => {}, alTerminarPaquete = () => {}, alPonerPared = null, cambiaPor = null, alCambiar = null, onDecorar, onHecho, onVerCerca = null, primeraDeTodas = false, todas = false }) {
  const [abierta, setAbierta] = useState(null);
  const [vuelo, setVuelo] = useState(null);
  // 1.192 · La pieza ya en su sitio, a la vista hasta «Seguir»: { caja, destino }
  const [vista, setVista] = useState(null);
  const etiquetaRef = useRef(null);
  // 1.220 · La miniatura única va aparte y primero, con su fiesta entera; lo demás, si son dos o más, en una sola caja grande
  const primera = cajas.find((c) => c.tipo === 'premio') ?? cajas[0] ?? null;
  const grupo = primera?.tipo !== 'premio' && cajas.length > 1 ? cajas : null;
  // Los que hay en la caja grande abierta: se quedan aunque la lista de fuera cambie al abrir cada uno
  const [varios, setVarios] = useState(null);
  const yaAbierta = useRef(false);
  const conCaja = Boolean(listo && primera && !oculto && !abierta && !varios && !vuelo && !vista);
  const temaVarios = (n) => `varios:${Math.min(6, n)}`;
  const tema = grupo ? temaVarios(grupo.length) : temaDe(primera);
  // 1.225: no mientras una pieza vuela a su sitio o se enseña recién montada (con la última por abrir ya no hay «grupo», pero se
  // vuelve a la caja grande)
  useEffect(() => {
    if (!grupo && !varios && !vista && !vuelo) yaAbierta.current = false;
  }, [grupo, varios, vista, vuelo]);

  const abrirla = () => {
    if (!primera || vuelo || vista || varios) return;
    if (grupo) setVarios(grupo);
    else setAbierta(primera);
  };
  const abrirlaRef = useRef(abrirla);
  useEffect(() => {
    abrirlaRef.current = abrirla;
  });

  // La caja de cartón, en el suelo de la escena; su etiqueta, encima (o en el borde, si la caja queda fuera de la vista)
  useEffect(() => {
    const api = apiRef.current;
    if (!api?.caja || !listo) return undefined;
    api.caja.mostrar(conCaja, tema);
    api.caja.alTocar(() => abrirlaRef.current());
    if (!conCaja) return undefined;
    const place = () => {
      const el = etiquetaRef.current;
      const p = apiRef.current?.caja?.ancla();
      if (!el || !p) return;
      const ancho = el.offsetWidth;
      const mitad = Math.max(MARGEN, Math.ceil(ancho / 2) + 8);
      const x = p.dentro ? p.x : p.delante ? (p.x < p.width / 2 ? mitad : p.width - mitad) : p.x < p.width / 2 ? p.width - mitad : mitad;
      const y = p.dentro ? p.y : p.height * 0.6;
      const cx = Math.round(Math.max(mitad, Math.min(p.width - mitad, x)));
      const cy = Math.round(Math.max(ARRIBA, Math.min(p.height - ABAJO, y)));
      el.dataset.borde = p.dentro ? 'no' : cx < p.width / 2 ? 'izq' : 'der';
      el.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -100%)`;
    };
    place();
    api.onFrame(place, 'caja-miniatura');
    return () => api.onFrame(null, 'caja-miniatura');
  }, [conCaja, listo, escena, apiRef, tema]);
  useEffect(() => () => apiRef.current?.caja?.mostrar(false), [apiRef]);

  // «Abrirlo» en el aviso de Libo: la petición espera a que se pueda (la escena puede estar rehaciéndose con la pieza nueva)
  const [atendida, setAtendida] = useState(abrir);
  if (abrir !== atendida && listo && primera && !vuelo && !vista) {
    setAtendida(abrir);
    // 1.193 · La que ha anunciado Libo (un pedido, un regalo) o, si no, la primera; 1.220: si va en la caja grande, esa
    if (grupo) setVarios(grupo);
    else setAbierta(cajas.length > 1 ? primera : (cajas.find((c) => c.id === abrirId) ?? primera));
  }

  const enCaja = (lista) => lista.map((c) => ({ id: c.id, clase: claseDeBulto(c) }));
  const cerrar = () => {
    // 1.220 · De la caja grande: lo que no has querido vuelve dentro
    if (varios && abierta && apiRef.current?.caja?.etapa() === 'pieza') {
      setAbierta(null);
      apiRef.current?.caja?.aDentro(enCaja(varios), true);
      return;
    }
    setAbierta(null);
    setVarios(null);
    apiRef.current?.caja?.cerrar();
  };
  // Dos piezas de la misma miniatura se montan por orden: toques la que toques, sale antes la primera
  const elegirDeVarios = (id) => {
    const c = varios.find((x) => x.id === id);
    if (!c) return;
    setAbierta(esMiniaturaCaja(c) ? varios.filter((x) => esMiniaturaCaja(x) && x.serie === c.serie).sort((a, b) => a.fase - b.fase)[0] : c);
  };
  // 1.220 · Guardado el que estaba fuera, se sigue con los demás; si era el último (o se va a Decorar), como siempre
  const terminarDeVarios = async (decorar, mueble = null) => {
    const caja = abierta;
    const resto = varios.filter((c) => c.id !== caja.id);
    if (!resto.length || decorar === true || decorar === 'cambiar') {
      setVarios(null);
      terminarPaquete(decorar, mueble);
      return;
    }
    setAbierta(null);
    setVarios(resto);
    alTerminarPaquete(caja);
    await apiRef.current?.caja?.aDentro(enCaja(resto));
    if (decorar === 'poner') alPonerPared?.(caja);
  };
  // De uno en uno: cada respuesta del servidor trae la lista de los que quedan
  const guardarTodo = async () => {
    const res = [];
    for (const caja of varios) {
      let bien = true;
      if (esMiniaturaCaja(caja)) alColocar(caja, null);
      else {
        bien = (await alAbrirPaquete(caja)) !== false;
        if (bien) alTerminarPaquete(caja);
      }
      res.push({ caja, bien });
    }
    return res;
  };
  const listoTodo = async () => {
    setVarios(null);
    await apiRef.current?.caja?.terminar();
    onHecho?.(varios[0], false);
  };

  const colocar = async (uid = null) => {
    const caja = abierta;
    const destino = destinoDe(caja, uid);
    const api = apiRef.current;
    const resto = varios?.filter((c) => c.id !== caja.id) ?? [];
    setAbierta(null);
    setVarios(null);
    setVuelo({ fase: 'vuela' });
    const p = (await api?.caja?.colocar()) ?? null;
    alColocar(caja, destino?.opciones ? destino.uid : null);
    if (destino) sonarCaja('encaja');
    if (p) {
      const r = api?.canvas?.getBoundingClientRect?.() ?? { left: 0, top: 0 };
      setVuelo({ fase: 'encaja', x: r.left + p.x, y: r.top + p.y });
      await espera(reducido() ? 400 : 1100);
    }
    setVuelo(null);
    // 1.192 · Con sitio, la vista de la pieza se queda hasta «Seguir»; sin él, a la balda de Decorar como siempre
    if (destino && p) {
      setVista({ caja, destino, resto });
      return;
    }
    await api?.caja?.terminar();
    if (!destino) onDecorar?.();
    onHecho?.(caja, Boolean(destino));
  };
  // 1.193 · Un pedido o un regalo: lo que se ve sale hacia tu balda y la cámara vuelve; con «Colocarlo ahora», a Decorar
  const terminarPaquete = async (decorar, mueble = null) => {
    const caja = abierta;
    const api = apiRef.current;
    setAbierta(null);
    setVuelo({ fase: 'vuela' });
    await api?.caja?.colocar();
    alTerminarPaquete(caja);
    setVuelo(null);
    await api?.caja?.terminar();
    if (decorar === 'poner') alPonerPared?.(caja);
    else if (decorar === 'cambiar') alCambiar?.(caja, mueble);
    else if (decorar) onDecorar?.();
    onHecho?.(caja, false);
  };
  const seguir = async (cerca = false) => {
    if (!vista) return;
    const { caja, resto } = vista;
    if (!resto?.length) setVista(null);
    await apiRef.current?.caja?.terminar();
    // 1.220 · Quedaban más en la caja grande: se vuelve a ella, ya abierta (1.225: a la vez que se quita la vista, para que no se
    // olvide que estaba abierta cuando solo queda una)
    if (!cerca && resto?.length) setVarios(resto);
    setVista(null);
    onHecho?.(caja, true);
    if (!cerca && resto?.length) return;
    if (cerca) onVerCerca?.(caja.serie);
  };

  const quedan = varios ? varios.length : cajas.length;
  const dentro = varios && abierta;
  return (
    <>
      {conCaja && (
        <button ref={etiquetaRef} type="button" className="caja-mini__suelo" data-tipo={primera.tipo ?? 'miniatura'} data-varios={grupo ? grupo.length : undefined} aria-label={grupo ? `Abrir la caja con tus ${grupo.length} paquetes` : `${primera.tipo === 'pared' ? 'Abrir el regalo de tu hucha' : primera.tipo === 'obra' ? 'Abrir el regalo de tu obra' : primera.tipo === 'pedido' ? (primera.origen === 'socio' ? 'Abrir tu regalo de bienvenida de LiboPremium' : 'Abrir tu pedido del Almacén del Puerto') : primera.tipo === 'regalo' ? `Abrir el regalo de ${primera.alias}` : primera.tipo === 'premio' ? (primera.origen === 'calendario' ? 'Abrir el premio de tus visitas' : 'Abrir el premio de tu obra') : colaDe(primera.id)?.socio ? 'Abrir el paquete de tu serie de socio' : 'Abrir el paquete del taller de Olmo'}${quedan > 1 ? ` (tienes ${quedan})` : ''}`} onClick={abrirla}>
          <span className="caja-mini__etiqueta" aria-hidden="true">
            {grupo ? `${quedan} paquetes` : primera.tipo === 'pedido' ? (primera.origen === 'socio' ? 'Tu regalo' : 'Tu pedido') : primera.tipo === 'regalo' || primera.tipo === 'pared' || primera.tipo === 'obra' ? 'Un regalo' : primera.tipo === 'premio' ? 'Tu premio' : 'Un paquete'}
          </span>
        </button>
      )}
      {varios && (
        <AbrirVarios key="varios" apiRef={apiRef} lista={varios} tema={temaVarios(varios.length)} ya={yaAbierta.current} onAbierta={() => (yaAbierta.current = true)} onElegir={elegirDeVarios} onTodo={guardarTodo} onListo={listoTodo} onCerrar={cerrar}>
          {dentro && !esMiniaturaCaja(abierta) && <AbrirPaquete key={abierta.id} deVarios apiRef={apiRef} caja={abierta} quedan={quedan} cambiaPor={cambiaPor} onAbierta={alAbrirPaquete} onTerminar={terminarDeVarios} onCerrar={cerrar} />}
          {dentro && esMiniaturaCaja(abierta) && <AbrirCaja key={abierta.id} deVarios apiRef={apiRef} caja={abierta} quedan={quedan} destinoDe={destinoDe} primeraDeTodas={primeraDeTodas && abierta.fase === 1 && COLA.some((c) => c.serie === abierta.serie)} todas={todas} onColocar={colocar} onCerrar={cerrar} />}
        </AbrirVarios>
      )}
      {abierta && !varios && !esMiniaturaCaja(abierta) && <AbrirPaquete key={abierta.id} apiRef={apiRef} caja={abierta} quedan={quedan} cambiaPor={cambiaPor} onAbierta={alAbrirPaquete} onTerminar={terminarPaquete} onCerrar={cerrar} />}
      {abierta && !varios && esMiniaturaCaja(abierta) && (
        <AbrirCaja
          key={abierta.id}
          apiRef={apiRef}
          caja={abierta}
          quedan={quedan}
          destinoDe={destinoDe}
          primeraDeTodas={primeraDeTodas && abierta.fase === 1 && COLA.some((c) => c.serie === abierta.serie)}
          todas={todas}
          onColocar={colocar}
          onCerrar={cerrar}
        />
      )}
      {vista && <VistaPieza caja={vista.caja} destino={vista.destino} onSeguir={() => seguir(false)} onVerCerca={onVerCerca ? () => seguir(true) : null} />}
      {vuelo && (
        <div className="caja-mini__vuelo" data-fase={vuelo.fase} aria-hidden="true">
          {vuelo.fase === 'encaja' && (
            <span className="caja-mini__encaja" style={{ left: vuelo.x, top: vuelo.y }}>
              {['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((x) => (
                <i key={x} className={`caja-mini__estrella caja-mini__estrella--${x}`} />
              ))}
            </span>
          )}
        </div>
      )}
    </>
  );
}
