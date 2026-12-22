// 1.208 · La hucha de las obras (Francisco, 5-12-2026: «estaría bien tener como una hucha y que tu metas las monedas y tenga una
// animación divertida 3D de la hucha progresando hasta el siguiente objetivo»; eligió «Hucha en tu cuarto». Al ver la primera
// versión, en una hoja aparte: «querría que se viese en 3D en la habitación, con sus mecánicas integradas en 3D como la caja y
// demás, y que veas el progreso fácilmente como un milestone»). El cerdito vive encima de tu estantería (cerdoHucha.js, en la
// escena de tu cuarto) y, colgado encima de un hilo dorado, su indicador: la moneda, la siguiente obra o reforma, su tubo y el tanto
// por ciento; llena, brilla en ámbar. Al tocarlo, la cámara se acerca
// y todo pasa ahí: tocando la hucha (o con los montones de abajo) caen las monedas; llena, tres golpecitos y se rompe, y la obra
// queda hecha. Abajo, el camino de obras y reformas como hitos, con el de ahora llenándose. Lo cuenta y lo cobra el servidor
// (piso_hucha_echar, piso_hucha_romper; 20270120120000_hucha.sql): aquí solo se enseña.
import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/ui';
import { useAtras } from '../../hooks/useAtras';
import { echarEnHucha, romperHucha } from '../edificio/service';
import { ENGORDE, ESCALERA, MONTONES, acabadasDe, logroDe, nombreDePaso, pasoDeMeta, queTrae, regaloDePaso } from '../edificio/obras';
import { catalogItem } from '../edificio/catalog';
import { SALAS } from '../edificio/salas';
import { medidas } from '../edificio/room';
import { llenadoDe } from './huchaForma';
import './hucha.css';
import { colocarCartel } from './cartelFlotante';

const MONEDA = '/assets/libo/libocoin-48.webp';
const Moneda = ({ lado = 18 }) => <img className="hcp-moneda" src={MONEDA} alt="" width={lado} height={lado} />;
const mayuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const TOPE = 1000;
const GOLPES = 3;
const ARRIBA = 70;
const ABAJO = 170;
/** El nombre corto de un hito: «10 × 10» o «Terracita». */
const corto = (p) => (p.tipo === 'obra' ? `${p.lado} × ${p.lado}` : SALAS[p.sala].corto);

/**
 * El camino de obras y reformas, como medallones unidos por un camino que se dora hasta el de ahora: los hechos, de oro con su
 * marca; el de ahora, más grande, llenándose de oro y brillando; los que vienen, apagados con su número.
 */
