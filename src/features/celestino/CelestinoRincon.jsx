// 1.179 · Don Celestino se asoma en tu piso cuando tiene algo que decir (Francisco, 30-11-2026: «me gustaria que don celestino
// apareciera fuera como libo» y, al verlo fijo en una esquina, «siento que así pierde importancia libo, y, se satura un poco la
// vista»; eligió «Que se asome»). Libo es el único fijo. Celestino sale por el borde izquierdo, sobre la barra, solo un rato:
// - al entrar en tu piso con encargos pendientes, una vez al día en este dispositivo, asomándose tras su poste con lo que queda;
// - al contarse una misión, alegrándose (o saltando, con la última) con su bocadillo; mientras está montado aquí, el papelito de
//   arriba (AvisoCelestino.jsx) no baja.
// Tocándole mientras está, sus encargos. Con movimiento reducido aparece y se va sin deslizarse. Sin la migración de las misiones,
// no sale.
// 1.181 · «De visita» (Francisco, 30-11-2026: «le buscaría otro lugar en la pantalla para que tenerlo sea divertido pero ni sature
// ni quede poco orgánico»; de tres maquetas eligió la A): ya no se asoma tras un poste; entra andando por el suelo de tu piso desde
// la izquierda (su pose «camina»), se para con la pose del momento y su bocadillo, y se va andando de espaldas por donde vino.
import { useCallback, useEffect, useRef, useState } from 'react';
import { misionesDeHoy, todayKey } from '../edificio/dailyMissions';
import { oirMisiones } from '../edificio/misionesDia';
import { loadArmario } from '../edificio/service';
import { AVISO_MS, celestinoEnEsquina, textoDelAviso } from './aviso';
import { poseCelestinoUrl, poseDelAviso, saludoDelAsomo } from './poses';
import './encargos.css';

/** Cuánto se queda parado al saludar (ms), cuánto tarda en llegar andando y cuánto en irse. */
export const ASOMO_MS = 6500;
export const LLEGA_MS = 1300;
export const VA_MS = 1100;
const reducido = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const CLAVE_ASOMO = 'bookshelf:celestino-asomo';

const leerAsomo = () => {
  try {
    return localStorage.getItem(CLAVE_ASOMO);
  } catch {
    return null;
  }
};
const apuntarAsomo = (dia) => {
  try {
    localStorage.setItem(CLAVE_ASOMO, dia);
  } catch {
    // Sin almacenamiento, puede volver a asomarse otro rato: no pasa nada
  }
};

// 1.237 (Francisco, 9-12-2026: «Cuando llegas se solapa lo que te dice libo con las misiones de celestino»): Libo habla con su
// bocadillo o con la guía; mientras tanto don Celestino espera, y si Libo se pone a hablar con él a la vista, se va antes.
// 1.238: y la fiesta de los Libocoins de LiboPremium (`.socio-lluvia`), que también es de Libo
const LIBO_HABLA = '.libo-bocadillo, .libo-guia, .socio-lluvia';
export const liboHablando = () => typeof document !== 'undefined' && Boolean(document.querySelector(LIBO_HABLA));
const CALLADO_MS = 900;

// Lo último que se sabe de tus encargos de hoy (se desmonta al abrir una hoja y se vuelve a montar al cerrarla)
let recordado = null;

