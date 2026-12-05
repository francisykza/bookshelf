// 1.193 · Lo que compras en el almacén llega a tu piso en una caja (Francisco, 2-12-2026: «Me gusta mucho lo de la caja [...] Donde
// más podríamos introducir eso»; «Sí, las dos» a la maqueta de qa-report/caja-mas-propuesta/). El servidor ya te lo ha dado al
// pagar (está en tu inventario y se coloca en Decorar como siempre): la caja es solo cómo lo recibes. Aquí, en este dispositivo,
// se recuerda qué pedidos esperan su caja junto a la puerta; al abrirla, se olvida. Lo comprado en otro dispositivo no trae caja
// aquí, y un pedido que se queda sin abrir no estorba: nunca se pierde nada, porque ya es tuyo.
const clave = (uid) => `bookshelf:pedidos-almacen:${uid}`;
const MAX = 12;

function leer(uid) {
  try {
    const v = JSON.parse(localStorage.getItem(clave(uid)) ?? '[]');
    return Array.isArray(v) ? v.filter((p) => p && typeof p.clave === 'string' && Array.isArray(p.articulos) && p.articulos.length) : [];
  } catch {
    return [];
  }
}
function escribir(uid, v) {
  try {
    localStorage.setItem(clave(uid), JSON.stringify(v));
  } catch {
    // Sin almacenamiento (ventana privada…), lo comprado está igual en tu balda de Decorar
  }
}

/** Los muebles de un pedido, uno por copia, en el orden del carrito: [{ id, n }] → ['puf', 'puf', 'lampara']. */
export const unoPorCopia = (articulos) => articulos.flatMap(({ id, n }) => Array.from({ length: Math.max(1, Math.min(20, Math.floor(n) || 1)) }, () => id));

/**
 * Pagado un pedido (`clave`, la de la compra; `articulos`, [{ id, n }]): espera en su caja junto a tu puerta. 1.201: con
 * `{ premio: n }`, es el premio de la obra `n` (la miniatura única), que llega envuelto.
 */
export function llegaPedido(uid, clavePedido, articulos, { premio = null, origen = null } = {}) {
  if (!uid || !clavePedido) return;
  const limpios = (articulos ?? []).filter((a) => a && typeof a.id === 'string').map((a) => ({ id: a.id, n: Math.max(1, Math.floor(a.n) || 1) }));
  if (!limpios.length) return;
  const v = leer(uid).filter((p) => p.clave !== clavePedido);
  escribir(uid, [...v, { clave: clavePedido, articulos: limpios, creado: new Date().toISOString(), ...(Number.isInteger(premio) ? { premio } : null), ...(origen ? { origen } : null) }].slice(-MAX));
}

/** Los pedidos que esperan su caja, del más antiguo al más nuevo: [{ tipo: 'pedido', id, clave, muebles }] (el premio de una obra, `tipo: 'premio'` y `obra`). */
export function pedidosPorAbrir(uid) {
  if (!uid) return [];
  return leer(uid).map((p) => ({
    tipo: Number.isInteger(p.premio) ? 'premio' : 'pedido',
    id: `pedido:${p.clave}`,
    clave: p.clave,
    muebles: unoPorCopia(p.articulos),
    creado: p.creado ?? null,
    ...(Number.isInteger(p.premio) ? { obra: p.premio } : null),
    // 1.209 · De dónde viene el premio: de una obra (sin origen) o del calendario de visitas
    ...(p.origen ? { origen: p.origen } : null),
  }));
}

/** Abierta la caja del pedido: ya no espera. */
export function abrirPedido(uid, clavePedido) {
  if (!uid) return;
  escribir(
    uid,
    leer(uid).filter((p) => p.clave !== clavePedido),
  );
}
