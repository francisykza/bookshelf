// 1.179 · Don Celestino se asoma en tu piso cuando tiene algo que decir (Francisco, 30-11-2026: «me gustaria que don celestino
// apareciera fuera como libo» y, al verlo fijo en una esquina, «siento que así pierde importancia libo, y, se satura un poco la
// vista»; eligió «Que se asome»). Libo es el único fijo. Celestino sale por el borde izquierdo, sobre la barra, solo un rato:
// - al entrar en tu piso con encargos pendientes, una vez al día en este dispositivo, asomándose tras su poste con lo que queda;
// - al contarse una misión, alegrándose (o saltando, con la última) con su bocadillo; mientras está montado aquí, el papelito de
//   arriba (AvisoCelestino.jsx) no baja.
// Tocándole mientras está, sus encargos. Con movimiento reducido aparece y se va sin deslizarse. Sin la migración de las misiones,
// no sale.
import { useCallback, useEffect, useRef, useState } from 'react';
import { missionsOf, todayKey } from '../edificio/dailyMissions';
import { oirMisiones } from '../edificio/misionesDia';
import { loadArmario } from '../edificio/service';
import { AVISO_MS, celestinoEnEsquina, textoDelAviso } from './aviso';
import { poseCelestinoUrl, poseDelAviso, saludoDelAsomo } from './poses';
import './encargos.css';

/** Cuánto se queda asomado al saludar (ms) y cuánto tarda en irse. */
export const ASOMO_MS = 6500;
const SALIDA_MS = 450;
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

// Lo último que se sabe de tus encargos de hoy (se desmonta al abrir una hoja y se vuelve a montar al cerrarla)
let recordado = null;

/** `onAbrir`: abre sus encargos. `cargar`: cómo se pregunta al servidor (por defecto, `piso_mi_armario` de hoy). */
export function CelestinoRincon({ onAbrir, cargar = loadArmario }) {
  const [dia] = useState(() => todayKey());
  // undefined mientras llega; null sin la migración o sin red
  const [armario, setArmario] = useState(() => (recordado?.dia === dia ? recordado.armario : undefined));
  // Lo que está diciendo ahora (null: no está a la vista)
  const [vista, setVista] = useState(null);
  const [saliendo, setSaliendo] = useState(false);
  const relojes = useRef([]);

  const asomarse = useCallback((v, ms) => {
    relojes.current.forEach(clearTimeout);
    setSaliendo(false);
    setVista({ ...v, id: Date.now() });
    relojes.current = [
      setTimeout(() => setSaliendo(true), ms - SALIDA_MS),
      setTimeout(() => {
        setVista(null);
        setSaliendo(false);
      }, ms),
    ];
  }, []);
  useEffect(() => () => relojes.current.forEach(clearTimeout), []);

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

  const misiones = missionsOf(dia);
  const hechas = armario ? misiones.filter((m) => armario.hechas?.includes(m.id)).length : 0;
  const quedan = misiones.length - hechas;

  // Al entrar con encargos pendientes, una vez al día: se asoma tras su poste a recordártelos
  const cargado = Boolean(armario);
  const pendientes = cargado && quedan > 0;
  useEffect(() => {
    if (!pendientes || (leerAsomo() ?? '') >= dia) return undefined;
    const t = setTimeout(() => {
      apuntarAsomo(dia);
      asomarse({ tipo: 'saludo', pose: 'asoma', texto: saludoDelAsomo({ quedan, total: misiones.length }) }, ASOMO_MS);
    }, 1200);
    return () => clearTimeout(t);
    // Solo al saberse por primera vez que hay pendientes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendientes, dia, asomarse]);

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
      asomarse({ tipo: 'aviso', pose: poseDelAviso(a), titulo: a.titulo, texto: a.texto }, AVISO_MS);
      return undefined;
    });
    return () => {
      soltar();
      dejar();
    };
  }, [dia, asomarse]);

  if (!armario || !vista) return null;
  return (
    <div className="cel-rincon" data-pose={vista.pose} data-tipo={vista.tipo} data-sale={saliendo || undefined}>
      <p key={vista.id} className="cel-rincon__bocadillo" role="status" aria-live="polite">
        {vista.titulo && <strong>{vista.titulo}</strong>}
        <span>{vista.texto}</span>
      </p>
      <button type="button" className="cel-rincon__el" onClick={onAbrir} aria-label={quedan > 0 ? `Don Celestino: tus encargos de hoy (quedan ${quedan})` : 'Don Celestino: tus encargos de hoy (hechos los tres)'}>
        <img key={vista.id} src={poseCelestinoUrl(vista.pose)} alt="" width={124} height={100} draggable={false} />
      </button>
    </div>
  );
}
