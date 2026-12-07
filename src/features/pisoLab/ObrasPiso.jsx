// 1.197 · Las obras de tu piso (docs/qa/obras-piso.md). Francisco, 3-12-2026: «La obra debería ser más cara y tener una interfaz
// más sofisticada sin perder nuestro diseño»; maqueta aprobada («Sí, adelante») en qa-report/ampliacion-propuesta/. Tres obras,
// de 9 × 9 a 12 × 12 (room.js, OBRAS), cada una con su precio en Libocoins y sus miniaturas acabadas. La hoja es un plano de obra:
// la ampliación en isométrico sobre papel azul, los tres pasos y el presupuesto del contratista. La obra se hace al momento: las
// paredes del fondo y de la izquierda no se mueven y lo que tienes se queda donde está. Lo cuenta y lo cobra el servidor
// (piso_obra, 20270112120000_obras.sql); aquí solo se enseña.
//
// 1.204 · La casa crece (docs/qa/casa-crece.md): entre las obras van las reformas, que añaden salas a tu casa (la terracita y la
// galería; salas.js). La hoja enseña la escalera entera, en el orden en que se hace (`ESCALERA`), y el plano lleva la casa con sus
// salas. La reforma la hace el servidor (piso_reforma, 20270117120000_casa_crece.sql).
//
// 1.208 · La hucha (HuchaEscena.jsx): lo que tengas ahorrado en ella cuenta para el presupuesto, y la obra se paga rompiéndola
// (piso_hucha_romper: primero la hucha y lo que falte, de tu saldo). La escalera y sus cuentas viven en edificio/obras.js.
import { useEffect, useId, useState } from 'react';
import { Button, ModalShell } from '../../components/ui';
import { playUiSound } from '../../audio/uiSounds';
import { OBRAS, ladoDe, medidas } from '../edificio/room';
import { hacerObra, hacerReforma, romperHucha } from '../edificio/service';
import { REFORMAS, SALAS, salasDe } from '../edificio/salas';
import { ESCALERA, acabadasDe, hecho, logroDe as logro, regaloDePaso, siguientePaso } from '../edificio/obras';
import { CATALOG } from '../edificio/catalog';
import { renderThumb } from '../edificio/render';
import { useSaldoLibo } from '../libo/useSaldoLibo';
import './obras.css';

const NOMBRE = ['', 'Primera obra', 'Segunda obra', 'Tercera obra'];
const mayuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const MONEDA = '/assets/libo/libocoin-48.webp';

/** Dónde está cada sala en el plano, en casillas, junto a un cuarto de `lado`: la galería a la derecha, la terracita delante. */
const enPlano = (id, lado) => (id === 'galeria' ? { i0: lado + 0.4, j0: 0, w: SALAS.galeria.w, d: SALAS.galeria.d } : { i0: 0, j0: lado + 0.4, w: SALAS.terraza.w, d: SALAS.terraza.d });
const PASO_SALA = { terraza: 'Una puerta de cristal en la pared de delante', galeria: 'Un arco en la pared de la derecha' };


/**
 * El plano en isométrico: el piso de `actual` × `actual` (el suelo y las dos paredes del fondo, que no se mueven) y, con `nuevo`,
 * lo que gana la obra (rayado ámbar), dónde estaban las paredes de delante y de la derecha y adónde se corren, y las cotas.
 */
