// Editor de las colecciones (SPEC §28.10; el del rincón ilustrado está en CornerEditor.jsx desde la 1.60). Todo es elección y publicación voluntarias:
// nada se expone hasta pulsar «Guardar». Sin IA ni emociones adjudicadas: la dedicatoria la escribe la persona.
// Si el servidor aún no tiene la migración 1.35.0, se explica y no se finge que se ha guardado.
import { EditorColeccion } from './EditorColeccion';
import { forgetReaderCorner } from '../hooks/useReaderCorner';
import { useEffect, useState } from 'react';
import { useLibrary } from '../../../state/useLibrary';
import { useCommunity } from '../hooks/useCommunity';
import { deleteCollection, fetchCollections, saveCollection } from '../services/huellas';

const EMPTY = { id: null, title: '', dedication: '', books: [], visible: false };

export function CollectionsEditor({ panel = null }) {
  const community = useCommunity({ autoload: true });
  const { state } = useLibrary();
  const [list, setList] = useState(null);
  const [unavailable, setUnavailable] = useState(false);
  const [form, setForm] = useState(null);
  const [failure, setFailure] = useState('');
  const [status, setStatus] = useState('');
  const [confirmId, setConfirmId] = useState(null);
  const ready = community.status === 'ready' && community.member;
  const [intento, reintentar] = useState(0);
  const editar = c => {
    setFailure('');
    setStatus('');
    setForm(c ?? EMPTY);
    panel?.inicio();
  };

  useEffect(() => {
    if (!ready) return undefined;
    let alive = true;
    fetchCollections(community.userId)
      .then((r) => {
        if (!alive) return;
        setUnavailable(r.unavailable);
        setList(r.items);
      })
      .catch((e) => alive && setFailure(e.message));
    return () => {
      alive = false;
    };
  }, [ready, community.userId, intento]);

  if (!ready) return panel ? <p role="status">{community.status === 'ready' ? 'Activa la comunidad en tu perfil para usar tus colecciones.' : ['error', 'unavailable'].includes(community.status) ? <>No se pudo cargar tu perfil. <button type="button" onClick={community.load}>Reintentar</button></> : 'Consultando tu perfil…'}</p> : null;
  if (!list) return failure ? <p role="alert">No se pudieron cargar las colecciones. <button type="button" onClick={()=>{setFailure(''); reintentar(n=>n+1)}}>Reintentar</button></p> : panel ? <p role="status">Abriendo colecciones…</p> : null;
  const guardar = async (id, payload) => {
    const saved = await saveCollection(id, payload);
    forgetReaderCorner(community.userId);
    panel?.guardada(saved);
    setList(l => [saved, ...l.filter(c => c.id !== saved.id)]);
    setForm(null);
    setStatus('Colección «' + saved.title + '» guardada' + (saved.visible ? ' y visible en tu rincón.' : ' (privada).'));
  };

  return (
    <section className="profile-form huellas-editor" aria-labelledby="collections-title">
      {!panel && <h4 id="collections-title">Mis colecciones</h4>}
      {unavailable && <p className="social-note">Las colecciones aún no están disponibles en el servidor (falta aplicar la migración 1.35.0).</p>}
      {list.length === 0 && !form && !unavailable && <p className="social-note">Aún no has creado colecciones.</p>}
      {status && <p role="status" className="ce-guardada">{status}</p>}
      {panel ? (!form && !unavailable && panel.lista(list,editar)) : <>
      <ul className="huellas-collections">
        {list.map((c) => (
          <li key={c.id}>
            <span>
              <b>{c.title}</b> <small>· {c.books.length} libros · {c.visible ? 'visible' : 'privada'}</small>
            </span>
            <span className="social-actions">
              <button type="button" className="social-btn" onClick={() => editar(c)}>
                Editar
              </button>
              {confirmId === c.id ? (
                <>
                  <button
                    type="button"
                    className="social-btn social-btn--primary"
                    onClick={async () => {
                      try {
                        await deleteCollection(c.id);
                        forgetReaderCorner(community.userId);
                        setList((l) => l.filter((x) => x.id !== c.id));
                        setStatus('Colección borrada.');
                      } catch (e) {
                        setFailure(e.message);
                      }
                      setConfirmId(null);
                    }}
                  >
                    Sí, borrar
                  </button>
                  <button type="button" className="social-btn" onClick={() => setConfirmId(null)}>
                    Cancelar
                  </button>
                </>
              ) : (
                <button type="button" className="social-btn" onClick={() => setConfirmId(c.id)}>
                  Borrar
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>
      {!form && !unavailable && (
        <button type="button" className="social-btn" onClick={() => editar(null)}>
          Crear una colección
        </button>
      )}
      </>}
      {form && <EditorColeccion original={form} books={state.books} guardar={guardar} cancelar={() => setForm(null)} />}
      {failure && (
        <p className="social-error" role="alert">
          {failure}
        </p>
      )}
    </section>
  );
}
