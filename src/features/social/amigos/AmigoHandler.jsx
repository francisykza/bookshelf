// 1.183 · El enlace de amigo (`/#amigo=ABCDEFGH`, docs/qa/app-intuitiva.md §5; Francisco, 30-11-2026, «Sí, así»). Como el de la
// llave (LlaveHandler): el código sale de la barra de direcciones en cuanto se lee y no se añade a nadie sin decirlo. Quien llega
// sin cuenta o sin la comunidad activada no lo pierde: se queda guardado en el dispositivo (7 días) y la hoja vuelve a salir cuando
// ya se puede usar. Va en el arranque de la app: aquí solo `anadir.js` y el servicio de amigos; la hoja se carga aparte.
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useCommunity } from '../hooks/useCommunity';
import { buscarCodigo, loadAmigos } from '../services/amigos';
import { amigoDeHash, amigoPendiente, guardarAmigoPendiente, olvidarAmigoPendiente, relacionCon } from './anadir';

const HojaAmigo = lazy(() => import('./HojaAmigo'));

const FALTA = {
  sesion: 'Inicia sesión en «Tu cuenta» para añadir a quien te ha pasado su enlace.',
  comunidad: 'Para añadir amigos, activa «Participar en la comunidad» en «Mi Perfil & Avatar».',
};

export function AmigoHandler({ onAbrirAmigos }) {
  const community = useCommunity();
  const { status, member, userId, load, setFollow } = community;
  // Recién llegado por el enlace (se avisa aunque aún no se pueda usar) o guardado de antes (solo si ya se puede)
  const [enlace, setEnlace] = useState(() => {
    const deEnlace = amigoDeHash(globalThis.location?.hash);
    if (deEnlace) {
      guardarAmigoPendiente(deEnlace);
      return { codigo: deEnlace, reciente: true };
    }
    const guardado = amigoPendiente();
    return guardado ? { codigo: guardado, reciente: false } : null;
  });
  const [nota, setNota] = useState(null); // { texto } | { hecho } | { persona, quiere }
  const pedido = useRef(false);

  useEffect(() => {
    if (enlace?.reciente) history.replaceState(history.state, '', window.location.pathname + window.location.search);
  }, [enlace]);

  useEffect(() => {
    if (enlace && status === 'idle') load();
  }, [enlace, status, load]);

  // Sin cuenta o sin comunidad: se guarda y, si acaba de llegar, se dice qué falta
  useEffect(() => {
    if (!enlace) return;
    const falta = status === 'signed-out' || status === 'off' ? 'sesion' : status === 'ready' && !member ? 'comunidad' : null;
    if (!falta) return;
    if (enlace.reciente) setNota({ texto: `${FALTA[falta]} El enlace se queda guardado en este dispositivo.` });
    setEnlace(null);
  }, [enlace, status, member]);

  // Con todo listo: de quién es y qué es ya para ti
  useEffect(() => {
    if (!enlace || status !== 'ready' || !member || pedido.current) return;
    pedido.current = true;
    const { codigo, reciente } = enlace;
    setEnlace(null);
    Promise.all([buscarCodigo(codigo), loadAmigos().catch(() => null)])
      .then(([p, d]) => {
        // Tu propio código no lo devuelve la búsqueda (es tuyo): se reconoce por el que trae tu agenda
        if (d?.codigo === codigo || p?.user_id === userId) {
          olvidarAmigoPendiente();
          return reciente ? setNota({ texto: 'Es tu propio enlace: pásaselo a quien quieras para que te añada.' }) : null;
        }
        if (!p?.user_id) {
          olvidarAmigoPendiente();
          return setNota({ texto: 'Ese enlace no es de nadie que puedas ver: puede que haya cambiado su perfil.' });
        }
        const rel = relacionCon(d, p.user_id, userId);
        if (rel === 'amigo' || rel === 'esperando') {
          olvidarAmigoPendiente();
          return setNota({ texto: rel === 'amigo' ? `Ya sois amigos ${p.alias} y tú.` : `Ya has añadido a ${p.alias}: cuando te añada, seréis amigos.` });
        }
        return setNota({ persona: p, quiere: rel === 'quiere' });
      })
      .catch(() => {
        // Sin la migración de Amigos (o sin red), el enlace se queda para otro momento, sin molestar
      })
      .finally(() => {
        pedido.current = false;
      });
  }, [enlace, status, member, userId]);

  if (!nota) return null;
  const cerrar = () => setNota(null);

  if (nota.persona) {
    const p = nota.persona;
    return (
      <Suspense fallback={null}>
        <HojaAmigo
          persona={p}
          onAnadir={async () => {
            await setFollow(p.user_id, true);
            olvidarAmigoPendiente();
            setNota({ hecho: nota.quiere ? `Ya sois amigos ${p.alias} y tú.` : `Has añadido a ${p.alias}. Le ha llegado un aviso: cuando te añada, seréis amigos.` });
          }}
          onAhoraNo={() => {
            olvidarAmigoPendiente();
            cerrar();
          }}
        />
      </Suspense>
    );
  }

  return (
    <div className="invite-toast paper-sheet llave-toast" role="status" data-amigo={nota.hecho ? 'hecho' : 'aviso'}>
      <p>{nota.hecho ?? nota.texto}</p>
      <div className="llave-toast__acciones">
        {nota.hecho && onAbrirAmigos && (
          <button
            type="button"
            className="social-btn"
            onClick={() => {
              cerrar();
              onAbrirAmigos();
            }}
          >
            Ver mis amigos
          </button>
        )}
        <button type="button" className="social-btn" onClick={cerrar}>
          Entendido
        </button>
      </div>
    </div>
  );
}