function PlanoIso({ actual, nuevo = null, salas = [], salaNueva = null }) {
  const raya = useId();
  // 1.204 · Con salas, la casa entera cabe en el plano: se encoge lo justo
  const largo = nuevo ?? actual;
  const todas = [...salas, ...(salaNueva ? [salaNueva] : [])].map((id) => ({ id, ...enPlano(id, largo) }));
  const maxI = Math.max(largo, ...todas.map((r) => r.i0 + r.w));
  const maxJ = Math.max(largo, ...todas.map((r) => r.j0 + r.d));
  const W = Math.min(12, 270 / (maxI + maxJ));
  const H = W / 2;
  const P = (i, j) => [15 + maxJ * W + (i - j) * W, 30 + (i + j) * H];
  const pts = (lista) => lista.map((p) => p.join(',')).join(' ');
  const celda = (i, j) => pts([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]);
  const lado = nuevo ?? actual;
  const up = ([x, y]) => [x, y - W * 2.2];
  const celdas = [];
  if (nuevo) for (let i = 0; i < nuevo; i += 1) for (let j = 0; j < nuevo; j += 1) if (i >= actual || j >= actual) celdas.push(<polygon key={`n${i}-${j}`} points={celda(i, j)} className="obp-nuevo" style={{ fill: `url(#${raya})` }} />);
  for (let i = 0; i < actual; i += 1) for (let j = 0; j < actual; j += 1) celdas.push(<polygon key={`s${i}-${j}`} points={celda(i, j)} className={(i + j) % 2 ? 'obp-suelo' : 'obp-suelo obp-suelo--b'} />);
  // Las salas: las que tienes, de su color; la nueva, rayada como lo que gana una obra
  for (const r of todas) {
    const nueva = r.id === salaNueva;
    for (let i = 0; i < r.w; i += 1) for (let j = 0; j < r.d; j += 1) celdas.push(<polygon key={`${r.id}${i}-${j}`} points={celda(r.i0 + i, r.j0 + j)} className={nueva ? 'obp-nuevo' : 'obp-suelo obp-suelo--sala'} style={nueva ? { fill: `url(#${raya})` } : undefined} />);
  }
  const flecha = (a, b, k) => (
    <g key={k} className="obp-flecha">
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
      <rect x={b[0] - 2} y={b[1] - 2} width="4" height="4" />
    </g>
  );
  const cota = (a, b, dx, dy, k) => {
    const m = [(a[0] + b[0]) / 2 + dx, (a[1] + b[1]) / 2 + dy];
    return (
      <g key={k} className="obp-cota">
        <line x1={a[0] + dx} y1={a[1] + dy} x2={b[0] + dx} y2={b[1] + dy} />
        <rect x={m[0] - 16} y={m[1] - 7} width="32" height="13" />
        <text x={m[0]} y={m[1] + 3} textAnchor="middle">
          {lado}
        </text>
      </g>
    );
  };
  return (
    <svg className="obp-iso" viewBox="0 0 300 176" shapeRendering="crispEdges" aria-hidden="true">
      <defs>
        <pattern id={raya} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="5" height="5" className="obp-raya-fondo" />
          <rect width="2" height="5" className="obp-raya" />
        </pattern>
      </defs>
      {celdas}
      <polygon points={pts([P(0, 0), P(lado, 0), up(P(lado, 0)), up(P(0, 0))])} className="obp-pared" />
      <polygon points={pts([P(0, 0), P(0, lado), up(P(0, lado)), up(P(0, 0))])} className="obp-pared obp-pared--b" />
      {nuevo ? (
        <>
          <polyline points={pts([P(actual, 0), P(actual, actual), P(0, actual)])} className="obp-antes" />
          <polyline points={pts([P(nuevo, 0), P(nuevo, nuevo), P(0, nuevo)])} className="obp-despues" />
          {flecha(P(actual, actual / 2), P(nuevo + 0.6, actual / 2), 'f1')}
          {flecha(P(actual / 2, actual), P(actual / 2, nuevo + 0.6), 'f2')}
        </>
      ) : null}
      {cota(P(lado, 0), P(lado, lado), 12, 2, 'c1')}
      {cota(P(0, lado), P(lado, lado), -12, 2, 'c2')}
    </svg>
  );
}

function Plano({ rotulo, actual, nuevo = null, salas = [], salaNueva = null, libo = null, sello = null }) {
  return (
    <div className="obp-plano">
      <p className="obp-rotulo">
        Plano de la obra<b>{rotulo}</b>
      </p>
      <PlanoIso actual={actual} nuevo={nuevo} salas={salas} salaNueva={salaNueva} />
      {libo ? <img className="obp-libo" src={`/assets/libo/poses/${libo}.webp`} alt="" width={72} height={72} /> : null}
      {sello ? <span className="obp-sello">{sello}</span> : null}
    </div>
  );
}

