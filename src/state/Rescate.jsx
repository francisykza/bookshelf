import { cantidades, resumen } from './copias';
import { useState } from 'react';
import './rescate.css';

function descargar(texto, nombre) {
  const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = 'libotown-' + nombre + '-' + Date.now() + '.json';
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function Rescate({ original, restaurar }) {
  const [aviso, informar] = useState('');
  const [copia, elegir] = useState(null);
  const bloqueado = original === undefined;
  async function preparar(evento) {
    const archivo = evento.target.files[0];
    evento.target.value = '';
    if (!archivo) return;
    elegir(null);
    informar('Comprobando copia…');
    try {
      const texto = await archivo.text();
      const biblioteca = restaurar(texto, false);
      elegir({ texto, detalle: cantidades(resumen(biblioteca)), nombre: archivo.name });
      informar('');
    } catch {
      informar('No se pudo leer esa copia de Libotown. El original sigue intacto.');
    }
  }
  return (
    <main className="rescate-fondo">
      <section className="rescate" aria-labelledby="rescate-titulo">
        <h1 id="rescate-titulo">No se pudo abrir tu biblioteca</h1>
        <p>{bloqueado ? 'No podemos acceder al almacenamiento de este dispositivo. Revisa los permisos del navegador y vuelve a intentarlo.' : 'Conservamos el original sin cambios. Puedes descargarlo o abrir una copia de Libotown.'}</p>
        <p>La sincronización está en pausa.</p>
        <button onClick={() => location.reload()}>Volver a intentar</button>
        {!bloqueado && <>
          <button onClick={() => descargar(original, 'original')}>Descargar original</button>
          <label>Elegir copia de seguridad<input type="file" accept=".json,application/json" onChange={preparar} /></label>
          {copia && <>
            <p>{copia.nombre} · {copia.detalle}. Se conservará el original por separado y esta copia pasará a ser tu biblioteca local.</p>
            <button onClick={() => {
              try {
                restaurar(copia.texto, true);
                location.reload();
              } catch {
                informar('No se pudo completar la recuperación. Comprueba el espacio disponible y vuelve a abrir la aplicación.');
              }
            }}>Restaurar esta copia</button>
          </>}
        </>}
        <div role="status">{aviso}</div>
      </section>
    </main>
  );
}

export function AvisoGuardado({ estado, reintentar, motivo }) {
  const [compacto, reducir] = useState(false);
  const [errorCopia, informar] = useState(false);
  const conflicto = motivo === 'conflicto';
  const ayuda = {
    espacio: 'Falta espacio en el navegador. Descarga una copia antes de liberar espacio. No borres los datos de Libotown.',
    permiso: 'El navegador ha bloqueado el guardado. Revisa los permisos de almacenamiento de este sitio.',
    conflicto: 'La biblioteca cambió en otra pestaña. Descarga tus cambios antes de recargar. Conservamos la versión del dispositivo.',
    otro: 'Descarga una copia y revisa el espacio y los permisos del navegador.',
  };
  if (compacto) return <button className="rescate-mini" onClick={() => reducir(false)}>⚠ Cambios sin guardar · Ver opciones</button>;
  return (
    <aside className="rescate rescate-aviso" aria-label="Guardado local">
      <strong role="alert">Cambios sin guardar en este dispositivo</strong>
      <p>{ayuda[motivo]}</p>
      {!conflicto && <p>No cierres la aplicación. Reintentamos cada 15 segundos.</p>}
      <p>La copia incluye {cantidades({ libros: estado.books.length, sesiones: estado.progress.readingLog.length, citas: estado.books.reduce((n, b) => n + (b.quotes?.length ?? 0), 0) })}.</p>
      <div>
        <button onClick={() => {
          try {
            descargar(JSON.stringify(estado), 'emergencia');
            informar(false);
          } catch {
            informar(true);
          }
        }}>Descargar copia</button>
        <button onClick={reintentar}>Reintentar</button>
      </div>
      {errorCopia && <p role="alert">No se pudo iniciar la descarga. Mantén abierta la aplicación y vuelve a intentarlo.</p>}
      <button className="rescate-reducir" onClick={() => reducir(true)}>Minimizar aviso</button>
    </aside>
  );
}
