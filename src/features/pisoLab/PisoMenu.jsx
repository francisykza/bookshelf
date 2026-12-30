import { estaciones } from './useEstacion';
import { PrestamosMenu } from '../viajeros/AccesoViajes';
import { useEffect, useRef, useState } from 'react';
import { useSoundState } from '../../audio/audioController';
import { playUiSound } from '../../audio/uiSounds';
import { PixelIcon } from '../../ui/PixelIcon';
import './rincon.css';

const CLOSE_MS = 120;
const HORAS = [
  ['alba', 'Amanecer', '/assets/library/mar-254/barrio-dia.webp'],
  ['dia', 'Día', '/assets/library/mar-254/barrio-dia.webp'],
  ['tarde', 'Atardecer', '/assets/library/lectura-260/dia.webp'],
  ['noche', 'Noche', '/assets/library/lectura-260/noche.webp'],
];

export function PisoMenu({
  onOpenChange,
  loans,
  hora,
  setHora,
  vista,
  setVista,
  clima,
  setClima,
  temporada,
  onSelect,
  desk,
  board,
  friends,
  count,
  exit,
  correo,
  celestino,
  premium,
  title,
  off = false,
  perfil,
}) {
  const volverALuz = useRef(false);
  const [light, setLight] = useState(false);
  const [open, setOpen] = useState(false);
  const [travelling, travel] = useState(false);
  useEffect(() => {
    onOpenChange?.(open || travelling);
    return () => onOpenChange?.(false);
  }, [open, travelling, onOpenChange]);
  const [leaving, setLeaving] = useState(false);
  const sound = useSoundState();
  const sheet = useRef(null);
  const toggle = useRef(null);
  const blocked = useRef(off);
  const timer = useRef(0);
  useEffect(() => {
    blocked.current = off || travelling;
  }, [off, travelling]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const show = () => {
    playUiSound('panel-open');
    setLeaving(false);
    volverALuz.current = false;
    setLight(false);
    setOpen(true);
  };
  const hide = (after) => {
    setLeaving(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setOpen(false);
      setLeaving(false);
      after?.();
    }, CLOSE_MS);
  };
  const dismiss = () => {
    playUiSound('panel-close');
    toggle.current?.focus({ preventScroll: true });
    hide();
  };
  const stateRef = useRef({ open, show, dismiss });
  stateRef.current = { open, show, dismiss };

  useEffect(() => {
    const onKey = (e) => {
      const field = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName ?? '') || e.target?.isContentEditable;
      if ((e.key === 'm' || e.key === 'M') && !field && !e.ctrlKey && !e.metaKey && !e.altKey && !blocked.current && !toggle.current?.closest('[inert]')) {
        e.preventDefault();
        if (stateRef.current.open) stateRef.current.dismiss();
        else stateRef.current.show();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    const bar = toggle.current.closest('.plab-controls');
    const resize = () => sheet.current?.parentElement.style.setProperty('--bar', window.innerHeight - bar.getBoundingClientRect().top + 4 + 'px');
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(bar);
    window.addEventListener('resize', resize);
    const closeBar = (e) => {
      if (!e.target.closest('.plab-menu')) setOpen(false);
    };
    bar.addEventListener('click', closeBar, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resize);
      bar.removeEventListener('click', closeBar, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const target = light ? '.luz [aria-pressed=true]' : volverALuz.current ? '.abre' : '.books button, .abre';
    sheet.current?.querySelector(target)?.focus({ preventScroll: !light && !volverALuz.current });
    volverALuz.current = light;
  }, [open, light]);
  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      if (light) setLight(false);
      else dismiss();
      return;
    }
    if (e.key !== 'Tab') return;
    e.stopPropagation();
    const all = [...sheet.current.querySelectorAll('button, select')];
    const first = all[0];
    const last = all[all.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="plab-menu" data-escape-local={open ? 'open' : undefined}>
      <button
        ref={toggle}
        type="button"
        className="plab-tool"
        aria-label="Menú de accesos"
        aria-expanded={open}
        aria-keyshortcuts="M"
        onClick={() => (open ? dismiss() : show())}
      >
        <i aria-hidden="true" className="plab-tool__dibujo" data-icono="menu" />
        <span>Menú</span>
      </button>
      {loans && travelling && <PrestamosMenu loans={loans} opened show={travel} />}
      {open && (
        <div className="port-menu rincon322" data-leaving={leaving || undefined} onKeyDown={onKeyDown}>
          <div className="velo" onClick={dismiss} aria-hidden="true" />
          <div ref={sheet} className="cajon" role="dialog" aria-modal="true" aria-label={title}>
            <header>
              <h1>{title}</h1>
              {perfil && (
                <button className="perfil" aria-label={perfil.nombre} onClick={() => hide(perfil.run)}>
                  {perfil.contenido}
                </button>
              )}
              <button className="x" onClick={dismiss} aria-label="Cerrar el menú">
                ×
              </button>
            </header>
            <article>
              {loans && (
                <>
                  <h2>Lectura</h2>
                  <nav className="books" aria-label="Lectura">
                    <button onClick={() => hide(() => onSelect('toda'))}>
                      <PixelIcon name="biblioteca" />
                      Mi biblioteca
                    </button>
                    <button onClick={() => hide(() => onSelect('ordenador:calendar:today'))}>
                      <PixelIcon name="diario" />
                      Mi diario
                    </button>
                    <button onClick={() => hide(() => onSelect('registro:semana'))}>
                      <PixelIcon name="calendario" />
                      Mi semana
                    </button>
                  </nav>
                  <PrestamosMenu loans={loans} hide={hide} show={travel} />
                  {!(light && temporada) && <>
                  <h2>Barrio</h2>
                  <nav aria-label="Barrio">
                    {correo && (
                      <button aria-label={correo.pendiente ? 'Correo del barrio · Sin leer' : 'Correo del barrio'} onClick={() => hide(correo.abrirArchivo)}>
                        <PixelIcon name="comunidad" />
                        Correo{correo.pendiente && <span className="badge">!</span>}
                      </button>
                    )}
                    {friends && (
                      <button aria-label={count ? 'Amigos, ' + count + (count === 1 ? ' solicitud' : ' solicitudes') : 'Amigos'} onClick={() => hide(friends)}>
                        <i className="pareja">
                          <img src="/avatars/lector-chaleco.webp" alt="" />
                          <img src="/avatars/lectora-botanica.webp" alt="" />
                        </i>
                        Amigos
                        {count > 0 && (
                          <span key={count} className="badge">
                            {count > 9 ? '9+' : count}
                          </span>
                        )}
                      </button>
                    )}
                    {board && (
                      <button onClick={() => hide(board)}>
                        <svg viewBox="0 0 48 48" aria-hidden="true">
                          <rect x="3" y="6" width="42" height="36" rx="3" fill="#8a512b" stroke="#482913" strokeWidth="2" />
                          <rect x="7" y="10" width="34" height="28" fill="#d99858" />
                          <g transform="rotate(-9 16 21)">
                            <path d="M9 14h16v20H9z" fill="#fff1bc" stroke="#895328" />
                            <path d="M12 21h10m-10 4h8m-8 4h9" stroke="#a48c60" />
                            <circle cx="17" cy="15" r="2.6" fill="#b33423" />
                          </g>
                          <path d="M28 17l11 2-3 15-11-2z" fill="#b6dfcc" stroke="#3b644e" />
                          <circle cx="33" cy="18" r="2.6" fill="#27776b" />
                        </svg>
                        Tablón
                      </button>
                    )}
                    {perfil && (
                      <button aria-label="Encargos de don Celestino" onClick={() => hide(() => onSelect('encargos'))}>
                        <img src={celestino} alt="" />
                        Encargos
                      </button>
                    )}
                    {exit && (
                      <button onClick={() => hide(exit)}>
                        <PixelIcon name="edificio" />
                        Salir al portal
                      </button>
                    )}
                  </nav>
                  </>}
                </>
              )}
              <h2 className="titulo">
                {light ? 'Luz del piso' : loans ? 'Mi piso' : 'Visita'}
                {light && (
                  <button className="atras" onClick={() => setLight(false)}>
                    ‹ Volver
                  </button>
                )}
              </h2>
              {light ? (
                <>
                  {setVista && (
                    <label className="paisaje329">
                      Vistas
                      <select aria-label="Vistas" value={vista} onChange={(e) => { const id = e.target.value; hide(() => setVista(id)); }}>
                        <option value="">Según fachada</option>
                        <option value="mar">Mar abierto</option>
                        <option value="hotel">Gran Hotel del Puerto</option>
                        <option value="monte">Barrio de monte</option>
                      </select>
                    </label>
                  )}
                  {setVista && (
                    <div className="clima331" role="group" aria-label="Clima">
                      {['Despejado', 'Nublado', 'Lluvia'].map(label => (
                        <label key={label}>
                          <input type="radio" name="clima331" checked={clima === label.toLowerCase()} onChange={() => hide(() => setClima(label.toLowerCase()))} />
                          {label}
                        </label>
                      ))}
                    </div>
                  )}
                  {temporada && (
                    <label className="paisaje329">
                      Estación
                      <select aria-label="Estación" value={temporada.modo} onChange={(e) => { const valor = e.target.value; hide(() => temporada.cambiar(valor)); }}>
                        <option value="auto">Calendario de Libo{temporada.modo === 'auto' ? ' · ' + estaciones[temporada.estacion] : ''}</option>
                        {Object.entries(estaciones).map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
                        <option value="sin">Sin ambientación</option>
                      </select>
                    </label>
                  )}
                  <nav className="luz" aria-label="Luz del piso">
                    <button className="auto330" aria-pressed={hora === 'auto'} onClick={() => hide(() => setHora('auto'))}>
                      Automático · Hora local
                    </button>
                    {HORAS.map(([id, label, img]) => (
                      <button key={id} aria-pressed={hora === id} onClick={() => hide(() => setHora(id))}>
                        <span data-hora={id} style={{ backgroundImage: 'url(' + img + ')' }} />
                        {label}
                      </button>
                    ))}
                  </nav>
                </>
              ) : (
                <nav aria-label={loans ? 'Mi piso' : 'Visita'}>
                  {loans && (
                    <button onClick={() => hide(desk)}>
                      <PixelIcon name="ordenador" />
                      Ordenador
                    </button>
                  )}
                  <button className="abre" onClick={() => setLight(true)}>
                    <img src="/assets/memories/farol-256.webp" alt="" />
                    Luz
                  </button>
                  {loans ? (
                    <>
                      <button aria-label={'Sonido, ' + (sound.on ? 'activado' : 'silenciado')} onClick={() => hide(() => onSelect('abrir:sonido'))}>
                        <PixelIcon name="sonido" />
                        {sound.on ? 'Sonido' : 'En silencio'}
                      </button>
                      <button onClick={() => hide(() => onSelect('abrir:account'))}>
                        <PixelIcon name="ajustes" />
                        Ajustes
                      </button>
                    </>
                  ) : (
                    <button onClick={() => hide(exit)}>
                      <PixelIcon name="edificio" />
                      Salir al portal
                    </button>
                  )}
                </nav>
              )}
              {premium && (
                <button className="premium" onClick={() => hide(() => onSelect('premium'))}>
                  <img src="/assets/premium/corona.webp" alt="" width="34" />
                  LiboPremium ›
                </button>
              )}
            </article>
          </div>
        </div>
      )}
    </div>
  );
}
