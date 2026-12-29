// Libocoins, bloques 2 y 3 (docs/qa/libocoins.md): tu saldo, para la moneda que Libo lleva al lado. Se lee del dato común
// (`edificio/saldo.js`), que ya rellenan las respuestas del servidor que lo traen (el inventario de tu piso, la Lonja, la caja
// del almacén…). Al llegar a una escena, si lo último que se sabe tiene más de unos segundos, se pregunta una vez por el
// inventario (la misma consulta que tu piso); si falla (sin red, sin la migración), la moneda no sale.
import { useEffect, useSyncExternalStore } from 'react';
import { leerSaldo, oirSaldo, sesionSaldo } from '../edificio/saldo';
import { loadInventario } from '../edificio/service';

const FRESCO_MS = 10000;
let pidiendo = null;

/** { tickets, ganado }: el saldo (null si no hay que enseñarlo o aún no se sabe) y lo ganado sin celebrar todavía. */
export function useSaldoLibo(activo) {
  const saldo = useSyncExternalStore(oirSaldo, leerSaldo, leerSaldo);
  const sesion = sesionSaldo();
  useEffect(() => {
    if (!activo || sesion !== sesionSaldo() || pidiendo === sesion || Date.now() - leerSaldo().t < FRESCO_MS) return;
    pidiendo = sesion;
    loadInventario()
      .catch(() => null)
      .finally(() => {
        if (pidiendo === sesion) pidiendo = null;
      });
  }, [activo, sesion]);
  return activo ? { tickets: saldo.tickets, ganado: saldo.ganado } : { tickets: null, ganado: 0 };
}
