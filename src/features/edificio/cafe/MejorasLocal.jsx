// 1.248 · «Mejoras del local» (Francisco, 13-12-2026, con su maqueta docs/qa/cafe-ritmo/maqueta-mejoras.webp; SPEC §248): el tablero
// con las cuatro piezas de la barra que se mejoran con granos. Arriba, los granos; la reputación con lo próximo que se abre; y cada
// pieza con su dibujo, sus tres remaches y su botón. Cobra el servidor; al comprar, los granos bajan contando, la tarjeta da un salto
// con destellos y lo nuevo vale desde el siguiente cliente (el botón que lo abre se esconde mientras se atiende).
import { useEffect, useRef, useState } from 'react';
import { EsquinasLaton } from '../../../components/ui/Artesanal';
import { MEJORAS, NIVEL_EQUIPO, estadoMejora, proximoDesbloqueo } from './cafeMejoras';
import { GRANO } from './cafeIconos';
import { CORONA, ICONO_MEJORA } from './cafeIconosBarra';
import { PixelArt } from './PixelArt';
import { errorCafe, mejorarEquipo } from './cafeService';
import './cafeMejoras.css';

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const CUENTA_MS = 600;

/** La cifra que baja (o sube) contando hasta `valor`. */
function useCuenta(valor) {
  const [n, setN] = useState(valor);
  const desde = useRef(valor);
  useEffect(() => {
    const a = desde.current;
    if (a === valor) return undefined;
    let id = 0;
    let t0 = null;
    const paso = (now) => {
      t0 ??= now;
      const t = reduced() ? 1 : Math.min(1, (now - t0) / CUENTA_MS);
      desde.current = Math.round(a + (valor - a) * t);
      setN(desde.current);
      if (t < 1) id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [valor]);
  return n;
}

// Los destellos de la tarjeta recién mejorada: dónde cae cada uno (en % de la tarjeta)
const DESTELLOS = [[6, 12], [22, 84], [38, 6], [56, 90], [72, 10], [90, 78], [95, 20]];

export function MejorasLocal({ local, prog, sube = false, nombreMueble, sfx = null, onCambio, onCerrar }) {
  const [ocupado, setOcupado] = useState(null);
  const [error, setError] = useState(null);
  const [hecho, setHecho] = useState(null);
  const raiz = useRef(null);
  const enMarcha = useRef(false);
  const granos = useCuenta(local.granos);
  const proximo = proximoDesbloqueo(local.nivel, local.reputacion, nombreMueble);

  // El foco entra al abrir y vuelve al botón que lo abrió
  useEffect(() => {
    const antes = document.activeElement;
    raiz.current?.focus({ preventScroll: true });
    return () => antes?.isConnected && antes.focus?.({ preventScroll: true });
  }, []);
  // La tarjeta mejorada se vuelve a montar (para repetir su salto): el foco no se pierde con ella
  useEffect(() => {
    if (hecho && !raiz.current?.contains(document.activeElement)) raiz.current?.focus({ preventScroll: true });
  }, [hecho]);
  // Escape cierra solo esto, no el café (`data-escape-local`, para PanelShell, que también encierra el tabulador)
  const cerrar = useRef(onCerrar);
  useEffect(() => {
    cerrar.current = onCerrar;
  });
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      cerrar.current();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  const comprar = async (m, nivel) => {
    // Un doble toque llega antes de que el botón se apague
    if (enMarcha.current) return;
    enMarcha.current = true;
    setOcupado(m.id);
    setError(null);
    try {
      const cafe = await mejorarEquipo(m.id, nivel);
      sfx?.play('campanilla');
      onCambio?.(cafe);
      setHecho({ id: m.id, nivel });
    } catch (e) {
      setError(errorCafe(e));
    } finally {
      enMarcha.current = false;
      setOcupado(null);
    }
  };

  return (
    <div className="cf3-equipo" role="dialog" aria-modal="true" aria-labelledby="cf3-equipo-titulo" tabIndex={-1} ref={raiz} data-escape-local="open">
      <p className="cf3-equipo__granos" aria-label={`Tienes ${local.granos} granos`}>
        <PixelArt icono={GRANO} />
        <span aria-hidden="true">{granos} granos</span>
      </p>
      <div className="cf3-equipo__tablero">
        <EsquinasLaton />
        <header className="cf3-equipo__cabeza">
          <h2 id="cf3-equipo-titulo">Mejoras del local</h2>
          <p>
            {local.nombre} · Cafetería Niv. {local.nivel}
          </p>
          <button type="button" className="cf3-equipo__x" aria-label="Cerrar las mejoras" onClick={onCerrar} data-atras>
            <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
              <path d="M0 0h2v1h1v1h1v1h1V2h1V1h1V0h2v2H8v1H7v1H6v1h1v1h1v1h1v2H7V8H6V7H5V6H4v1H3v1H2v1H0V7h1V6h1V5h1V4H2V3H1V2H0z" />
            </svg>
          </button>
        </header>
        <div className="cf3-equipo__cuerpo">
          <section className="cf3-equipo__repu" aria-label="Tu reputación">
            <p className="cf3-equipo__xp">
              Reputación: {sube ? '¡a punto de subir!' : prog.meta ? `${prog.lleva} / ${prog.meta} XP` : `${prog.lleva} XP`}
            </p>
            <span className="cf3-equipo__barra" aria-hidden="true">
              <span style={{ width: `${sube ? 100 : Math.round(prog.hecho * 100)}%` }} />
            </span>
            {proximo && (
              <div className="cf3-equipo__proximo">
                <p>
                  <strong>{proximo.nivel ? `Próximo desbloqueo (Niv. ${proximo.nivel})` : 'Próximo hito'}</strong>
                  {proximo.texto}
                </p>
                <PixelArt icono={CORONA} />
              </div>
            )}
          </section>
          <ul className="cf3-equipo__lista">
            {MEJORAS.map((m) => {
              const e = estadoMejora(m, local.equipo, local.granos);
              const recien = hecho?.id === m.id ? hecho.nivel : null;
              return (
                <li key={recien ? `${m.id}:${recien}` : m.id} className="cf3-pieza" data-mejora={m.id} data-nivel={e.nivel} data-recien={recien ? 'true' : undefined}>
                  <span className="cf3-pieza__dibujo" aria-hidden="true">
                    <PixelArt icono={ICONO_MEJORA[m.id]} />
                  </span>
                  <div className="cf3-pieza__texto">
                    <h3>{m.nombre}</h3>
                    <p>{e.nivel ? `${m.ahora(e.nivel)}.` : m.que}</p>
                  </div>
                  <div className="cf3-pieza__pie">
                    <span className="cf3-pieza__nivel">
                      <span aria-hidden="true">
                        {[1, 2, 3].map((k) => (
                          <i key={k} data-puesto={k <= e.nivel ? 'true' : undefined} data-nuevo={k === recien ? 'true' : undefined} />
                        ))}
                      </span>
                      {e.nivel >= NIVEL_EQUIPO ? '¡Máximo!' : `Niv. ${e.nivel} / ${NIVEL_EQUIPO}`}
                    </span>
                    {e.precio == null ? (
                      <span className="cf3-pieza__comprado">Comprado</span>
                    ) : (
                      <button
                        type="button"
                        className="cf3-pieza__btn"
                        disabled={!e.llega || Boolean(ocupado)}
                        aria-label={`Mejorar ${m.nombre} al nivel ${e.nivel + 1} por ${e.precio} granos: ${m.ahora(e.nivel + 1)}${e.llega ? '' : `. Te faltan ${e.precio - local.granos}`}`}
                        onClick={() => comprar(m, e.nivel + 1)}
                      >
                        Mejorar
                        <PixelArt icono={GRANO} />
                        {e.precio}
                      </button>
                    )}
                  </div>
                  {recien && (
                    <span className="cf3-pieza__destellos" aria-hidden="true">
                      {DESTELLOS.map(([x, y], k) => (
                        <i key={x} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${k * 45}ms` }} />
                      ))}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
        <footer className="cf3-equipo__pie">
          <button type="button" className="cf3-equipo__volver" onClick={onCerrar}>
            Volver a la barra
          </button>
          {error ? (
            <p role="alert" className="cf3-equipo__error">
              {error}
            </p>
          ) : (
            <p role="status">{hecho ? `¡Hecho! ${MEJORAS.find((m) => m.id === hecho.id).nombre}, nivel ${hecho.nivel}. Vale desde el próximo cliente.` : 'Mejora tu equipo para atender más rápido y ganar más granos.'}</p>
          )}
        </footer>
      </div>
    </div>
  );
}
