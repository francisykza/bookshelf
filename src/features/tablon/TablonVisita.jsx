// El tablón de otra persona: solo su composición pública, sin mover ni editar nada, y el post-it si lo acepta.
import { useEffect, useRef, useState } from 'react';
import { Lienzo } from './Lienzo';
import { BoardFrame, DetailSheet, ParedCorcho, Sheet } from './parts';
import { PortIcon } from '../../ui/PortIcon';
import { Button } from '../../components/ui';
import { MAX_NOTE, nextSendLabel, PAPER_NAMES, PAPERS, uid } from './model';
import { sendDrawing, sendNote } from './service';
import { Dibujar } from './Dibujar';
import './tablon.css';

// Cuánto ocupa la letra en el post-it de la visita: cuanto más escribes, más pequeña, como en un papel de verdad
const tamLetra = (n) => (n <= 60 ? 'grande' : n <= 120 ? 'media' : 'chica');

/**
 * Dejar un post-it. La clave no cambia hasta que el envío termina: un doble toque o un reintento no crea otro.
 * `aspecto="visita"` (1.182): en la hoja de la visita, el post-it en grande, clavado en un corcho, y se escribe en él.
 */
export function PostItForm({ destino, alias, visit, onSent, aspecto = null }) {
  const [text, setText] = useState('');
  const [paper, setPaper] = useState('crema');
  const [spoiler, setSpoiler] = useState(false);
  const [allow, setAllow] = useState(false);
  const [state, setState] = useState('');
  const key = useRef(uid());
  const busy = useRef(false);
  const enVisita = aspecto === 'visita';
  if (!visit?.acepta) return <p className={enVisita ? 'vh-aviso' : 'tb-note'}>{alias} no recibe {enVisita ? 'notas' : 'post-its'} ahora mismo.</p>;
  if (enVisita && (visit.enviada_hoy || state === 'sent')) return <Pegada sent={state === 'sent'} genero="a" proximo={visit.proximo} />;
  if (visit.enviada_hoy || state === 'sent') return <p className="tb-note" role="status">{state === 'sent' ? 'Post-it enviado. ' : 'Ya le has dejado un post-it o un dibujo hoy. '}Podrás dejar otro el {nextSendLabel(visit.proximo)}.</p>;
  const send = async (e) => {
    e.preventDefault();
    if (busy.current || !text.trim()) return;
    busy.current = true;
    setState('sending');
    try {
      await sendNote({ destino, texto: text, estilo: paper, spoiler, permitePublico: allow, clave: key.current });
      setState('sent');
      onSent?.();
    } catch (err) {
      setState(`No se ha podido enviar: ${err.message}`);
    } finally {
      busy.current = false;
    }
  };
  if (enVisita) {
    return (
      <form className="vh-form" onSubmit={send}>
        <p className="vh-ayuda">Se pega en su tablón. Solo la ve {alias} hasta que la clave. Una nota al día.</p>
        <div className="vh-corcho">
          <label className="vh-postit" style={{ '--papel': PAPERS[paper] }} data-letra={tamLetra(text.length)}>
            <span className="vh-chincheta" aria-hidden="true" />
            <textarea value={text} maxLength={MAX_NOTE} rows={5} placeholder="Escribe aquí…" aria-label={`Tu nota para ${alias}`} onChange={(e) => setText(e.target.value)} />
            <small>
              {text.length} / {MAX_NOTE}
            </small>
          </label>
        </div>
        <fieldset className="vh-colores">
          <legend className="vh-oculto">Color del papel</legend>
          <span aria-hidden="true">Color</span>
          {Object.entries(PAPERS).map(([id, color]) => (
            <label key={id} style={{ '--c': color }} title={PAPER_NAMES[id]}>
              <input type="radio" name="vh-papel" checked={paper === id} aria-label={PAPER_NAMES[id]} onChange={() => setPaper(id)} />
              <i aria-hidden="true" />
            </label>
          ))}
        </fieldset>
        <label className="vh-check">
          <input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} />
          <span>Tiene spoiler</span>
        </label>
        <label className="vh-check">
          <input type="checkbox" checked={allow} onChange={(e) => setAllow(e.target.checked)} />
          <span>Puede enseñarla en su tablón público</span>
        </label>
        {state && state !== 'sending' && (
          <p className="vh-error" role="alert">
            {state}
          </p>
        )}
        <Button type="submit" size="lg" ancho className="vh-accion" icono={<PortIcon name="chincheta" size={24} />} disabled={!text.trim() || state === 'sending'}>
          {state === 'sending' ? 'Pegándola…' : 'Pegarla en su tablón'}
        </Button>
      </form>
    );
  }
  return (
    <form className="tb-form" onSubmit={send}>
      <label className="tb-field">
        <span>Tu post-it para {alias}</span>
        <textarea value={text} maxLength={MAX_NOTE} rows={4} onChange={(e) => setText(e.target.value)} />
        <small aria-live="polite">{text.length} / {MAX_NOTE}</small>
      </label>
      <Papers value={paper} onChange={setPaper} />
      <label className="tb-check"><input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} /> Contiene spoiler</label>
      <label className="tb-check"><input type="checkbox" checked={allow} onChange={(e) => setAllow(e.target.checked)} /> Permitir que lo exponga en su tablón público</label>
      {state && state !== 'sending' && <p className="tb-note" role="alert">{state}</p>}
      <button type="submit" className="tb-btn tb-btn--main" disabled={!text.trim() || state === 'sending'}>{state === 'sending' ? 'Enviando…' : 'Dejar el post-it'}</button>
    </form>
  );
}