/** Los pasos de la escalera, en orden: los hechos, con su marca; el siguiente, en ámbar. 1.204: las obras y las reformas. */
function Pasos({ room }) {
  const n = ESCALERA.length;
  const hechos = ESCALERA.filter((p) => hecho(room, p)).length;
  const sigue = siguientePaso(room);
  return (
    <ol className="obp-pasos" aria-label="Las obras y reformas de tu casa" style={{ '--pasos': n }}>
      <span className="obp-pasos__lleno" style={{ width: `${(Math.min(hechos, n - 1) / (n - 1)) * (100 - 100 / n)}%` }} aria-hidden="true" />
      {ESCALERA.map((p, k) => {
        const hecha = hecho(room, p);
        const ahora = p === sigue;
        return (
          <li key={`${p.tipo}${p.n}`} className="obp-paso" data-hecho={hecha || undefined} data-ahora={ahora || undefined} aria-current={ahora ? 'step' : undefined}>
            <i aria-hidden="true">{hecha ? '✓' : k + 1}</i>
            {p.tipo === 'obra' ? (
              <span>
                {p.lado} × {p.lado}
                <br />
                {p.muebles} muebles
              </span>
            ) : (
              <span>
                {SALAS[p.sala].corto}
                <br />
                {SALAS[p.sala].muebles} muebles
              </span>
            )}
            <span className="obp-sr">{hecha ? ', hecha' : ahora ? ', la siguiente' : ''}</span>
          </li>
        );
      })}
    </ol>
  );
}

const Moneda = () => <img className="obp-moneda" src={MONEDA} alt="" width={22} height={22} />;

const nombreDe = (id) => CATALOG.find((c) => c.id === id)?.nombre ?? '';

/**
 * 1.201 · El dibujo del premio de una obra (la miniatura única). Esculpirla cuesta un poco: se dibuja después de abrir la hoja,
 * para no frenarla, y mientras tanto queda su hueco.
 */
function DibujoPremio({ id, lado = 56 }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let vivo = true;
    const t = setTimeout(() => {
      try {
        const u = renderThumb(id, 0, lado, null, 22).toDataURL();
        if (vivo) setUrl(u);
      } catch {
        // Sin dibujo, queda su nombre
      }
    }, 80);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [id, lado]);
  return <span className="obp-premio__dibujo">{url ? <img src={url} alt="" width={lado} height={lado} /> : null}</span>;
}

/**
 * `room`: tu piso (su `tam` y sus salas), `inventario`: el tuyo (para las miniaturas acabadas). `onHecha(r)`: el servidor ya ha
 * hecho la obra ({ obras, layout, inventario, premio }) o la reforma ({ reformas, sala, layout, quitados, inventario }); el piso de
 * detrás pasa a su lado nuevo o tiene su sala. `onDecorar(sala)`: «Decorar lo nuevo» (cierra la hoja; tras una reforma, con su sala).
 */
