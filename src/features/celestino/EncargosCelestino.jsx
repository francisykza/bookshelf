// 1.179 · «Los encargos de don Celestino» (Francisco, 30-11-2026, «Sí, así»): las tres misiones del día, de su mano. Una hoja de
// papel con él al lado (su pose según la hora y cómo vas), cada misión como un encargo con su sello de «hecho» o «Ir» a donde se
// hace, y abajo tus Plumas con la moneda de Olmo y lo que falta para la pieza. Lo de siempre: lo cuenta el servidor
// (`piso_mi_armario`), sin cifras nuevas ni migración. Sin la migración de las misiones, lo dice y no inventa nada.
// 1.195 · Encima de tus Plumas, la miniatura que montas con «Cambiar», que abre «¿Qué miniatura montas?» (SelectorMiniaturas.jsx):
// elegirla, verla en tu piso y cambiar Libocoins por Plumas.
import { useEffect, useState } from 'react';
import { PanelShell } from '../../components/panels/PanelShell';
import { playUiSound } from '../../audio/uiSounds';
import { PixelControl } from '../../ui/PixelIcon';
import { PRENDAS, prendaNombre } from '../edificio/actor';
import { DIARIA_TICKETS, PLUMAS_LEER, PLUMAS_MISION, PLUMAS_PIEZA, misionesDeHoy, plumasDe, todayKey } from '../edificio/dailyMissions';
import { oirMisiones, publicarMision } from '../edificio/misionesDia';
import { cambiarPlumas, elegirMiniatura, loadArmario, pedirOtroEncargo } from '../edificio/service';
import { EncargoSemana } from './EncargoSemana';
import { useSaldoLibo } from '../libo/useSaldoLibo';
import { Pips, SelectorMiniaturas } from './SelectorMiniaturas';
import { dibujoMiniatura, nombreMiniatura } from './miniaturasHoja';
import { SALUDO_MS, poseCelestinoUrl, poseDeEncargos, saludoDeEncargos } from './poses';
import './encargos.css';

const reducido = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Las Plumas hacia la pieza, una plumilla por misión (nueve para 90; desde la 1.195, quince para las de 150). */
function Plumillas({ plumas, de = PLUMAS_PIEZA }) {
  const n = Math.max(1, Math.round(de / 10));
  const llenas = Math.min(n, Math.floor(plumas / 10));
  return (
    <span className="cel-plumillas" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <i key={i} data-llena={i < llenas || undefined} />
      ))}
    </span>
  );
}

/**
 * `onIr(mision)`: lleva a donde se hace cada encargo (`leer`, `cafe`, `casino`, `albaran`, `tablon`, `visita`, `decorar`, `armario`).
 * `cargar`: cómo se pregunta al servidor (las pruebas pueden darle otro); por defecto, `piso_mi_armario` de hoy. 1.195: `elegir` y
 * `cambiar`, lo mismo para elegir miniatura y cambiar Libocoins por Plumas; `onVer(serie)`, «Ver en tu piso» (sin ella, no sale);
 * `vista`: con qué hoja se abre ('encargos' o 'elegir', al volver de verla en tu piso).
 */
