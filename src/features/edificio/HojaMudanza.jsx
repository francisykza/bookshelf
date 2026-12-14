// 1.250 · Las tres hojas de la mudanza (SPEC §250; maqueta aprobada por Francisco el 14-12-2026, «Sí, constrúyela»): «Vivir con
// Bruno» (tu ventana, tu puerta y pedírselo), «Ana quiere vivir aquí» (contestar de un toque) y «Ya vives con Bruno». Tu piso no se
// toca en ninguna: es de tu cuenta, y aquí solo cambia de edificio.
import { useEffect, useId, useRef, useState } from 'react';
import { playUiSound } from '../../audio/uiSounds';
import { ReaderAvatar } from '../../components/avatars/ReaderAvatar';
import { Button, EsquinasLaton, ModalShell } from '../../components/ui';
import { cachedMyPiso, loadMyPiso } from './myPiso';
import { doorLabel } from './service';
import { MOTIVOS_PUERTAS, abrirHoja, avisarMudanza, misPeticiones, puertasDeAmigo, quitarPeticion, recordarPuerta, responderPeticion, vivirCon } from './vivirCon';
import { windowPictures } from './windowView';
import './vivir-con.css';

// Los 14 × 22 píxeles de cada ventana de la fachada
const W = 14;
const H = 22;

/** Tus dos ventanas tal como se ven desde la calle, con lo que tienes puesto (el mismo dibujo que la fachada). */
function TuVentana({ userId }) {
  const ref = useRef(null);
  const [room, setRoom] = useState(() => cachedMyPiso(userId)?.room ?? null);
  useEffect(() => {
    if (room) return undefined;
    let vivo = true;
    loadMyPiso(userId).then(
      (p) => vivo && setRoom(p?.room ?? null),
      () => {},
    );
    return () => {
      vivo = false;
    };
  }, [room, userId]);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx || !room) return;
    windowPictures(room, W, H).forEach((pic, i) => {
      const x = 6 + i * (W + 8);
      ctx.fillStyle = '#2b1a12';
      ctx.fillRect(x - 1, 4, W + 2, H + 2);
      ctx.putImageData(new ImageData(new Uint8ClampedArray(pic.buffer.slice(0)), W, H), x, 5);
    });
  }, [room]);
  return (
    <span className="mz-ventana" aria-hidden="true">
      <canvas ref={ref} width={W * 2 + 20} height={H + 10} />
    </span>
  );
}

