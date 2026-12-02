// 1.179 · «Los encargos de don Celestino» (Francisco, 30-11-2026, «Sí, así»): las tres misiones del día, de su mano. Una hoja de
// papel con él al lado (su pose según la hora y cómo vas), cada misión como un encargo con su sello de «hecho» o «Ir» a donde se
// hace, y abajo tus Plumas con la moneda de Olmo y lo que falta para la pieza. Lo de siempre: lo cuenta el servidor
// (`piso_mi_armario`), sin cifras nuevas ni migración. Sin la migración de las misiones, lo dice y no inventa nada.
import { useEffect, useMemo, useState } from 'react';
import { PanelShell } from '../../components/panels/PanelShell';
import { playUiSound } from '../../audio/uiSounds';
import { PixelControl } from '../../ui/PixelIcon';
import { PRENDAS, prendaNombre } from '../edificio/actor';
import { DIARIA_TICKETS, PLUMAS_PIEZA, missionsOf, todayKey } from '../edificio/dailyMissions';
import { PIEZAS_TOTALES } from '../edificio/miniatura';
import { oirMisiones } from '../edificio/misionesDia';
import { loadArmario } from '../edificio/service';
import { SALUDO_MS, poseCelestinoUrl, poseDeEncargos, saludoDeEncargos } from './poses';
import './encargos.css';

const reducido = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Las Plumas hacia la pieza, en nueve plumillas (una por misión). */
function Plumillas({ plumas }) {
  const llenas = Math.min(9, Math.floor(plumas / 10));
  return (
    <span className="cel-plumillas" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <i key={i} data-llena={i < llenas || undefined} />
      ))}
    </span>
  );
}

/**
 * `onIr(mision)`: lleva a donde se hace cada encargo (`leer`, `cafe`, `casino`, `albaran`, `tablon`, `visita`, `decorar`, `armario`).
 * `cargar`: cómo se pregunta al servidor (las pruebas pueden darle otro); por defecto, `piso_mi_armario` de hoy.
 */
export function EncargosCelestino({ onClose, onIr, cargar = loadArmario, ahora = null }) {
  // La hora de abrir la hoja (una vez: su pose y lo que dice no cambian solas mientras la miras)
  const [abierta] = useState(() => ahora ?? new Date());
  const dia = todayKey(abierta);
  const misiones = useMemo(() => missionsOf(dia), [dia]);
  // undefined mientras llega; null sin la migración o sin red
  const [armario, setArmario] = useState(undefined);
  const [recien, setRecien] = useState(() => !reducido());
  useEffect(() => {
    playUiSound('panel-open');
    let vivo = true;
    cargar(dia).then(
      (a) => vivo && setArmario(a ?? null),
      () => vivo && setArmario(null),
    );
    return () => {
      vivo = false;
    };
  }, [cargar, dia]);
  // Si cuentas un encargo con la hoja abierta (o vuelves a ella con Atrás desde «Ir»), su sello aparece sin volver a abrirla
  useEffect(
    () =>
      oirMisiones(({ dia: d, armario: a }) => {
        if (d === dia && a && Array.isArray(a.hechas)) setArmario(a);
        return undefined;
      }),
    [dia],
  );
  // Saluda al abrir y enseguida vuelve a lo suyo (con movimiento reducido, quieto en lo suyo)
  useEffect(() => {
    if (!recien) return undefined;
    const t = setTimeout(() => setRecien(false), SALUDO_MS);
    return () => clearTimeout(t);
  }, [recien]);

  const hechas = armario ? misiones.filter((m) => armario.hechas.includes(m.id)).length : 0;
  const total = misiones.length;
  const hora = abierta.getHours();
  const pose = poseDeEncargos({ hora, hechas, total, recienAbierta: recien });
  const proxima = armario ? (PRENDAS.find((p) => !armario.prendas.includes(p)) ?? null) : null;
  const premio = proxima ? prendaNombre(proxima) : `${DIARIA_TICKETS} Libocoins`;
  const montando = armario && Number.isInteger(armario.plumas) && (armario.piezas ?? 0) < PIEZAS_TOTALES;
  const cerrar = () => {
    playUiSound('panel-close');
    onClose();
  };
  const ir = (m) => {
    playUiSound('panel-close');
    onIr?.(m.id);
  };

  return (
    <PanelShell onClose={cerrar} label="Encargos de don Celestino" variant="port-sheet">
      <div className="cel-encargos" data-pose={pose}>
        <header className="cel-encargos__cab">
          {/* 1.189 · El mismo nombre en el Menú y en el ordenador (docs/qa/app-intuitiva.md §7) */}
          <h2 className="cel-encargos__pestana">Encargos de don Celestino</h2>
          <button type="button" className="cel-encargos__cerrar" onClick={cerrar} aria-label="Cerrar los encargos">
            <PixelControl name="close" />
          </button>
        </header>
        <div className="cel-encargos__el">
          <img className="cel-encargos__pose" src={poseCelestinoUrl(pose)} alt="" width={165} height={134} draggable={false} />
          <p className="cel-encargos__bocadillo" aria-live="polite">
            {armario === undefined ? 'Un momento, que busco la libreta…' : armario === null ? 'Hoy no encuentro la libreta de encargos. Vuelve en un rato.' : saludoDeEncargos({ hora, hechas, total })}
          </p>
        </div>
        {armario && (
          <>
            <ol className="cel-encargos__lista" aria-label={`Encargos de hoy, ${hechas} de ${total} hechos`}>
              {misiones.map((m, i) => {
                const hecha = armario.hechas.includes(m.id);
                return (
                  <li key={m.id} className="cel-encargo" data-hecha={hecha || undefined}>
                    <span className="cel-encargo__num" aria-hidden="true">
                      {i + 1}
                    </span>
                    <span className="cel-encargo__texto">
                      <strong>{m.texto}</strong>
                      <small>{m.donde}</small>
                    </span>
                    {hecha ? (
                      <span className="cel-encargo__sello">Hecho</span>
                    ) : (
                      <button type="button" className="cel-encargo__ir" onClick={() => ir(m)} aria-label={`Ir: ${m.texto.toLowerCase()}`}>
                        Ir
                      </button>
                    )}
                  </li>
                );
              })}
            </ol>
            <p className="cel-encargos__premio">
              Cada encargo, <strong>+10 Plumas</strong>. {hechas === total ? 'El premio de los tres de hoy ya es tuyo.' : `Con los tres, ${premio}.`}
            </p>
            <footer className="cel-encargos__plumas">
              <img src="/assets/libo/plumas-48.webp" alt="" width={32} height={32} />
              {montando ? (
                <span>
                  <strong>
                    {Math.min(armario.plumas, PLUMAS_PIEZA)} de {PLUMAS_PIEZA} Plumas
                  </strong>
                  <small>para la próxima pieza de tu miniatura</small>
                  <Plumillas plumas={armario.plumas} />
                </span>
              ) : (
                <span>
                  <strong>{armario.plumas ?? 0} Plumas</strong>
                  <small>guardadas para las miniaturas que vengan</small>
                </span>
              )}
            </footer>
          </>
        )}
      </div>
    </PanelShell>
  );
}