export function EncargosCelestino({ onClose, onIr, cargar = loadArmario, elegir = elegirMiniatura, cambiar = cambiarPlumas, otro = pedirOtroEncargo, onVer = null, vista: vistaInicial = 'encargos', ahora = null }) {
  // La hora de abrir la hoja (una vez: su pose y lo que dice no cambian solas mientras la miras)
  const [abierta] = useState(() => ahora ?? new Date());
  const dia = todayKey(abierta);
  // undefined mientras llega; null sin la migración o sin red
  const [armario, setArmario] = useState(undefined);
  // 1.217 · Tus tres de hoy, con el encargo que hayas cambiado
  const misiones = misionesDeHoy(dia, armario);
  const [recien, setRecien] = useState(() => !reducido());
  const [vista, setVista] = useState(vistaInicial);
  // Lo que se está pidiendo (la serie que eliges o 'cambio') y lo que ha dicho el servidor si no ha salido
  const [ocupado, setOcupado] = useState(null);
  const [aviso, setAviso] = useState(null);
  const { tickets: saldo } = useSaldoLibo(vista === 'elegir');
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
  const montando = armario && Number.isInteger(armario.plumas) && Boolean(armario.montando);
  const precio = armario?.precio ?? PLUMAS_PIEZA;
  /** Pide al servidor (elegir o cambiar); lo nuevo, también a quien escuche (si llega una pieza, tu piso abre su caja). */
  const pedir = async (que, fn) => {
    setOcupado(que);
    setAviso(null);
    try {
      const a = await fn();
      playUiSound('save-success');
      setArmario(a);
      publicarMision({ mision: null, dia, armario: a });
    } catch (e) {
      setAviso(e?.message || 'No ha salido. Prueba otra vez en un rato.');
    } finally {
      setOcupado(null);
    }
  };
  const abrirElegir = () => {
    playUiSound('panel-open');
    setAviso(null);
    setVista('elegir');
  };
  const cerrar = () => {
    playUiSound('panel-close');
    onClose();
  };
  const ir = (m) => {
    playUiSound('panel-close');
    onIr?.(m.id);
  };

  if (vista === 'elegir' && armario?.elegir)
    return (
      <PanelShell onClose={cerrar} label="¿Qué miniatura montas?" variant="port-sheet">
        <SelectorMiniaturas
          armario={armario}
          saldo={saldo}
          ocupado={ocupado}
          aviso={aviso}
          onElegir={(serie) => pedir(serie, () => elegir(serie, dia))}
          onCambiar={(n) => pedir('cambio', () => cambiar(n, dia))}
          onVer={onVer}
          onAtras={() => {
            playUiSound('panel-close');
            setVista('encargos');
          }}
          onCerrar={cerrar}
        />
      </PanelShell>
    );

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
                      <small>
                        {m.donde} · <b>+{plumasDe(m.id)}</b>
                      </small>
                    </span>
                    {hecha ? (
                      <span className="cel-encargo__sello">Hecho</span>
                    ) : (
                      <span className="cel-encargo__botones">
                        {/* 1.217 · «Otro encargo»: uno de los que rotan, una vez al día (piso_diaria_otra) */}
                        {armario.otra && m.id !== 'leer' && (
                          <button type="button" className="cel-encargo__otro" disabled={Boolean(ocupado)} onClick={() => pedir('otro', () => otro(m.id, dia))} aria-label={`Pedir otro encargo en lugar de «${m.texto.toLowerCase()}»`}>
                            {ocupado === 'otro' ? '…' : 'Otro'}
                          </button>
                        )}
                        <button type="button" className="cel-encargo__ir" onClick={() => ir(m)} aria-label={`Ir: ${m.texto.toLowerCase()}`}>
                          Ir
                        </button>
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
            <p className="cel-encargos__premio">
              Leer, <strong>+{PLUMAS_LEER} Plumas</strong>; los otros, <strong>+{PLUMAS_MISION}</strong>. {hechas === total ? 'El premio de los tres de hoy ya es tuyo.' : `Con los tres, ${premio}.`}
              {armario.otra && hechas < total ? ' Si uno no te viene bien, pídeme otro (uno al día).' : ''}
            </p>
            {aviso && vista === 'encargos' ? (
              <p className="cel-encargos__aviso" role="alert">
                {aviso}
              </p>
            ) : null}
            {armario.elegir && armario.montando && (
              <div className="cel-montas">
                <img src={dibujoMiniatura(armario.montando, armario.series?.[armario.montando] ?? 0)} alt="" width={48} height={48} />
                <span>
                  <small>Montas</small>
                  <b>{nombreMiniatura(armario.montando)}</b>
                  <Pips n={armario.series?.[armario.montando] ?? 0} />
                </span>
                <button type="button" className="cel-montas__cambiar" onClick={abrirElegir}>
                  Cambiar
                </button>
              </div>
            )}
            <footer className="cel-encargos__plumas">
              <img src="/assets/libo/plumas-48.webp" alt="" width={32} height={32} />
              {montando ? (
                <span>
                  <strong>
                    {Math.min(armario.plumas, precio)} de {precio} Plumas
                  </strong>
                  <small>{armario.elegir ? 'para su próxima pieza' : 'para la próxima pieza de tu miniatura'}</small>
                  <Plumillas plumas={armario.plumas} de={precio} />
                </span>
              ) : (
                <span>
                  <strong>{armario.plumas ?? 0} Plumas</strong>
                  <small>guardadas para las miniaturas que vengan</small>
                </span>
              )}
              {armario.elegir && !armario.montando && (
                <button type="button" className="cel-montas__cambiar" onClick={abrirElegir}>
                  Ver
                </button>
              )}
            </footer>
            {/* 1.217 · Las misiones de la semana, a la vista (antes solo en el ordenador) */}
            <EncargoSemana />
          </>
        )}
      </div>
    </PanelShell>
  );
}
