// Un solo reloj para el piso y los exteriores. La hora manual y el tiempo
// duran lo que la pestaña. Solo el automático se recuerda entre sesiones.
const auto = 'libotown:luzAutomatica';
const manual = 'libotown:horaSesion';
const tiempo = 'libotown:climaSesion';
export const horas = ['alba', 'dia', 'tarde', 'noche'];
export const climas = ['despejado', 'nublado', 'lluvia'];
export function franja(h) {
  return h < 6 || h >= 21 ? 'noche' : h < 9 ? 'alba' : h < 18 ? 'dia' : 'tarde';
}
function leer(clave) {
  try {
    return (clave === auto ? localStorage : sessionStorage).getItem(clave);
  } catch {
    return null;
  }
}
function guardar(clave, valor) {
  try {
    const destino = clave === auto ? localStorage : sessionStorage;
    if (valor) destino.setItem(clave, valor);
    else destino.removeItem(clave);
  } catch {
    /* Con almacenamiento restringido, conservar el estado en memoria. */
  }
}
const inicial = leer(manual);
let modo = leer(auto) === '1' ? 'auto' : horas.includes(inicial) ? inicial : 'tarde';
let clima = leer(tiempo);
if (!climas.includes(clima)) clima = 'despejado';
const oyentes = new Set();
let timer;
function estado() {
  return { modo, clima, hora: modo === 'auto' ? franja(new Date().getHours()) : modo };
}
let valor = estado();
export function ambiente() {
  if (!oyentes.size && valor.modo === 'auto' && valor.hora !== franja(new Date().getHours())) valor = estado();
  return valor;
}
function sincronizar() {
  clearTimeout(timer);
  const nuevo = estado();
  if (oyentes.size && modo === 'auto' && !document.hidden) timer = setTimeout(sincronizar, 60000 - (Date.now() % 60000));
  if (nuevo.hora === valor.hora && modo === valor.modo && clima === valor.clima) return;
  valor = nuevo;
  for (const fn of oyentes) fn();
}
function cambioDispositivo(event) {
  if (event.key !== auto) return;
  modo = event.newValue === '1' ? 'auto' : horas.includes(leer(manual)) ? leer(manual) : 'tarde';
  sincronizar();
}
export function escuchar(fn) {
  oyentes.add(fn);
  if (oyentes.size === 1) {
    document.addEventListener('visibilitychange', sincronizar);
    window.addEventListener('pageshow', sincronizar);
    window.addEventListener('storage', cambioDispositivo);
    sincronizar();
  }
  return () => {
    oyentes.delete(fn);
    if (!oyentes.size) {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', sincronizar);
      window.removeEventListener('pageshow', sincronizar);
      window.removeEventListener('storage', cambioDispositivo);
    }
  };
}
export function setHora(h) {
  if (h !== 'auto' && !horas.includes(h)) return;
  modo = h;
  guardar(manual, h === 'auto' ? null : h);
  guardar(auto, h === 'auto' ? '1' : null);
  sincronizar();
}
export function setClima(c) {
  if (!climas.includes(c)) return;
  clima = c;
  guardar(tiempo, c);
  sincronizar();
}