export function ObrasPiso({ abierto, room, inventario, hucha = null, conRegalo = false, onCerrar, onHecha, onDecorar }) {
  const { tickets } = useSaldoLibo(abierto);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [hecha, setHecha] = useState(null);
  const lado = ladoDe(room);
  const salas = salasDe(room);
  const paso = siguientePaso(room);
  // 1.219 · La mesita o la estantería que trae ese paso, si el servidor ya las da
  const regalo = conRegalo ? regaloDePaso(paso) : null;
  const regaloHecha = conRegalo && hecha ? regaloDePaso(hecha.tipo === 'reforma' ? ESCALERA.find((p) => p.sala === hecha.sala) : hecha) : null;
  const laminaRegalo = regaloHecha ? (
    <div className="obp-premio obp-premio--hecha">
      <DibujoPremio id={regaloHecha} lado={72} />
      <p>
        <b>De regalo: {nombreDe(regaloHecha)}</b>
        No se vende. Te espera envuelto junto a la puerta.
      </p>
    </div>
  ) : null;
  const acabadas = acabadasDe(inventario);
  const cerrar = () => {
    setHecha(null);
    setAviso(null);
    onCerrar();
  };

  if (hecha?.tipo === 'reforma') {
    const sala = SALAS[hecha.sala];
    return (
      <ModalShell abierto={abierto} titulo="Las obras de tu piso" onCerrar={cerrar} className="obp">
        <div className="obp-hecha">
          <Plano rotulo={sala.nombre} actual={lado} salas={salasDe({ salas: hecha.salas })} libo="celebra" sello="Hecha" />
          <p className="obp-hecha__titulo" role="status">
            ¡Reforma hecha!
          </p>
          <p className="obp-hecha__texto">
            {sala.nombre} ya es tuya: {PASO_SALA[hecha.sala].toLowerCase()} lleva hasta ella. Caben {sala.muebles} muebles.
            {hecha.quitados ? ` Lo que colgaba donde va el paso ha vuelto a tu balda (${hecha.quitados}).` : ''}
          </p>
          {laminaRegalo}
          <Button ancho onClick={() => (setHecha(null), onDecorar(hecha.sala))}>
            Decorar {sala.nombre.toLowerCase()}
          </Button>
        </div>
      </ModalShell>
    );
  }

  if (hecha) {
    const M = medidas({ tam: hecha.lado });
    return (
      <ModalShell abierto={abierto} titulo="Las obras de tu piso" onCerrar={cerrar} className="obp">
        <div className="obp-hecha">
          <Plano rotulo={NOMBRE[hecha.n]} actual={hecha.lado} salas={salas} libo="celebra" sello="Hecha" />
          <p className="obp-hecha__titulo" role="status">
            ¡Obra hecha!
          </p>
          <p className="obp-hecha__texto">
            Tu piso ya es de {M.w} × {M.d}: caben {M.maxItems} muebles. Lo que tenías está donde lo dejaste.
          </p>
          {hecha.premio ? (
            <div className="obp-premio obp-premio--hecha">
              <DibujoPremio id={hecha.premio} lado={72} />
              <p>
                <b>Y tu premio: {nombreDe(hecha.premio)}</b>
                Una miniatura única. Te espera envuelta junto a la puerta.
              </p>
            </div>
          ) : null}
          {laminaRegalo}
          <Button ancho onClick={() => (setHecha(null), onDecorar(null))}>
            Decorar lo nuevo
          </Button>
        </div>
      </ModalShell>
    );
  }

  if (!paso) {
    const M = medidas(room);
    return (
      <ModalShell abierto={abierto} titulo="Las obras de tu piso" onCerrar={cerrar} className="obp">
        <div className="obp-cuerpo">
          <Plano rotulo="Todo hecho" actual={lado} salas={salas} libo="lee" />
          <Pasos room={room} />
          <p className="obp-nota obp-nota--sola">
            Tu casa ya tiene todas las obras y reformas: tu cuarto es de {M.w} × {M.d}, con la terracita y la galería.
          </p>
        </div>
      </ModalShell>
    );
  }

  const reforma = paso.tipo === 'reforma';
  const sala = reforma ? SALAS[paso.sala] : null;
  const logroOk = acabadas >= paso.acabadas;
  // 1.208 · Lo ahorrado en la hucha cuenta (con la hucha, la obra se paga rompiéndola)
  const enHucha = hucha?.hucha ?? 0;
  const llega = tickets == null || tickets + enHucha >= paso.precio;
  const pct = tickets == null ? 0 : Math.min(100, Math.round(((tickets + enHucha) / paso.precio) * 100));
  const antes = medidas(room);
  const hacer = async () => {
    setOcupado(true);
    setAviso(null);
    try {
      if (hucha) {
        // 1.208 · Con la hucha: se rompe y el servidor hace la obra o la reforma con lo de dentro y lo que falte de tu saldo
        const r = await romperHucha();
        playUiSound('save');
        if (r.tipo === 'reforma') setHecha({ tipo: 'reforma', sala: r.sala, salas: r.layout?.salas ?? { ...room.salas, [r.sala]: [] }, quitados: r.quitados });
        else setHecha({ tipo: 'obra', n: r.obras, lado: r.layout?.tam ?? paso.lado, premio: r.premio ?? null });
        onHecha(r);
      } else if (reforma) {
        const r = await hacerReforma();
        playUiSound('save');
        setHecha({ tipo: 'reforma', sala: r.sala, salas: r.layout?.salas ?? { ...room.salas, [r.sala]: [] }, quitados: r.quitados });
        onHecha(r);
      } else {
        const r = await hacerObra();
        playUiSound('save');
        setHecha({ tipo: 'obra', n: r.obras, lado: r.layout?.tam ?? paso.lado, premio: r.premio ?? null });
        onHecha(r);
      }
    } catch (e) {
      setAviso(e?.message || (reforma ? 'No se ha podido hacer la reforma. Prueba otra vez.' : 'No se ha podido hacer la obra. Prueba otra vez.'));
    } finally {
      setOcupado(false);
    }
  };
  const libo = !logroOk ? 'duda' : !llega ? 'de-pie' : 'celebra';
  const que = reforma ? 'la reforma' : 'la obra';
  return (
    <ModalShell abierto={abierto} titulo="Las obras de tu piso" onCerrar={cerrar} className="obp">
      <div className="obp-cuerpo">
        <Plano rotulo={reforma ? sala.nombre : NOMBRE[paso.n]} actual={lado} nuevo={reforma ? null : paso.lado} salas={salas} salaNueva={reforma ? paso.sala : null} libo={libo} />
        <Pasos room={room} />
        <section className="obp-presu" aria-label="Presupuesto">
          <h3>
            Presupuesto
            <span>
              {reforma ? 'reforma' : 'obra'} {paso.n} de {reforma ? REFORMAS.length : OBRAS.length}
            </span>
          </h3>
          {reforma ? (
            <>
              <div className="obp-fila">
                <span>Sala nueva</span>
                <b>
                  {sala.nombre}, {sala.w} × {sala.d}
                </b>
                <span>+{sala.w * sala.d} casillas</span>
              </div>
              <div className="obp-fila">
                <span>Caben</span>
                <b>{sala.muebles} muebles más</b>
                <span />
              </div>
              <div className="obp-fila">
                <span>El paso</span>
                <b>{PASO_SALA[paso.sala]}</b>
                <span />
              </div>
            </>
          ) : (
            <>
              <div className="obp-fila">
                <span>Más sitio</span>
                <b>
                  {lado} × {lado} → {paso.lado} × {paso.lado}
                </b>
                <span>+{paso.lado * paso.lado - lado * lado} casillas</span>
              </div>
              <div className="obp-fila">
                <span>Caben</span>
                <b>
                  {antes.maxItems} → {paso.muebles} muebles
                </b>
                <span />
              </div>
            </>
          )}
          <div className="obp-fila">
            <span>Necesitas</span>
            <div>
              <b>{mayuscula(logro(paso.acabadas))}</b>
              <span className="obp-pips" aria-hidden="true">
                {Array.from({ length: paso.acabadas }, (_, i) => (
                  <i key={i} data-si={i < acabadas || undefined} />
                ))}
              </span>
            </div>
            {logroOk ? (
              <span className="obp-ok" aria-label="Lo tienes">
                ✓
              </span>
            ) : (
              <span className="obp-no">
                {acabadas} de {paso.acabadas}
              </span>
            )}
          </div>
          {paso.premio ? (
            <div className="obp-fila obp-premio">
              <span>Premio</span>
              <div>
                <b>{nombreDe(paso.premio)}</b>
                <small>Miniatura única: solo se gana con esta obra</small>
              </div>
              <DibujoPremio id={paso.premio} />
            </div>
          ) : null}
          {regalo ? (
            <div className="obp-fila obp-premio">
              <span>Regalo</span>
              <div>
                <b>{nombreDe(regalo)}</b>
                <small>No se vende: solo llega con {paso.tipo === 'reforma' ? 'esta reforma' : 'esta obra'}</small>
              </div>
              <DibujoPremio id={regalo} />
            </div>
          ) : null}
          <div className="obp-hucha">
            <div className="obp-hucha__tubo" aria-hidden="true">
              <b style={{ width: `${pct}%` }} />
            </div>
            <small>
              <span>{tickets == null ? 'Mirando tus Libocoins…' : enHucha ? `Tienes ${tickets} y ${enHucha} en tu hucha` : `Tienes ${tickets} Libocoins`}</span>
              <span>de {paso.precio}</span>
            </small>
          </div>
          <p className="obp-total">
            <span>Total</span>
            <span>
              <Moneda />
              {paso.precio} Libocoins
            </span>
          </p>
          {aviso ? (
            <p className="obp-aviso" role="alert">
              {aviso}
            </p>
          ) : null}
          {logroOk && llega ? (
            <Button ancho icono={<Moneda />} disabled={ocupado} onClick={hacer}>
              {ocupado ? `Haciendo ${que}…` : `Hacer ${que} por ${paso.precio} Libocoins`}
            </Button>
          ) : (
            <Button ancho variant="secondary" disabled>
              {!logroOk ? `Antes: ${logro(paso.acabadas)}` : `Te faltan ${paso.precio - tickets - enHucha} Libocoins`}
            </Button>
          )}
          <p className="obp-nota">{enHucha && logroOk && llega ? 'Se rompe tu hucha y lo que falte sale de tu saldo. ' : ''}{reforma ? 'La reforma se hace al momento. Lo que cuelgue donde va el paso vuelve a tu balda.' : 'La obra se hace al momento. Lo que tienes no se mueve.'}</p>
        </section>
      </div>
    </ModalShell>
  );
}
