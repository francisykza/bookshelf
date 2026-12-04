// 1.197 · Las obras de tu piso (docs/qa/obras-piso.md). Francisco, 3-12-2026: «La obra debería ser más cara y tener una interfaz
// más sofisticada sin perder nuestro diseño»; maqueta aprobada («Sí, adelante») en qa-report/ampliacion-propuesta/. Tres obras,
// de 9 × 9 a 12 × 12 (room.js, OBRAS), cada una con su precio en Libocoins y sus miniaturas acabadas. La hoja es un plano de obra:
// la ampliación en isométrico sobre papel azul, los tres pasos y el presupuesto del contratista. La obra se hace al momento: las
// paredes del fondo y de la izquierda no se mueven y lo que tienes se queda donde está. Lo cuenta y lo cobra el servidor
// (piso_obra, 20270112120000_obras.sql); aquí solo se enseña.
import { useEffect, useId, useState } from 'react';
import { Button, ModalShell } from '../../components/ui';
import { playUiSound } from '../../audio/uiSounds';
import { OBRAS, ladoDe, medidas, siguienteObra } from '../edificio/room';
import { PIEZAS_MINIATURA, faseDe, miniaturasDe } from '../edificio/miniatura';
import { hacerObra } from '../edificio/service';
import { CATALOG } from '../edificio/catalog';
import { renderThumb } from '../edificio/render';
import { useSaldoLibo } from '../libo/useSaldoLibo';
import './obras.css';

const NOMBRE = ['', 'Primera obra', 'Segunda obra', 'Tercera obra'];
const CUANTAS = ['ninguna', 'una', 'dos', 'tres', 'cuatro', 'cinco'];
const logro = (n) => `${CUANTAS[n] ?? n} miniatura${n === 1 ? '' : 's'} acabada${n === 1 ? '' : 's'}`;
const mayuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const MONEDA = '/assets/libo/libocoin-48.webp';

/** Las miniaturas que tienes acabadas (la sexta fase de cada serie), contadas en tu inventario como en el servidor. */
const acabadasDe = (inventario) => miniaturasDe(inventario).filter((id) => faseDe(id) >= PIEZAS_MINIATURA).length;

/**
 * El plano en isométrico: el piso de `actual` × `actual` (el suelo y las dos paredes del fondo, que no se mueven) y, con `nuevo`,
 * lo que gana la obra (rayado ámbar), dónde estaban las paredes de delante y de la derecha y adónde se corren, y las cotas.
 */