/** Lo que queda en la hoja de la visita cuando ya le has dejado tu nota (o tu dibujo) de hoy. */
function Pegada({ sent, genero, proximo }) {
  return (
    <div className="vh-pegada" role="status">
      <span className="vh-pegada__marca" aria-hidden="true">
        <PortIcon name="check" size={24} />
      </span>
      <p>
        {sent ? `${genero === 'o' ? 'Pegado' : 'Pegada'} en su tablón. ` : 'Ya le has dejado una nota hoy. '}
        Podrás dejarle otra el {nextSendLabel(proximo)}.
      </p>
    </div>
  );
}

/** Dejar un dibujo: mismas reglas y mismo cupo que el post-it. `aspecto="visita"`, como en PostItForm. */
export function DibujoForm({ destino, alias, visit, onSent, aspecto = null }) {
  const [allow, setAllow] = useState(false);
  const [state, setState] = useState('');
  const key = useRef(uid());
  const busy = useRef(false);
  const enVisita = aspecto === 'visita';
  if (!visit?.acepta) return <p className={enVisita ? 'vh-aviso' : 'tb-note'}>{alias} no recibe {enVisita ? 'notas' : 'dibujos'} ahora mismo.</p>;
  if (enVisita && (visit.enviada_hoy || state === 'sent')) return <Pegada sent={state === 'sent'} genero="o" proximo={visit.proximo} />;
  if (visit.enviada_hoy || state === 'sent') return <p className="tb-note" role="status">{state === 'sent' ? 'Dibujo enviado. ' : 'Ya le has dejado un post-it o un dibujo hoy. '}Podrás dejar otro el {nextSendLabel(visit.proximo)}.</p>;
  const send = async ({ dibujo, recortado }) => {
    if (busy.current) return;
    busy.current = true;
    setState('sending');
    try {
      await sendDrawing({ destino, dibujo, forma: recortado, permitePublico: allow, clave: key.current });
      setState('sent');
      onSent?.();
    } catch (err) {
      setState(`No se ha podido enviar: ${err.message}`);
    } finally {
      busy.current = false;
    }
  };
  if (enVisita) {
    return (
      <Dibujar aspecto="visita" submitLabel="Pegarlo en su tablón" sending={state === 'sending'} onSubmit={send}>
        <label className="vh-check">
          <input type="checkbox" checked={allow} onChange={(e) => setAllow(e.target.checked)} />
          <span>Puede enseñarlo en su tablón público</span>
        </label>
        {state && state !== 'sending' && (
          <p className="vh-error" role="alert">
            {state}
          </p>
        )}
      </Dibujar>
    );
  }
  return (
    <Dibujar submitLabel="Dejar el dibujo" sending={state === 'sending'} onSubmit={send}>
      <label className="tb-check"><input type="checkbox" checked={allow} onChange={(e) => setAllow(e.target.checked)} /> Permitir que lo exponga en su tablón público</label>
      {state && state !== 'sending' && <p className="tb-note" role="alert">{state}</p>}
    </Dibujar>
  );
}

export function Papers({ value, onChange }) {
  return (
    <fieldset className="tb-swatches">
      <legend>Papel</legend>
      {Object.entries(PAPERS).map(([id, color]) => (
        <label key={id} style={{ '--c': color }}>
          <input type="radio" name="tb-papel" checked={value === id} onChange={() => onChange(id)} />
          <span>{PAPER_NAMES[id]}</span>
        </label>
      ))}
    </fieldset>
  );
}

export default function TablonVisita({ ownerId, alias, visit, onClose, onSent }) {
  const [detail, setDetail] = useState(null);
  const [writing, setWriting] = useState(null);
  const map = useRef(null);
  const pub = visit?.publico ?? null;
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || detail || writing) return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [detail, writing, onClose]);
  const covered = detail || writing ? true : undefined;
  return (
    <div className="tb-app tb-app--visit" data-escape-local="open" role="dialog" aria-modal="true" aria-label={`Tablón de ${alias}`}>
      <div className="tb-look" inert={covered}>
        <ParedCorcho />
        <div className="tb-look__top">
          <button type="button" className="tb-ghost" onClick={onClose}>
            <PortIcon name="flecha" back /> Volver
          </button>
        </div>
        <BoardFrame title={`Tablón de ${alias}`}>
          {pub ? <Lienzo ref={map} doc={pub.doc} mode="ver" readOnly label={`Tablón de ${alias}`} onTapItem={(id) => setDetail(pub.doc.items.find((i) => i.id === id))} /> : <div className="tb-map"><p className="tb-empty">{alias} no comparte nada todavía</p></div>}
        </BoardFrame>
        <div className="tb-look__foot">
          <button type="button" className="tb-ghost" onClick={() => setWriting('dibujo')}>
            <PortIcon name="lapiz" /> Dejar un dibujo
          </button>
          <button type="button" className="tb-ghost" onClick={() => setWriting('nota')}>
            <PortIcon name="lapiz" /> Dejar un post-it
          </button>
        </div>
      </div>
      {detail && <DetailSheet item={detail} onClose={() => setDetail(null)} />}
      {writing && (
        <Sheet title={writing === 'nota' ? 'Dejar un post-it' : 'Dejar un dibujo'} onClose={() => setWriting(null)}>
          {writing === 'nota' ? <PostItForm destino={ownerId} alias={alias} visit={visit} onSent={onSent} /> : <DibujoForm destino={ownerId} alias={alias} visit={visit} onSent={onSent} />}
        </Sheet>
      )}
    </div>
  );
}
