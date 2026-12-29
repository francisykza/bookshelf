import { PrestamosMenu } from '../viajeros/AccesoViajes';
// Menú principal del piso: el organizador de madera de Puerto Pixel. Cada objeto del atlas es un botón real con su placa; el estado del sonido se
// lee en la suya. Es un diálogo: el foco no sale de él, Escape lo cierra y el foco vuelve al botón. La tecla M lo abre.
import { useEffect, useRef, useState } from 'react';
import { useSoundState } from '../../audio/audioController';
import { playUiSound } from '../../audio/uiSounds';
import { PixelControl, PixelIcon } from '../../ui/PixelIcon';
import { PortIcon } from '../../ui/PortIcon';

const CLOSE_MS = 120;

// Qué objeto del atlas corresponde a cada acceso; los que no tienen objeto se dibujan como una placa ancha
const ART = { ordenador: 'ordenador', estanteria: 'biblioteca', edificio: 'edificio', comunidad: 'comunidad', altavoz: 'sonido', pincel: 'decorar', ajustes: 'ajustes', calendario: 'calendario', cuaderno: 'diario' };

function Item({ item, onChoose }) {
  // 1.189 · `port`: un hueco de la balda con el icono de píxel (PortIcon) en grande, para lo que no tiene objeto en el atlas («Ver
  // de noche», con su luna; docs/qa/app-intuitiva.md §7)
  const art = !item.plain && (item.port ? 'port' : ART[item.icon]);
  if (item.primary)
    return (
      <li className="pp-menu__wide">
        <button type="button" className="pp-btn pp-btn--primary pp-menu__primary" aria-label={item.name} onClick={() => onChoose(item)}>
          <PixelIcon name="lectura" size={44} />
          <span>
            {item.label}
            <small>{item.sub}</small>
          </span>
        </button>
      </li>
    );
  if (!art)
    return (
      <li className="pp-menu__wide">
        <button type="button" className="pp-btn pp-menu__plaque" onClick={() => onChoose(item)}>
          {/* 1.179 · Una placa puede llevar un retrato (don Celestino) en lugar de un icono */}
          {item.img ? <img className="pp-menu__retrato" src={item.img} alt="" width={40} height={32} draggable={false} /> : <PortIcon name={item.icon} />}
          <span>{item.name}</span>
        </button>
      </li>
    );
  return (
    <li>
      <button
        type="button"
        className="pp-slot"
        data-small={item.small || undefined}
        // 1.183 · Un número en el hueco (quien quiere ser tu amigo): se lee también con el lector de pantalla
        aria-label={item.num ? `${item.name}, ${item.numLabel ?? item.num}` : undefined}
        onClick={() => onChoose(item)}
      >
        {art === 'port' ? (
          <span className="pp-icon pp-icon--port" aria-hidden="true" style={{ '--icon-size': `${item.small ? 48 : 88}px` }}>
            <PortIcon name={item.icon} size={item.small ? 36 : 64} />
          </span>
        ) : (
          <PixelIcon name={art} size={item.small ? 48 : 88} />
        )}
        {item.num ? (
          <span className="pp-slot__num" aria-hidden="true">
            {item.num > 9 ? '9+' : item.num}
          </span>
        ) : null}
        <span className="pp-plate">
          {item.name}
          {item.status && <small>{item.status}</small>}
        </span>
      </button>
    </li>
  );
}

/**
 * `main`: los accesos principales; `more`: [{ title, items }] con el resto. `off`: hay algo abierto encima, y la tecla no debe abrir el menú
 * debajo. `title`: en casa, «Tu rincón»; de visita, el nombre del piso.
 */
// 1.239 · `perfil`: { contenido, nombre, run }, la placa de «Tu perfil» arriba del todo (solo en tu piso)
export function PisoMenu({ onOpenChange, loans, main, more = [], title = 'Tu rincón', off = false, perfil = null }) {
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
    if (open) sheet.current?.querySelector('li button')?.focus({ preventScroll: true });
  }, [open]);

  const choose = (item) => {
    hide(item.run);
  };
  const withStatus = (item) => (item.sound ? { ...item, status: sound.on ? 'Activado' : 'Silenciado' } : item);

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      dismiss();
      return;
    }
    if (e.key !== 'Tab') return;
    e.stopPropagation();
    const all = [...sheet.current.querySelectorAll('button')];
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
      <button ref={toggle} type="button" className="plab-tool" aria-label="Menú de accesos" aria-expanded={open} aria-keyshortcuts="M" onClick={() => (open ? dismiss() : show())}>
        <i aria-hidden="true" className="plab-tool__dibujo" data-icono="menu" />
        <span>Menú</span>
      </button>
      {loans && travelling && <PrestamosMenu loans={loans} opened show={travel}/>}
      {open && (
        <div className="port-menu" data-leaving={leaving || undefined} onKeyDown={onKeyDown}>
          <div className="port-menu__veil" onClick={dismiss} aria-hidden="true" />
          <div ref={sheet} className="port-menu__sheet" role="dialog" aria-modal="true" aria-label={title}>
            <header className="pp-menu__head">
              <h2>{title}</h2>
              <button type="button" className="pp-btn pp-btn--icon" onClick={dismiss} aria-label="Cerrar el menú">
                <PixelControl name="close" />
              </button>
            </header>
            <nav aria-label="Accesos del piso">
              {perfil && (
                <ul className="pp-menu__shelves pp-menu__shelves--perfil">
                  <li className="pp-menu__wide">
                    <button type="button" className="pp-menu__perfil" aria-label={perfil.nombre} onClick={() => choose(perfil)}>
                      {perfil.contenido}
                    </button>
                  </li>
                </ul>
              )}
              {loans && <PrestamosMenu loans={loans} hide={hide} show={travel}/>}
              <ul className="pp-menu__shelves">
                {main.map((item) => (
                  <Item key={item.name} item={withStatus(item)} onChoose={choose} />
                ))}
              </ul>
              {more.map((group) => (
                <section key={group.title} aria-label={group.title}>
                  <ul className="pp-menu__shelves">
                    {group.items.map((item) => (
                      <Item key={item.name} item={item} onChoose={choose} />
                    ))}
                  </ul>
                </section>
              ))}
            </nav>
          </div>
        </div>
      )}
    </div>
  );
}