/** `onAbrir`: abre sus encargos. `cargar`: cómo se pregunta al servidor (por defecto, `piso_mi_armario` de hoy). */
export function CelestinoRincon({ onAbrir, cargar = loadArmario }) {
  const [dia] = useState(() => todayKey());
  // undefined mientras llega; null sin la migración o sin red
  const [armario, setArmario] = useState(() => (recordado?.dia === dia ? recordado.armario : undefined));
  // Lo que está diciendo ahora (null: no está a la vista)
  const [vista, setVista] = useState(null);
  // Por dónde va la visita: 'llega' (andando), 'esta' (parado, con su bocadillo) o 'va' (andando de vuelta)
  const [fase, setFase] = useState(null);
  const faseActual = useRef(null);
  const relojes = useRef([]);

  const asomarse = useCallback((v, ms) => {
    relojes.current.forEach(clearTimeout);
    const cambia = (f) => {
      faseActual.current = f;
      setFase(f);
    };
    // Si ya está aquí parado (otro aviso seguido), no vuelve a entrar: solo cambia lo que dice
    const llega = reducido() || faseActual.current === 'esta' || faseActual.current === 'llega' ? 0 : LLEGA_MS;
    const va = reducido() ? 160 : VA_MS;
    setVista({ ...v, id: Date.now() });
    cambia(llega ? 'llega' : 'esta');
    relojes.current = [
      ...(llega ? [setTimeout(() => cambia('esta'), llega)] : []),
      setTimeout(() => cambia('va'), llega + ms),
      setTimeout(() => {
        setVista(null);
        cambia(null);
      }, llega + ms + va),
    ];
  }, []);
  useEffect(() => () => relojes.current.forEach(clearTimeout), []);
  // Lo que espera a que Libo se calle (el último aviso manda) y se va si Libo empieza a hablar con él a la vista
  const esperando = useRef(null);
  const cuandoCalle = useCallback(
    (v, ms) => {
      clearInterval(esperando.current);
      let callado = 0;
      const mira = () => {
        callado = liboHablando() ? 0 : callado + 300;
        if (callado < CALLADO_MS) return;
        clearInterval(esperando.current);
        esperando.current = null;
        asomarse(v, ms);
      };
      esperando.current = setInterval(mira, 300);
    },
    [asomarse],
  );
  useEffect(() => () => clearInterval(esperando.current), []);
  useEffect(() => {
    if (fase !== 'llega' && fase !== 'esta') return undefined;
    const id = setInterval(() => {
      if (!liboHablando()) return;
      clearInterval(id);
      relojes.current.forEach(clearTimeout);
      faseActual.current = 'va';
      setFase('va');
      relojes.current = [
        setTimeout(() => {
          setVista(null);
          faseActual.current = null;
          setFase(null);
        }, reducido() ? 160 : VA_MS),
      ];
    }, 300);
    return () => clearInterval(id);
  }, [fase]);
  // Las poses de la visita, ya cargadas: al pararse no se queda un instante en blanco
  useEffect(() => {
    for (const p of ['camina', 'saluda', 'celebra', 'salta']) new Image().src = poseCelestinoUrl(p);
  }, []);

  useEffect(() => {
    let vivo = true;
    cargar(dia).then(
      (a) => {
        if (a) recordado = { dia, armario: a };
        if (vivo) setArmario((antes) => a ?? antes ?? null);
      },
      () => vivo && setArmario((antes) => antes ?? null),
    );
    return () => {
      vivo = false;
    };
  }, [cargar, dia]);

  const misiones = misionesDeHoy(dia, armario);
  const hechas = armario ? misiones.filter((m) => armario.hechas?.includes(m.id)).length : 0;
  const quedan = misiones.length - hechas;

  // Al entrar con encargos pendientes, una vez al día: se asoma tras su poste a recordártelos
  const cargado = Boolean(armario);
  const pendientes = cargado && quedan > 0;
  useEffect(() => {
    if (!pendientes || (leerAsomo() ?? '') >= dia) return undefined;
    const t = setTimeout(() => {
      apuntarAsomo(dia);
      cuandoCalle({ tipo: 'saludo', pose: 'saluda', texto: saludoDelAsomo({ quedan, total: misiones.length }) }, ASOMO_MS);
    }, 1200);
    return () => clearTimeout(t);
    // Solo al saberse por primera vez que hay pendientes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendientes, dia, cuandoCalle]);

  // Los avisos de las misiones, desde aquí mientras estás en tu piso
  useEffect(() => {
    const soltar = celestinoEnEsquina();
    const dejar = oirMisiones((evento) => {
      if (evento?.dia === dia && Array.isArray(evento.armario?.hechas)) {
        recordado = { dia, armario: evento.armario };
        setArmario(evento.armario);
      }
      const a = textoDelAviso(evento);
      if (!a) return undefined;
      // Si ya está a la vista, cambia lo que dice al momento; si no, espera a que Libo se calle
      if (faseActual.current === 'esta' || faseActual.current === 'llega') asomarse({ tipo: 'aviso', pose: poseDelAviso(a), titulo: a.titulo, texto: a.texto }, AVISO_MS);
      else cuandoCalle({ tipo: 'aviso', pose: poseDelAviso(a), titulo: a.titulo, texto: a.texto }, AVISO_MS);
      return undefined;
    });
    return () => {
      soltar();
      dejar();
    };
  }, [dia, asomarse, cuandoCalle]);

  if (!armario || !vista || !fase) return null;
  // Andando, su pose «camina» (de vuelta, de espaldas: la misma, mirando a la izquierda); parado, la del momento
  const pose = fase === 'esta' ? vista.pose : 'camina';
  return (
    <div className="cel-rincon" data-pose={vista.pose} data-tipo={vista.tipo} data-fase={fase} data-sale={fase === 'va' || undefined}>
      {fase !== 'llega' && (
        <p key={vista.id} className="cel-rincon__bocadillo" role="status" aria-live="polite">
          {vista.titulo && <strong>{vista.titulo}</strong>}
          <span>{vista.texto}</span>
        </p>
      )}
      <button type="button" className="cel-rincon__el" onClick={onAbrir} aria-label={quedan > 0 ? `Don Celestino: tus encargos de hoy (quedan ${quedan})` : 'Don Celestino: tus encargos de hoy (hechos los tres)'}>
        <img key={`${vista.id}-${pose}`} src={poseCelestinoUrl(pose)} data-pose={pose} alt="" width={124} height={100} draggable={false} />
      </button>
    </div>
  );
}
