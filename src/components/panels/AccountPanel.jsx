import { RecuperarLibro } from './RecuperarLibro';
import { BibliotecaNube, LuaCopia } from './BibliotecaNube';
// «Tu cuenta» (SPEC §9ter, 1.16.0): entrar con correo y contraseña, estado de la sincronización, elección
// cuando hay dos versiones y copias en archivo (exportar / importar). Ficha de papel algodón como los menús.
import { playUiSound } from '../../audio/uiSounds';
import { CloudCheck, CloudOff, Download, KeyRound, LogOut, RefreshCw, Trash2, Upload, UserPlus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { deleteAccount, signIn, signUp } from '../../services/cloud';
import { EDAD_MINIMA, LEGAL, PALABRA_BORRAR } from '../../domain/legal';
import { ErrorCopia, validarCopia } from '../../state/validarCopia';
import { cantidades, comparar, listarCopias, proteger, resumen, textoCopia } from '../../state/copias';
import { useCloud } from '../../state/cloudSync';
import { hydrate, leerBiblioteca, useLibrary } from '../../state/useLibrary';
import { MODOS, cambiarModo, liboDe } from '../../features/libo/libo';
import { poseUrl } from '../../features/libo/poses';
import { PanelShell } from './PanelShell';

const STATUS_TEXT = {
  loading: 'Comprobando tu sesión…',
  'signed-out': 'Sin cuenta: tus datos viven solo en este dispositivo.',
  syncing: 'Sincronizando…',
  pending: 'Hay cambios por guardar en tu cuenta.',
  synced: 'Todo guardado en tu cuenta.',
  offline: 'Sin conexión: se guardará al volver la red.',
  error: 'No se pudo sincronizar.',
  conflict: 'Hay dos versiones distintas: elige cuál quedarte.',
};

const when = (iso) => {
  if (!iso) return 'nunca';
  const d = new Date(iso);
  return d.toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

const authError = (text) => {
  if (/invalid login credentials/i.test(text)) return 'Correo o contraseña incorrectos.';
  if (/email not confirmed/i.test(text)) return 'Aún no has confirmado tu correo: abre el enlace que te enviamos y vuelve a entrar.';
  if (/already registered/i.test(text)) return 'Ya hay una cuenta con ese correo. Entra con tu contraseña.';
  if (/password should be|weak/i.test(text)) return 'La contraseña es demasiado corta o sencilla (mínimo 8 caracteres).';
  if (/rate limit|security purposes/i.test(text)) return 'Demasiados intentos seguidos. Espera un poco y vuelve a probar.';
  if (/fetch|network/i.test(text)) return 'No hay conexión con la nube.';
  return text;
};

function SignIn() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [info, setInfo] = useState('');
  const [acepto, setAcepto] = useState(false);
  const signup = mode === 'signup';

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMsg('');
    setInfo('');
    try {
      if (signup) {
        const inside = await signUp(email.trim(), password);
        if (!inside) {
          setInfo(`Te hemos enviado un correo a ${email.trim()}. Abre el enlace para confirmar tu cuenta y después entra aquí con tu contraseña.`);
          setMode('login');
        }
      } else {
        await signIn(email.trim(), password);
      }
    } catch (err) {
      setMsg(authError(String(err?.message ?? err)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="account-form" onSubmit={submit}>
      <label htmlFor="account-email">Correo</label>
      <input id="account-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" />
      <label htmlFor="account-password">Contraseña</label>
      <input
        id="account-password"
        type="password"
        required
        minLength={8}
        autoComplete={signup ? 'new-password' : 'current-password'}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder={signup ? 'Mínimo 8 caracteres' : ''}
      />
      {signup && (
        <label className="account-check account-check--legal">
          <input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} />
          <span>
            Tengo {EDAD_MINIMA} años o más y acepto las{' '}
            <a href={LEGAL.normas} target="_blank" rel="noopener">
              normas de la comunidad
            </a>{' '}
            y la{' '}
            <a href={LEGAL.privacidad} target="_blank" rel="noopener">
              política de privacidad
            </a>
            .
          </span>
        </label>
      )}
      <button type="submit" className="account-btn account-btn--primary" disabled={busy || !email.includes('@') || password.length < 8 || (signup && !acepto)}>
        {signup ? <UserPlus aria-hidden="true" /> : <KeyRound aria-hidden="true" />} {signup ? 'Crear mi cuenta' : 'Entrar'}
      </button>
      <button
        type="button"
        className="account-link"
        onClick={() => {
          setMode(signup ? 'login' : 'signup');
          setMsg('');
        }}
      >
        {signup ? 'Ya tengo cuenta: entrar' : '¿Primera vez? Crea tu cuenta'}
      </button>
      {info && <p className="account-hint" role="status">{info}</p>}
      {msg && <p className="account-error" role="alert">{msg}</p>}
    </form>
  );
}

function Backups({ recuperar, volver }) {
  const { state } = useLibrary();
  const cloud = useCloud();
  const cuenta = cloud.user?.id ?? 'local';
  const fileRef = useRef(null);
  const [msg, setMsg] = useState('');
  const [ocupado, trabajar] = useState(false);
  const [historial, mostrar] = useState([]);
  const lista = useRef(null);
  useEffect(() => {
    if (volver && lista.current) {
      lista.current.open = true;
      lista.current.querySelector('summary').focus();
      lista.current.scrollIntoView({block:'start'});
    }
  }, [volver, historial.length]);
  const [seleccion, elegir] = useState(null);
  const seleccionActual = seleccion?.cuenta === cuenta && seleccion?.estado === state;
  const [revision, refrescar] = useState(0);
  const bloqueo = ocupado || Boolean(cloud.conflict) || ['loading', 'syncing'].includes(cloud.status);

  useEffect(() => {
    let activo = true;
    listarCopias(cuenta).then(fichas => {
      if (activo) mostrar(fichas);
    }).catch(() => {
      if (activo) setMsg('No se puede consultar el historial en este navegador.');
    });
    return () => { activo = false; };
  }, [cuenta, revision, cloud.status]);

  function descargar(texto) {
    const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = 'libotown-copia-' + Date.now() + '.json';
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  async function tarea(fn) {
    trabajar(true);
    setMsg('');
    try {
      await fn();
      refrescar(n => n + 1);
    } catch (error) {
      setMsg(error.message);
    } finally {
      trabajar(false);
    }
  }

  const preparar = (origen, nombre, exportar = false) => tarea(async () => {
    elegir(null);
    try {
      const texto = await origen;
      if (exportar && texto) return descargar(texto);
      const biblioteca = leerBiblioteca(texto, true);
      elegir({ biblioteca, nombre, cuenta, estado: state, cambios: comparar(state, biblioteca, true) });
    } catch (error) {
      const motivo = error instanceof ErrorCopia ? error.message : 'Comprueba que el archivo sea una copia de Libotown.';
      throw new Error('No se pudo leer la copia de Libotown. ' + motivo + ' Tu biblioteca sigue igual.');
    }
  });

  return (
    <section className="account-section">
      <h3>Copias de seguridad</h3>
      <p className="account-hint">Se conservan en este navegador. Exporta una copia para guardarla fuera del dispositivo. Los archivos EPUB se guardan aparte.</p>
      <div className="account-row">
        <button type="button" className="account-btn" disabled={ocupado} onClick={() => tarea(async () => {
          await proteger(cuenta, 'Manual', state);
          setMsg('Copia guardada y verificada en este dispositivo.');
        })}>Crear copia</button>
        <button type="button" className="account-btn" onClick={() => descargar(JSON.stringify(state))}>
          <Download aria-hidden="true" /> Exportar copia
        </button>
        <button type="button" className="account-btn" disabled={bloqueo} onClick={() => fileRef.current?.click()}>
          <Upload aria-hidden="true" /> Importar copia
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={e => {
          const archivo = e.target.files[0];
          if (archivo) preparar(archivo.text(), archivo.name);
          e.target.value = '';
        }} />
      </div>
      {msg && <p className="account-hint" role="status">{msg}</p>}
      {seleccion && !seleccionActual && <p role="status">La biblioteca ha cambiado. Vuelve a elegir la copia para compararla.</p>}
      {seleccionActual && <div className="account-conflict">
        <h4>Restaurar biblioteca</h4>
        <p>{seleccion.nombre}</p>
        <p><strong>Ahora</strong><br />{cantidades(resumen(state))}</p>
        <p><strong>Con la copia</strong><br />{cantidades(resumen(seleccion.biblioteca))}</p>
        {state.books.length > 0 && !seleccion.biblioteca.books.length && <p role="alert"><strong>Esta copia dejará la biblioteca sin libros.</strong></p>}
        {seleccion.cambios.length ? <details className="copias-lista" open={seleccion.cambios.length <= 4}>
          <summary>Cambios de lectura ({seleccion.cambios.length})</summary>
          <p>Primero el valor actual y después el de la copia.</p>
          {seleccion.cambios.map((d,i)=><p key={i}><strong>{d.titulo}</strong><br />{d.detalle}</p>)}
        </details> : <p>No se detectan diferencias en los datos de lectura comparados.</p>}
        <p>Guardaremos antes una copia de tu biblioteca actual. {cloud.user ? 'La versión restaurada se sincronizará con tu cuenta.' : 'La versión restaurada quedará en este dispositivo.'}</p>
        <div className="account-row">
          <button type="button" className="account-btn" disabled={ocupado} onClick={()=>elegir(null)}>Cancelar</button>
          <button type="button" className="account-btn account-btn--primary" disabled={bloqueo} onClick={()=>tarea(async ()=>{
            await cloud.restaurar(seleccion.biblioteca);
            elegir(null);
            setMsg('Biblioteca restaurada. La versión anterior está en el historial.');
          })}>Confirmar restauración</button>
        </div>
      </div>}
      {historial.length > 0 && !seleccionActual && <details className="copias-lista" ref={lista}>
        <summary>Historial de copias ({historial.length})</summary>
        {historial.map(f => <div key={f.id} className="account-version">
          <strong>{f.origen} · {when(f.fecha)}</strong>
          <p>{cantidades(f)}</p>
          <button type="button" className="account-btn account-btn--primary" disabled={bloqueo} onClick={()=>tarea(async ()=>{
            const texto = await textoCopia(cuenta, f.id);
            if (!texto) throw new Error('Esta copia ya no está disponible en este dispositivo.');
            const datos = JSON.parse(texto);
            validarCopia(datos);
            const copia = hydrate(datos);
            // Las migraciones antiguas pueden añadir ejemplos que no figuraban en la copia.
            const ids = new Set(datos.books.map(b=>b.id));
            recuperar({cuenta, fecha:when(f.fecha), libros:copia.books.filter(b=>ids.has(b.id))});
          })}>Recuperar un libro</button>
          <div className="account-row">
            <button type="button" className="account-btn" disabled={ocupado} onClick={()=>preparar(textoCopia(cuenta,f.id),f.origen,true)}>Descargar</button>
            <button type="button" className="account-btn" disabled={bloqueo} onClick={()=>preparar(textoCopia(cuenta,f.id),f.origen+' · '+when(f.fecha))}>Restaurar</button>
          </div>
        </div>)}
      </details>}
    </section>
  );
}

/**
 * Borrar la cuenta (Play Store, docs/qa/play-store.md §2.1). Hay que escribir BORRAR: no se puede deshacer. Lo que dejaste a
 * otros queda como «Lector anónimo» (Francisco, 20-11-2026) y lo de este dispositivo se queda aquí.
 */
function BorrarCuenta({ onBorrada }) {
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const listo = texto.trim().toUpperCase() === PALABRA_BORRAR;

  const borrar = async (event) => {
    event.preventDefault();
    if (!listo) return;
    setBusy(true);
    setMsg('');
    try {
      await deleteAccount();
      await onBorrada();
    } catch (err) {
      setMsg(/fetch|network/i.test(String(err?.message ?? err)) ? 'No hay conexión: tu cuenta sigue como estaba. Prueba otra vez con red.' : 'No se ha podido borrar la cuenta y no se ha borrado nada. Prueba otra vez.');
      setBusy(false);
    }
  };

  const cerrar = () => {
    setAbierto(false);
    setTexto('');
    setMsg('');
  };

  if (!abierto)
    return (
      <button type="button" className="account-link account-link--danger" onClick={() => setAbierto(true)}>
        Borrar mi cuenta
      </button>
    );
  return (
    <form className="account-delete" onSubmit={borrar} aria-labelledby="account-delete-title">
      <h4 id="account-delete-title">Borrar mi cuenta</h4>
      <ul>
        <li>Se borran tu cuenta, tu copia en la nube, tu perfil, tu piso, tu café y tus partidas. No se puede deshacer.</li>
        <li>Tus reseñas, tus mensajes en clubes, los post-its y dibujos que enviaste y los lomos que dejaste se quedan, pero como «Lector anónimo».</li>
        <li>Tus clubes pasan al miembro más antiguo.</li>
        <li>Lo que hay en este dispositivo se queda aquí hasta que lo borres o desinstales la app. Si quieres conservarlo, exporta una copia antes.</li>
      </ul>
      <label htmlFor="account-delete-word">Escribe {PALABRA_BORRAR} para confirmar</label>
      <input id="account-delete-word" value={texto} onChange={(e) => setTexto(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
      <div className="account-row">
        <button type="submit" className="account-btn account-btn--danger" disabled={!listo || busy}>
          <Trash2 aria-hidden="true" /> {busy ? 'Borrando…' : 'Borrar mi cuenta para siempre'}
        </button>
        <button type="button" className="account-btn" disabled={busy} onClick={cerrar}>
          No, volver
        </button>
      </div>
      {msg && (
        <p className="account-error" role="alert">
          {msg}
        </p>
      )}
    </form>
  );
}

/** Privacidad, normas y aviso legal: páginas públicas de libotown.es (las enlaza también la ficha de la Play Store) */
function Legal() {
  return (
    <section className="account-section account-legal">
      <h3>Privacidad y normas</h3>
      <p className="account-row account-legal__links">
        <a href={LEGAL.privacidad} target="_blank" rel="noopener">
          Política de privacidad
        </a>
        <a href={LEGAL.normas} target="_blank" rel="noopener">
          Normas de la comunidad
        </a>
        <a href={LEGAL.avisoLegal} target="_blank" rel="noopener">
          Aviso legal
        </a>
      </p>
    </section>
  );
}

/**
 * Sonido de la interfaz (SPEC §17.5): efectos activados y su volumen propio (preferencias de este dispositivo).
 * Arrastrar el volumen no suena; solo «Probar» reproduce una muestra.
 */
function UiSound() {
  const { state, actions } = useLibrary();
  const { sfx, uiVolume = 0.25 } = state.settings;
  const pct = Math.round(uiVolume * 100);
  return (
    <section className="account-section">
      <h3>Sonido de la interfaz</h3>
      <label className="account-check">
        <input type="checkbox" checked={sfx !== false} onChange={(e) => actions.setSettings({ sfx: e.target.checked })} />
        Sonidos al tocar (papel, madera, cerámica…)
      </label>
      <label className="account-range">
        <span>Volumen de los efectos: {pct} %</span>
        <input type="range" min="0" max="100" step="5" value={pct} disabled={sfx === false} onChange={(e) => actions.setSettings({ uiVolume: Number(e.target.value) / 100 })} aria-valuetext={`${pct} %`} />
      </label>
      <div className="account-row">
        <button type="button" className="account-btn" disabled={sfx === false} onClick={() => playUiSound('save')}>
          Probar
        </button>
      </div>
      <p className="account-hint">El sonido ambiental (mar y brisa) se enciende y apaga con los auriculares de la habitación.</p>
      <h3>Ambiente</h3>
      <label className="account-check">
        <input type="checkbox" checked={state.settings.bookVibe !== false} onChange={(e) => actions.setSettings({ bookVibe: e.target.checked })} />
        Teñir la luz de la habitación con el tono del libro que leo
      </label>
      <h3>Ayudas visuales</h3>
      <label className="account-range">
        <span>La «!» sobre lo siguiente que hay que tocar (café-librería)</span>
        <select value={state.settings.ayudasCafe ?? 'auto'} onChange={(e) => actions.setSettings({ ayudasCafe: e.target.value })}>
          <option value="auto">Al empezar (niveles 1 y 2) y si me quedo parado</option>
          <option value="siempre">Siempre</option>
          <option value="nunca">Nunca</option>
        </select>
      </label>
    </section>
  );
}

/**
 * Libo, el gato guía (docs/qa/libo.md): cómo se porta. Viaja con tus ajustes. `foco`: se abre desde su bocadillo y la
 * sección se pone a la vista.
 */
function LiboAjustes({ foco = false }) {
  const { state, actions } = useLibrary();
  const { modo } = liboDe(state.settings);
  const ref = useRef(null);
  useEffect(() => {
    if (!foco) return;
    ref.current?.scrollIntoView({ block: 'start' });
    ref.current?.querySelector('input:checked')?.focus({ preventScroll: true });
  }, [foco]);
  return (
    <section ref={ref} className="account-section account-libo" aria-labelledby="account-libo-t">
      <h3 id="account-libo-t">
        <img src={poseUrl(modo === 'llamar' ? 'lee' : modo === 'descansa' ? 'duerme' : 'saluda')} alt="" aria-hidden="true" width="46" height="44" /> Libo, el gato guía
      </h3>
      <fieldset className="account-libo__modos">
        <legend>Cómo se porta Libo</legend>
        {Object.entries(MODOS).map(([id, nombre]) => (
          <label key={id} className="account-check">
            <input type="radio" name="libo-modo" value={id} checked={modo === id} onChange={() => actions.setSettings(cambiarModo(state.settings, id))} />
            {nombre}
          </label>
        ))}
      </fieldset>
      <p className="account-hint">
        {modo === 'sugiere'
          ? 'Te enseña cada sitio la primera vez y te recuerda alguna cosa, como mucho una al día.'
          : modo === 'llamar'
            ? 'Se queda en su esquina y solo habla cuando le tocas.'
            : 'No sale en las esquinas. Puedes despertarle desde aquí cuando quieras.'}
      </p>
    </section>
  );
}

export function AccountPanel({ onClose, onOpenProfile, foco = null }) {
  const cloud = useCloud();
  const [borrada, setBorrada] = useState(false);
  const [later,setLater] = useState(null);
  const [receipt,setReceipt] = useState(null);
  const owner=cloud.user?.id;
  const [recuperacion, recuperar] = useState(null);
  useEffect(() => {
    if (recuperacion && (cloud.conflict || recuperacion.cuenta !== (owner ?? 'local'))) recuperar(null);
  }, [recuperacion, cloud.conflict, owner]);
  const comparing=cloud.conflict && later!==cloud.conflict;
  const close=()=>{if(!comparing || cloud.status!=='syncing')onClose();};
  if(comparing) return (
    <PanelShell onClose={close} label="Mi biblioteca en la nube" variant="account">
      <BibliotecaNube key={owner} cloud={cloud} later={()=>setLater(cloud.conflict)} done={choice=>setReceipt({owner,choice})}/>
    </PanelShell>
  );


  if (recuperacion?.cuenta === (owner ?? 'local') && !cloud.conflict) {
    return <RecuperarLibro copia={recuperacion} cloud={cloud} volver={()=>recuperar(false)} />;
  }
  return (
    <PanelShell onClose={onClose} label="Tu cuenta" variant="account">
      <div className="account paper-sheet">
        <div className="account__head">
          <h2>Tu cuenta</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
            ×
          </button>
        </div>

        {receipt && receipt.owner===owner && !cloud.conflict && <LuaCopia success={receipt.choice}/>}
        {!cloud.enabled ? (
          <p className="account-status" data-status="off">
            <CloudOff aria-hidden="true" /> Esta versión no tiene la nube configurada: tus datos viven solo en este dispositivo. Usa las copias para pasarlos a otro.
          </p>
        ) : (
          <section className="account-section">
            <p className="account-status" data-status={cloud.status} role="status">
              {cloud.status === 'synced' ? <CloudCheck aria-hidden="true" /> : cloud.status === 'offline' || cloud.status === 'signed-out' ? <CloudOff aria-hidden="true" /> : <RefreshCw aria-hidden="true" />}
              {STATUS_TEXT[cloud.status] ?? ''}
            </p>
            {cloud.error && !cloud.conflict && <p className="account-error" role="alert">{cloud.error}</p>}
            {borrada && !cloud.user && (
              <p className="account-hint" role="status">
                Tu cuenta se ha borrado. Lo de este dispositivo sigue aquí: puedes seguir usando Libotown sin cuenta.
              </p>
            )}

            {cloud.user ? (
              <>
                <p className="account-who">
                  Has entrado como <strong>{cloud.user.email}</strong>
                  <br />
                  Última sincronización: {when(cloud.lastSync)}
                </p>
                {cloud.conflict && (
                  <button type="button" className="account-btn account-btn--primary" onClick={()=>setLater(null)}>Comparar versiones</button>
                )}
                <div className="account-row">
                  <button type="button" className="account-btn" onClick={cloud.syncNow} disabled={cloud.status === 'syncing' || Boolean(cloud.conflict)}>
                    <RefreshCw aria-hidden="true" /> Sincronizar ahora
                  </button>
                  <button type="button" className="account-btn" disabled={cloud.status === 'syncing'} onClick={cloud.signOut}>
                    <LogOut aria-hidden="true" /> Cerrar sesión
                  </button>
                </div>
                <BorrarCuenta
                  onBorrada={async () => {
                    await cloud.signOut();
                    setBorrada(true);
                  }}
                />
              </>
            ) : (
              cloud.status !== 'loading' && <SignIn />
            )}
          </section>
        )}

        {/* Acceso al perfil de la comunidad (el mismo que abre la tablet de la sala social) */}
        {onOpenProfile && (
          <section className="account-section">
            <h3>Mi Perfil & Avatar</h3>
            <p className="account-hint">Tu alias, tu avatar y lo que decidas compartir con otros lectores.</p>
            <button type="button" className="account-btn" onClick={onOpenProfile}>
              Abrir mi perfil
            </button>
          </section>
        )}
        <Backups key={cloud.user?.id ?? 'local'} recuperar={recuperar} volver={recuperacion === false} />
        <UiSound />
        <LiboAjustes foco={foco === 'libo'} />
        <Legal />
      </div>
    </PanelShell>
  );
}