function PlanoIso({ actual, nuevo = null }) {
  const raya = useId();
  const W = 12;
  const H = 6;
  const P = (i, j) => [150 + (i - j) * W, 30 + (i + j) * H];
  const pts = (lista) => lista.map((p) => p.join(',')).join(' ');
  const celda = (i, j) => pts([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]);
  const lado = nuevo ?? actual;
  const up = ([x, y]) => [x, y - 26];
  const celdas = [];
  if (nuevo) for (let i = 0; i < nuevo; i += 1) for (let j = 0; j < nuevo; j += 1) if (i >= actual || j >= actual) celdas.push(<polygon key={`n${i}-${j}`} points={celda(i, j)} className="obp-nuevo" style={{ fill: `url(#${raya})` }} />);
  for (let i = 0; i < actual; i += 1) for (let j = 0; j < actual; j += 1) celdas.push(<polygon key={`s${i}-${j}`} points={celda(i, j)} className={(i + j) % 2 ? 'obp-suelo' : 'obp-suelo obp-suelo--b'} />);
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

function Plano({ rotulo, actual, nuevo = null, libo = null, sello = null }) {
  return (
    <div className="obp-plano">
      <p className="obp-rotulo">
        Plano de la obra<b>{rotulo}</b>
      </p>
      <PlanoIso actual={actual} nuevo={nuevo} />
      {libo ? <img className="obp-libo" src={`/assets/libo/poses/${libo}.webp`} alt="" width={72} height={72} /> : null}
      {sello ? <span className="obp-sello">{sello}</span> : null}
    </div>
  );
}

/** Los tres pasos, en orden: los hechos, con su marca; el siguiente, en ámbar. */
function Pasos({ lado }) {
  const hechas = OBRAS.filter((o) => o.lado <= lado).length;
  return (
    <ol className="obp-pasos" aria-label="Las tres obras">
      <span className="obp-pasos__lleno" style={{ width: `${(Math.min(hechas, OBRAS.length - 1) / (OBRAS.length - 1)) * 66.8}%` }} aria-hidden="true" />
      {OBRAS.map((o) => {
        const hecha = o.lado <= lado;
        const ahora = o.lado === lado + 1;
        return (
          <li key={o.n} className="obp-paso" data-hecho={hecha || undefined} data-ahora={ahora || undefined} aria-current={ahora ? 'step' : undefined}>
            <i aria-hidden="true">{hecha ? '✓' : o.n}</i>
            <span>
              {o.lado} × {o.lado}
              <br />
              {o.muebles} muebles
            </span>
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
 * `room`: tu piso (su `tam`), `inventario`: el tuyo (para las miniaturas acabadas). `onHecha({ obras, layout, inventario })`: el
 * servidor ya ha hecho la obra; el piso de detrás pasa a su lado nuevo. `onDecorar`: «Decorar lo nuevo» (cierra la hoja).
 */
export function ObrasPiso({ abierto, room, inventario, onCerrar, onHecha, onDecorar }) {
  const { tickets } = useSaldoLibo(abierto);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [hecha, setHecha] = useState(null);
  const lado = ladoDe(room);
  const obra = siguienteObra(room);
  const acabadas = acabadasDe(inventario);
  const cerrar = () => {
    setHecha(null);
    setAviso(null);
    onCerrar();
  };

  if (hecha) {
    const M = medidas({ tam: hecha.lado });
    return (
      <ModalShell abierto={abierto} titulo="Las obras de tu piso" onCerrar={cerrar} className="obp">
        <div className="obp-hecha">
          <Plano rotulo={NOMBRE[hecha.n]} actual={hecha.lado} libo="celebra" sello="Hecha" />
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
          <Button ancho onClick={() => (setHecha(null), onDecorar())}>
            Decorar lo nuevo
          </Button>
        </div>
      </ModalShell>
    );
  }

  if (!obra) {
    const M = medidas(room);
    return (
      <ModalShell abierto={abierto} titulo="Las obras de tu piso" onCerrar={cerrar} className="obp">
        <div className="obp-cuerpo">
          <Plano rotulo="Las tres hechas" actual={lado} libo="lee" />
          <Pasos lado={lado} />
          <p className="obp-nota obp-nota--sola">
            Tu piso ya tiene las tres obras: {M.w} × {M.d} y caben {M.maxItems} muebles.
          </p>
        </div>
      </ModalShell>
    );
  }

  const logroOk = acabadas >= obra.acabadas;
  const llega = tickets == null || tickets >= obra.precio;
  const pct = tickets == null ? 0 : Math.min(100, Math.round((tickets / obra.precio) * 100));
  const antes = medidas(room);
  const hacer = async () => {
    setOcupado(true);
    setAviso(null);
    try {
      const r = await hacerObra();
      playUiSound('save');
      setHecha({ n: r.obras, lado: r.layout?.tam ?? obra.lado, premio: r.premio ?? null });
      onHecha(r);
    } catch (e) {
      setAviso(e?.message || 'No se ha podido hacer la obra. Prueba otra vez.');
    } finally {
      setOcupado(false);
    }
  };
  const libo = !logroOk ? 'duda' : !llega ? 'de-pie' : 'celebra';
  return (
    <ModalShell abierto={abierto} titulo="Las obras de tu piso" onCerrar={cerrar} className="obp">
      <div className="obp-cuerpo">
        <Plano rotulo={NOMBRE[obra.n]} actual={lado} nuevo={obra.lado} libo={libo} />
        <Pasos lado={lado} />
        <section className="obp-presu" aria-label="Presupuesto">
          <h3>
            Presupuesto<span>obra {obra.n} de {OBRAS.length}</span>
          </h3>
          <div className="obp-fila">
            <span>Más sitio</span>
            <b>
              {lado} × {lado} → {obra.lado} × {obra.lado}
            </b>
            <span>+{obra.lado * obra.lado - lado * lado} casillas</span>
          </div>
          <div className="obp-fila">
            <span>Caben</span>
            <b>
              {antes.maxItems} → {obra.muebles} muebles
            </b>
            <span />
          </div>
          <div className="obp-fila">
            <span>Necesitas</span>
            <div>
              <b>{mayuscula(logro(obra.acabadas))}</b>
              <span className="obp-pips" aria-hidden="true">
                {Array.from({ length: obra.acabadas }, (_, i) => (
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
                {acabadas} de {obra.acabadas}
              </span>
            )}
          </div>
          {obra.premio ? (
            <div className="obp-fila obp-premio">
              <span>Premio</span>
              <div>
                <b>{nombreDe(obra.premio)}</b>
                <small>Miniatura única: solo se gana con esta obra</small>
              </div>
              <DibujoPremio id={obra.premio} />
            </div>
          ) : null}
          <div className="obp-hucha">
            <div className="obp-hucha__tubo" aria-hidden="true">
              <b style={{ width: `${pct}%` }} />
            </div>
            <small>
              <span>{tickets == null ? 'Mirando tus Libocoins…' : `Tienes ${tickets} Libocoins`}</span>
              <span>de {obra.precio}</span>
            </small>
          </div>
          <p className="obp-total">
            <span>Total</span>
            <span>
              <Moneda />
              {obra.precio} Libocoins
            </span>
          </p>
          {aviso ? (
            <p className="obp-aviso" role="alert">
              {aviso}
            </p>
          ) : null}
          {logroOk && llega ? (
            <Button ancho icono={<Moneda />} disabled={ocupado} onClick={hacer}>
              {ocupado ? 'Haciendo la obra…' : `Hacer la obra por ${obra.precio} Libocoins`}
            </Button>
          ) : (
            <Button ancho variant="secondary" disabled>
              {!logroOk ? `Antes: ${logro(obra.acabadas)}` : `Te faltan ${obra.precio - tickets} Libocoins`}
            </Button>
          )}
          <p className="obp-nota">La obra se hace al momento. Lo que tienes no se mueve.</p>
        </section>
      </div>
    </ModalShell>
  );
}
