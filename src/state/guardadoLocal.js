// La copia previa se mantiene intacta si el navegador rechaza la escritura.
// Durante un reintento otra pestaña puede haber guardado su propia versión.
export function crearGuardado(original, leer, escribir) {
  let confirmado = original;
  let pendiente = false;
  return (texto) => {
    try {
      if (pendiente) {
        const disco = leer();
        if (disco !== confirmado && disco !== texto) {
          throw Object.assign(new Error('La biblioteca local ha cambiado.'), { name: 'ConflictoLocal' });
        }
        if (disco !== texto) escribir(texto);
      } else if (texto !== confirmado) {
        escribir(texto);
      }
      confirmado = texto;
      pendiente = false;
    } catch (error) {
      pendiente = true;
      throw error;
    }
  };
}

export function motivoGuardado(error) {
  if (error?.name === 'ConflictoLocal') return 'conflicto';
  if (error?.name === 'QuotaExceededError' || error?.name === 'NS_ERROR_DOM_QUOTA_REACHED') return 'espacio';
  if (error?.name === 'SecurityError' || error?.name === 'NotAllowedError') return 'permiso';
  return 'otro';
}