function Hitos({ actual, pct }) {
  const i = actual ? ESCALERA.indexOf(actual) : ESCALERA.length;
  const camino = Math.min(1, (Math.min(i, ESCALERA.length - 1) + (i < ESCALERA.length ? pct / 100 : 0)) / (ESCALERA.length - 1));
  return (
    <ol className="hcp-hitos" aria-label="Tus obras y reformas" style={{ '--camino': camino }}>
      {ESCALERA.map((p, k) => {
        const estado = k < i ? 'hecho' : k === i ? 'ahora' : 'luego';
        return (
          <li key={`${p.tipo}${p.n}`} className="hcp-hito" data-estado={estado} style={estado === 'ahora' ? { '--pct': `${pct}%` } : undefined} aria-current={estado === 'ahora' ? 'step' : undefined}>
            <i aria-hidden="true">{estado === 'hecho' ? '✓' : estado === 'ahora' ? `${pct}%` : k + 1}</i>
            <span>{corto(p)}</span>
            <span className="hcp-sr">{estado === 'hecho' ? ', hecha' : estado === 'ahora' ? `, la de ahora, al ${pct} %` : ''}</span>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * `apiRef`: la escena de tu cuarto (su `hucha`, onFrame, canvas); `listo`: dibujada; `escena`: cuántas veces se ha dibujado (al
 * volver a montarse, el cartelito se vuelve a poner); `oculto`: con algo abierto encima. `hucha`: lo de tu hucha ({ hucha,
 * tickets, meta }); `onHucha(h)`: cambia. `abrir`: un número que, al cambiar, la abre (al tocar el cerdito en la escena).
 * `inventario`: el tuyo (las miniaturas acabadas). `onHecha(r)`: rota la hucha, la obra o la reforma hecha (se avisa al volver al
 * sillón, porque tu cuarto se vuelve a montar con su tamaño nuevo). `onDecorar(sala)`: «Decorar lo nuevo».
 */
export function HuchaEscena({ apiRef, listo, escena = 0, oculto = false, hucha, inventario, conRegalo = false, abrir = 0, onHucha, onHecha, onDecorar }) {
  const [abierta, setAbierta] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [golpes, setGolpes] = useState(0);
  const [hecha, setHecha] = useState(null);
  const cartelRef = useRef(null);
  const capaRef = useRef(null);
  const bajada = useRef(null);

  const paso = pasoDeMeta(hucha?.meta);
  const dentro = hucha?.hucha ?? 0;
  const tickets = hucha?.tickets ?? 0;
  const pct = paso ? Math.round(llenadoDe(dentro, paso.precio) * 100) : 100;
  const falta = paso ? Math.max(0, paso.precio - dentro) : 0;
  const acabadas = acabadasDe(inventario);
  const logroOk = paso ? acabadas >= paso.acabadas : false;
  const lista = Boolean(paso && falta === 0 && logroOk);
  const conCartel = Boolean(listo && hucha && !oculto && !abierta);

  // El cartelito, encima del cerdito (solo si se ve)
  useEffect(() => {
    const api = apiRef.current;
    if (!api?.hucha || !conCartel) return undefined;
    const poner = () => {
      const el = cartelRef.current;
      // 1.215 · Sin meterse bajo «Al edificio» ni el mapa (cartelFlotante.js)
      if (el) colocarCartel(el, apiRef.current?.hucha?.ancla(), { arriba: ARRIBA, abajo: ABAJO });
    };
    poner();
    api.onFrame(poner, 'hucha-cartel');
    return () => api.onFrame(null, 'hucha-cartel');
  }, [conCartel, escena, apiRef, listo]);

  const abrirla = () => {
    if (abierta || !hucha) return;
    setAbierta(true);
    setAviso(null);
    setGolpes(0);
    apiRef.current?.hucha?.acercar();
  };
  const abrirlaRef = useRef(abrirla);
  useEffect(() => {
    abrirlaRef.current = abrirla;
  });
  // Al tocar el cerdito en la escena
  const atendida = useRef(abrir);
  useEffect(() => {
    if (abrir === atendida.current) return;
    atendida.current = abrir;
    abrirlaRef.current();
  }, [abrir]);

  const cerrar = async (decorar = false) => {
    if (ocupado) return;
    const r = hecha;
    setAbierta(false);
    setHecha(null);
    setGolpes(0);
    await apiRef.current?.hucha?.alejar();
    if (r) {
      onHecha(r);
      if (decorar) onDecorar(r.tipo === 'reforma' ? r.sala : null);
    }
  };
  const cerrarRef = useRef(cerrar);
  useEffect(() => {
    cerrarRef.current = cerrar;
  });
  useAtras(abierta, () => cerrarRef.current());
  useEffect(() => {
    if (!abierta) return undefined;
    const tecla = (e) => e.key === 'Escape' && cerrarRef.current();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [abierta]);

  // 1.219 · La mesita o la estantería que trae ese paso (si el servidor ya las da)
  const nombreRegalo = (p) => (conRegalo ? (catalogItem(regaloDePaso(p))?.nombre ?? null) : null);
  const regalo = nombreRegalo(paso);
  const regaloHecha = hecha ? nombreRegalo({ tipo: hecha.tipo, n: hecha.tipo === 'reforma' ? hecha.reformas : hecha.obras }) : null;

  const echar = async (n) => {
    const cuantos = Math.min(n, tickets, falta, TOPE);
    if (cuantos < 1 || ocupado || !paso) return;
    setOcupado(true);
    setAviso(null);
    try {
      const r = await echarEnHucha(cuantos);
      const precio = pasoDeMeta(r.meta)?.precio ?? paso.precio;
      await apiRef.current?.hucha?.echar(r.echados, llenadoDe(r.hucha, precio));
      onHucha(r);
    } catch (e) {
      setAviso(e?.message || 'No se han podido echar. Prueba otra vez.');
    } finally {
      setOcupado(false);
    }
  };

  const romper = async () => {
    setOcupado(true);
    setAviso(null);
    try {
      const r = await romperHucha();
      await apiRef.current?.hucha?.romper(Boolean(r.hucha?.meta));
      onHucha(r.hucha);
      setHecha(r);
    } catch (e) {
      apiRef.current?.hucha?.calmar();
      setGolpes(0);
      setAviso(e?.message || 'No se ha podido romper. Prueba otra vez.');
    } finally {
      setOcupado(false);
    }
  };
  /** Un golpecito: al tercero, se rompe. */
  const golpe = () => {
    if (ocupado || !lista) return;
    const k = golpes + 1;
    setGolpes(k);
    apiRef.current?.hucha?.golpe(k);
    if (k >= GOLPES) romper();
  };
  /** Tocar el cerdito de cerca: echa 10 o, llena, un golpecito. */
  const tocarHucha = () => {
    if (hecha) return;
    if (lista) golpe();
    else if (falta > 0 && tickets > 0) echar(MONTONES[0]);
  };

  const enLienzo = (e) => {
    const r = apiRef.current?.canvas?.getBoundingClientRect?.() ?? { left: 0, top: 0 };
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const alBajar = (e) => {
    bajada.current = { x: e.clientX, y: e.clientY, t: e.timeStamp };
  };
  const alSoltar = (e) => {
    const b = bajada.current;
    bajada.current = null;
    if (!b || Math.hypot(e.clientX - b.x, e.clientY - b.y) > 12 || e.timeStamp - b.t > 600) return;
    if (apiRef.current?.hucha?.tocar(...enLienzo(e))) tocarHucha();
  };
  const alTeclado = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    tocarHucha();
  };

  // ── El cartelito, en tu cuarto ──
  const cartel = conCartel ? (
    <button ref={cartelRef} type="button" className="hcp-cartel" data-lista={lista || undefined} data-todo={!paso || undefined} hidden onClick={abrirla} aria-label={paso ? `${lista ? '¡Llena!' : corto(paso)} ${pct}% · Tu hucha: ${dentro} de ${paso.precio} Libocoins para ${nombreDePaso(paso).toLowerCase()}` : 'Tu hucha'}>
      <span className="hcp-cartel__ficha" aria-hidden="true">
        <img className="hcp-cartel__moneda" src={MONEDA} alt="" width={22} height={22} />
        <span className="hcp-cartel__para">
          {paso ? (lista ? '¡Llena!' : corto(paso)) : 'Tu hucha'}
          {paso && <i> {pct}%</i>}
        </span>
        {paso && (
          <span className="hcp-cartel__tubo">
            <b style={{ width: `${pct}%` }} />
          </span>
        )}
      </span>
    </button>
  ) : null;

  if (!abierta) return cartel;

  // ── De cerca ──
  const reforma = hecha?.tipo === 'reforma';
  const M = hecha && !reforma ? medidas({ tam: hecha.layout?.tam ?? 10 }) : null;
  const sigue = hecha ? pasoDeMeta(hucha?.meta) : null;
  const resto = Math.min(falta, tickets, TOPE);
  const montones = MONTONES.filter((m) => m < falta);
  const ultimo = resto > 0 && !montones.includes(resto) && resto > (montones.at(-1) ?? 0) ? resto : null;
  const que = paso?.tipo === 'reforma' ? 'la reforma' : 'la obra';
  const indicacion = hecha
    ? ''
    : !paso
      ? 'Tu casa ya tiene todas las obras y reformas'
      : lista
        ? ['¡Llena! Dale tres golpecitos para romperla', '¡Otro golpecito!', '¡Uno más!', '¡Crac!'][golpes]
        : falta === 0
          ? `Llena. Para romperla: ${logroDe(paso.acabadas)}`
          : tickets > 0
            ? 'Toca la hucha para echar 10 Libocoins'
            : 'Sin Libocoins ahora: leyendo y con los encargos se ganan más';

  return (
    <>
      <section className="hcp-capa" role="dialog" aria-modal="true" aria-label="Tu hucha" data-lista={lista || undefined} data-escape-local="open">
        <header className="hcp-banda">
          <Moneda lado={26} />
          <div>
            <p className="hcp-banda__de">Tu hucha · {dentro} dentro</p>
            <p className="hcp-banda__para">{hecha ? (reforma ? '¡Reforma hecha!' : '¡Obra hecha!') : paso ? `Para ${nombreDePaso(paso).toLowerCase()}` : 'Todo hecho'}</p>
          </div>
          <button type="button" className="hcp-x" onClick={() => cerrar(false)} disabled={ocupado} aria-label="Cerrar (volver al sillón)">
            ×
          </button>
        </header>
        <div
          ref={capaRef}
          className="hcp-toque"
          tabIndex={0}
          role="application"
          aria-label={`La hucha. ${indicacion || 'Rota'} (o pulsa Intro)`}
          onPointerDown={alBajar}
          onPointerUp={alSoltar}
          onPointerCancel={() => (bajada.current = null)}
          onKeyDown={alTeclado}
        />
        {indicacion ? (
          <p className="hcp-indica" role="status">
            {indicacion}
          </p>
        ) : null}

        <div className="hcp-pie">
          <Hitos actual={hecha ? sigue : paso} pct={hecha ? 0 : pct} />
          {hecha ? (
            <>
              <p className="hcp-texto" role="status">
                {reforma
                  ? `${SALAS[hecha.sala].nombre} ya es tuya: caben ${SALAS[hecha.sala].muebles} muebles.${hecha.quitados ? ` Lo que colgaba donde va el paso ha vuelto a tu balda (${hecha.quitados}).` : ''}`
                  : `Tu cuarto ya es de ${M.w} × ${M.d}: caben ${M.maxItems} muebles. Lo que tenías está donde lo dejaste.`}
                {hecha.premio ? ' Y tu premio, una miniatura única, te espera envuelto junto a la puerta.' : ''}
                {sigue ? ` La hucha nueva ahorra para ${nombreDePaso(sigue).toLowerCase()}.` : ''}
                {regaloHecha ? ` Y de regalo, ${regaloHecha}: te espera junto a la puerta.` : ''}
              </p>
              <div className="hcp-botones hcp-botones--dos">
                <Button variant="secondary" onClick={() => cerrar(false)}>
                  Seguir
                </Button>
                <Button onClick={() => cerrar(true)}>{reforma ? `Decorar ${SALAS[hecha.sala].nombre.toLowerCase()}` : 'Decorar lo nuevo'}</Button>
              </div>
            </>
          ) : paso ? (
            <>
              <div className="hcp-meta">
                <p className="hcp-para">
                  <b>{nombreDePaso(paso)}</b>
                  <span>
                    {mayuscula(queTrae(paso))}
                    {regalo ? `. De regalo: ${regalo}` : ''}
                  </span>
                </p>
                <div className="hcp-tubo" role="progressbar" aria-valuemin={0} aria-valuemax={paso.precio} aria-valuenow={dentro} aria-label={`${dentro} de ${paso.precio} Libocoins`}>
                  <b style={{ width: `${pct}%` }}>
                    <img className="hcp-tubo__moneda" src={MONEDA} alt="" width={22} height={22} />
                  </b>
                </div>
                <p className="hcp-cifras">
                  <span>
                    {dentro} de {paso.precio} Libocoins
                  </span>
                  <span>
                    <i>{pct}%</i> {falta > 0 ? `Faltan ${falta}` : 'Llena'}
                  </span>
                </p>
                <p className="hcp-logro" data-ok={logroOk || undefined}>
                  <i aria-hidden="true">{logroOk ? '✓' : `${acabadas}/${paso.acabadas}`}</i>
                  {logroOk ? `Tienes ${logroDe(paso.acabadas)}, lo que pide ${que}` : `Para romperla: ${logroDe(paso.acabadas)} (tienes ${acabadas})`}
                </p>
              </div>
              {/* 1.217 · La hucha engorda: lo que echó Libo este lunes */}
              {hucha?.engorde > 0 ? (
                <p className="hcp-engorde">
                  <Moneda />
                  Este lunes, Libo echó <b>+{hucha.engorde}</b> en tu hucha.
                </p>
              ) : null}
              {aviso ? (
                <p className="hcp-aviso" role="alert">
                  {aviso}
                </p>
              ) : null}
              {falta > 0 ? (
                <div className="hcp-echar">
                  <p className="hcp-saldo">
                    <Moneda />
                    Tienes {tickets} Libocoins
                  </p>
                  {tickets > 0 ? (
                    <div className="hcp-montones">
                      {montones.map((m, k) => (
                        <button key={m} type="button" className="hcp-monton" style={{ '--pila': k + 1 }} disabled={ocupado} onClick={() => echar(m)} aria-label={`Echar ${Math.min(m, tickets)} Libocoins`}>
                          <i aria-hidden="true" />+{Math.min(m, tickets)}
                        </button>
                      ))}
                      {ultimo ? (
                        <button type="button" className="hcp-monton" data-todo={ultimo === falta || undefined} style={{ '--pila': 4 }} disabled={ocupado} onClick={() => echar(ultimo)} aria-label={ultimo === falta ? `Echar lo que falta, ${ultimo} Libocoins` : `Echar ${ultimo} Libocoins`}>
                          <i aria-hidden="true" />
                          {ultimo === falta ? `Lo que falta: ${ultimo}` : `+${ultimo}`}
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : lista ? (
                <Button ancho variant="accent" disabled={ocupado} onClick={romper}>
                  {ocupado ? 'Rompiendo…' : 'Romper la hucha'}
                </Button>
              ) : null}
              <p className="hcp-nota">
                Lo que echas se queda dentro hasta que la rompas: no se saca. Cada lunes, Libo echa 1 de cada {ENGORDE.cada} que haya dentro (hasta {ENGORDE.tope}).
              </p>
            </>
          ) : (
            <p className="hcp-texto">Tu casa ya tiene todas las obras y reformas. La hucha descansa en su estantería.</p>
          )}
        </div>
      </section>
    </>
  );
}