function Pedir({ hoja, userId, onCerrar }) {
  const { user_id: amigo, alias } = hoja.amigo;
  const id = useId();
  const [v, setV] = useState(null);
  const [puerta, setPuerta] = useState(null);
  const [pedida, setPedida] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState('');

  const mirar = () =>
    puertasDeAmigo(amigo).then((d) => {
      setV(d ?? { motivo: 'no_se_puede' });
      setPedida(d?.pedida ?? null);
      const libres = (d?.puertas ?? []).filter((p) => p.libre);
      // De entrada, tu puerta de siempre si está libre (no hay que elegir nada para seguir)
      setPuerta((antes) => [antes, cachedMyPiso(userId)?.puerta].find((x) => libres.some((p) => p.puerta === x)) ?? libres[0]?.puerta ?? null);
    });
  const cargar = () => {
    setFallo('');
    mirar().catch((e) => setFallo(e.message || 'No se ha podido mirar su edificio.'));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(cargar, []);

  const hacer = async (fn) => {
    setOcupado(true);
    setFallo('');
    try {
      await fn();
    } catch (e) {
      setFallo(e.message || 'No se ha podido. Prueba otra vez.');
      // La puerta puede haberse ocupado mientras tanto
      await mirar().catch(() => {});
    } finally {
      setOcupado(false);
    }
  };
  const pedir = () =>
    hacer(async () => {
      const r = await vivirCon(amigo, puerta);
      playUiSound('save-success');
      if (r.mudado) {
        recordarPuerta(userId, r.puerta);
        abrirHoja({ tipo: 'hecho', alias, puerta: r.puerta });
      } else setPedida(r.puerta);
      avisarMudanza();
    });
  const retirar = () =>
    hacer(async () => {
      const p = await misPeticiones();
      if (p?.enviada) await quitarPeticion(p.enviada.id);
      setPedida(null);
      avisarMudanza();
    });

  if (!v)
    return fallo ? (
      <>
        <p role="alert">{fallo}</p>
        <Button variant="secondary" ancho onClick={cargar}>
          Probar otra vez
        </Button>
      </>
    ) : (
      <p role="status">Mirando qué puertas quedan…</p>
    );
  if (v.motivo)
    return (
      <>
        <p>{MOTIVOS_PUERTAS[v.motivo] ?? MOTIVOS_PUERTAS.no_se_puede}</p>
        <Button variant="secondary" ancho onClick={onCerrar}>
          Entendido
        </Button>
      </>
    );
  if (pedida)
    return (
      <>
        <div className="mz-fila">
          <TuVentana userId={userId} />
          <p role="status">
            Le has pedido el <b>{doorLabel(pedida)}</b>. Le sale en sus avisos: en cuanto diga que sí, te mudas con tu piso montado.
          </p>
        </div>
        <p className="mz-nota">Hasta entonces sigues en tu casa de siempre.</p>
        {fallo && <p role="alert">{fallo}</p>}
        <div className="mz-dos">
          <Button variant="secondary" disabled={ocupado} onClick={retirar}>
            Retirarlo
          </Button>
          <Button disabled={ocupado} onClick={onCerrar}>
            Entendido
          </Button>
        </div>
      </>
    );
  return (
    <>
      <div className="mz-fila">
        <TuVentana userId={userId} />
        <p>
          <b>Tu piso viaja contigo</b>, tal como está: muebles, paredes, terracita y galería.
        </p>
      </div>
      <p className="mz-rotulo" id={id}>
        Elige tu puerta
      </p>
      <div className="mz-puertas" role="radiogroup" aria-labelledby={id}>
        {v.puertas.map((p) => (
          <button
            key={p.puerta}
            type="button"
            role="radio"
            aria-checked={p.puerta === puerta}
            aria-label={`${doorLabel(p.puerta)}: ${p.libre ? 'libre' : `vive ${p.alias ?? 'un vecino'}`}`}
            disabled={!p.libre || ocupado}
            className="mz-puerta"
            onClick={() => setPuerta(p.puerta)}
          >
            <b>{doorLabel(p.puerta)}</b>
            <span>{p.libre ? 'Libre' : (p.alias ?? 'Ocupada')}</span>
          </button>
        ))}
      </div>
      {v.dejas > 0 && <p className="mz-nota">Dejas tu edificio de ahora. Tus vecinos de allí siguen siendo tus amigos.</p>}
      {fallo && <p role="alert">{fallo}</p>}
      <Button ancho disabled={ocupado || !puerta} onClick={pedir}>
        {v.invitado ? (ocupado ? 'Mudándote…' : `Mudarme al ${puerta ? doorLabel(puerta) : ''}`) : `Pedírselo a ${alias}`}
      </Button>
      <p className="mz-nota">{v.invitado ? `${alias} ya te ha invitado: te mudas al momento.` : `Te mudas cuando ${alias} diga que sí.`}</p>
    </>
  );
}

function Responder({ hoja, onCerrar, onCalle }) {
  const p = hoja.peticion;
  const nombre = p.alias ?? 'Un amigo';
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState('');
  const entra = hoja.entra;
  const contestar = async (si) => {
    setOcupado(true);
    setFallo('');
    try {
      const r = await responderPeticion(p.id, si);
      if (si) {
        playUiSound('save-success');
        abrirHoja({ ...hoja, entra: r.puerta });
      } else onCerrar();
      avisarMudanza();
    } catch (e) {
      setFallo(e.message || 'No se ha podido. Prueba otra vez.');
    } finally {
      setOcupado(false);
    }
  };
  if (entra)
    return (
      <>
        <p role="status">
          <b>{nombre}</b> ya vive en el {doorLabel(entra)}, con su piso montado.
        </p>
        <div className="mz-dos">
          <Button variant="secondary" onClick={onCerrar}>
            Entendido
          </Button>
          <Button onClick={onCalle}>Ver la calle</Button>
        </div>
      </>
    );
  return (
    <>
      <div className="mz-fila">
        <ReaderAvatar userId={p.de} avatarId={p.avatar_id} alias={nombre} size="review" decorative />
        <p>
          <b>{nombre}</b> te pide el {doorLabel(p.puerta)} de tu edificio. Vendrá con su piso montado.
        </p>
      </div>
      {fallo && <p role="alert">{fallo}</p>}
      <div className="mz-dos">
        <Button variant="secondary" disabled={ocupado} onClick={() => contestar(false)}>
          Ahora no
        </Button>
        <Button disabled={ocupado} onClick={() => contestar(true)}>
          Sí, que venga
        </Button>
      </div>
    </>
  );
}

export default function HojaMudanza({ hoja, userId, onCerrar, onCalle, onPiso }) {
  const irY = (fn) => () => {
    onCerrar();
    fn?.();
  };
  const titulo = hoja.tipo === 'pedir' ? `Vivir con ${hoja.amigo.alias}` : hoja.tipo === 'responder' ? `${hoja.peticion.alias ?? 'Un amigo'} ${hoja.entra ? 'ya vive aquí' : 'quiere vivir aquí'}` : `Ya vives con ${hoja.alias ?? 'tu amigo'}`;
  return (
    <ModalShell abierto titulo={titulo} onCerrar={onCerrar} className="mz-hoja" adorno={<EsquinasLaton />}>
      <div className="mz-cuerpo" data-hoja={hoja.tipo}>
        {hoja.tipo === 'pedir' && <Pedir hoja={hoja} userId={userId} onCerrar={onCerrar} />}
        {hoja.tipo === 'responder' && <Responder hoja={hoja} onCerrar={onCerrar} onCalle={irY(onCalle)} />}
        {hoja.tipo === 'hecho' && (
          <>
            <div className="mz-fila">
              <TuVentana userId={userId} />
              <p>
                Tu puerta es el <b>{doorLabel(hoja.puerta)}</b>. Tus muebles están donde los dejaste.
              </p>
            </div>
            <div className="mz-dos">
              <Button variant="secondary" onClick={irY(onCalle)}>
                Ver la calle
              </Button>
              <Button onClick={irY(onPiso)}>Entrar en mi piso</Button>
            </div>
            <p className="mz-nota">¿Cambias de idea? «Volver a vivir por mi cuenta», en el telefonillo. Tu piso también vuelve igual.</p>
          </>
        )}
      </div>
    </ModalShell>
  );
}
