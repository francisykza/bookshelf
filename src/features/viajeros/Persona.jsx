import { useEffect, useState } from 'react';
import { ReaderAvatar } from '../../components/avatars/ReaderAvatar';
import { normalize } from '../../domain/bookPicker';
import { client, fail } from '../social/services/community';
import { fetchFollowing } from '../social/services/connections';
import { Users, UserRoundPlus, PenLine } from 'lucide-react';
import './persona.css';

async function personas(uid, grupo) {
  const sb = await client();
  if (grupo === 'friends') {
    const { data, error } = await sb.rpc('amigos_panel');
    fail(error);
    return data?.amigos ?? [];
  }
  const ids = await fetchFollowing(uid),
    rows = [];
  for (let i = 0; i < ids.length; i += 75) {
    const { data, error } = await sb
      .from('profiles')
      .select('user_id, alias, avatar_id')
      .in('user_id', ids.slice(i, i + 75))
      .eq('community_enabled', true);
    fail(error);
    rows.push(...(data ?? []));
  }
  return rows;
}
const groups = [
  ['friends', 'Amigos', Users],
  ['following', 'Siguiendo', UserRoundPlus],
  ['outside', 'Fuera de la app', PenLine],
];
export function Persona({ draft, change, uid }) {
  const group = draft.source || 'outside';
  return (
    <div className="persona304">
      <strong>{draft.side === 'in' ? '¿Quién te lo prestó?' : '¿A quién se lo prestaste?'}</strong>
      <div className="grupos304">
        {groups.map(([id, text, Icon]) => (
          <button
            type="button"
            key={id}
            aria-pressed={id === group}
            onClick={() => {
              if (group !== id) change({ source: id, who: '', personId: null });
            }}
          >
            <Icon size={18} aria-hidden="true" />
            {text}
          </button>
        ))}
      </div>
      {group === 'outside' ? (
        <input
          aria-label="Nombre o biblioteca"
          required
          maxLength={60}
          value={draft.who}
          onChange={(e) => change({ who: e.target.value })}
          placeholder="Nombre o biblioteca"
        />
      ) : draft.personId ? (
        <button type="button" className="lector304" onClick={() => change({ who: '', personId: null })}>
          <b>{draft.who}</b> Cambiar
        </button>
      ) : !uid ? (
        <small>Inicia sesión para elegir a un lector o usa «Fuera de la app».</small>
      ) : (
        <Directorio key={group + uid} group={group} uid={uid} choose={(p) => change({ who: p.alias, personId: p.user_id })} />
      )}
      <small>
        {draft.personId && draft.side === 'out' && !draft.id
          ? 'Elige si quieres enviar una carta o registrarlo en privado.'
          : 'Solo tú ves el préstamo. No se envían avisos.'}
      </small>
    </div>
  );
}
function Directorio({ uid, group, choose }) {
  const [rows, set] = useState(null),
    [query, search] = useState(''),
    [retry, refresh] = useState(0),
    [limit, more] = useState(12);
  useEffect(() => {
    let active = true;
    personas(uid, group)
      .then((data) => {
        if (active) set(data.filter((p) => p?.user_id && p.user_id !== uid && p.alias?.trim()).sort((a, b) => a.alias.localeCompare(b.alias, 'es')));
      })
      .catch(() => {
        if (active) set(false);
      });
    return () => {
      active = false;
    };
  }, [uid, group, retry]);
  if (rows === null) return <small role="status">Buscando lectores…</small>;
  if (!rows)
    return (
      <button
        type="button"
        onClick={() => {
          set(null);
          refresh(retry + 1);
        }}
      >
        No se pudo cargar. Reintentar
      </button>
    );
  if (!rows.length)
    return <small>{group === 'friends' ? 'Todavía no tienes amigos disponibles.' : 'No hay lectores disponibles entre quienes sigues.'}</small>;
  const matches = rows.filter((p) => normalize(p.alias).includes(normalize(query)));
  return (
    <>
      <input
        type="search"
        aria-label="Buscar por alias"
        placeholder="Buscar por alias"
        value={query}
        onChange={(e) => {
          search(e.target.value);
          more(12);
        }}
      />
      <div className="lista304">
        {matches.slice(0, limit).map((p) => (
          <button type="button" key={p.user_id} className="lector304" onClick={() => choose(p)}>
            <ReaderAvatar decorative userId={p.user_id} avatarId={p.avatar_id} alias={p.alias} />
            <b>{p.alias}</b>›
          </button>
        ))}
        {!matches.length && <small>Sin coincidencias.</small>}
        {matches.length > limit && (
          <button type="button" onClick={() => more(limit + 12)}>
            Ver más lectores
          </button>
        )}
      </div>
    </>
  );
}
