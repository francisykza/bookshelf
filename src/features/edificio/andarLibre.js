// 1.178 · Andar libre: «donde toques vayas». Francisco, 30-11-2026: «quiero que hagas la navegación en el almacen y todos los
// sitios más comoda para el dedo, que donde toques vayas porque hay zonas donde es muy complicado moverse». Hasta ahora las
// escenas que se recorren llevaban por una red fija de pasillos: un toque iba al punto de la red más cercano, no al sitio tocado.
// Aquí, un plano de lo que se pisa (una cuadrícula fina) sacado de las mismas cajas con las que se dibuja la escena (lo que queda
// a la altura del cuerpo es un obstáculo) y un camino por él que esquiva los muebles y llega justo al punto tocado (o, si allí hay
// un mueble, al sitio libre más cercano desde el que se ve). Mundo de la app: x a lo ancho, y a lo hondo, z arriba.

/**
 * Un plano vacío de (x0, y0) a (x1, y1), con celdas de `paso` metros, donde `pisa(x, y)` dice si el suelo existe (dentro de las
 * paredes). `radio`: lo que ocupa quien anda (los obstáculos se engordan eso).
 */
export function crearPlano({ x0, y0, x1, y1, paso = 0.2, radio = 0.3, pisa = () => true }) {
  const cols = Math.ceil((x1 - x0) / paso);
  const rows = Math.ceil((y1 - y0) / paso);
  const libre = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j += 1)
    for (let i = 0; i < cols; i += 1) {
      const x = x0 + (i + 0.5) * paso;
      const y = y0 + (j + 0.5) * paso;
      // El suelo de la celda y un poco alrededor (para no rozar las paredes que `pisa` no ve como cajas)
      libre[j * cols + i] = pisa(x, y) && pisa(x - radio * 0.6, y) && pisa(x + radio * 0.6, y) && pisa(x, y - radio * 0.6) && pisa(x, y + radio * 0.6) ? 1 : 0;
    }
  return { x0, y0, x1, y1, paso, radio, cols, rows, libre, grupos: null };
}

/** Tapa en el plano un rectángulo del suelo (engordado con el radio de quien anda). */
export function taparRect(plano, ax, ay, bx, by, engorde = plano.radio) {
  const { x0, y0, paso, cols, rows, libre } = plano;
  const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - engorde - x0) / paso - 0.5) + 1);
  const i1 = Math.min(cols - 1, Math.ceil((Math.max(ax, bx) + engorde - x0) / paso - 0.5) - 1);
  const j0 = Math.max(0, Math.floor((Math.min(ay, by) - engorde - y0) / paso - 0.5) + 1);
  const j1 = Math.min(rows - 1, Math.ceil((Math.max(ay, by) + engorde - y0) / paso - 0.5) - 1);
  for (let j = j0; j <= j1; j += 1) for (let i = i0; i <= i1; i += 1) libre[j * cols + i] = 0;
  plano.grupos = null;
}

/**
 * Tapa lo que queda a la altura del cuerpo: cada caja [x0, y0, z0, x1, y1, z1] que corta la franja de `suelo + bajo` a
 * `suelo + alto` (las alfombras y lo que cuelga del techo no estorban).
 */
export function taparCajas(plano, cajas, { suelo = 0, bajo = 0.12, alto = 1.7 } = {}) {
  for (const [ax, ay, az, bx, by, bz] of cajas) {
    if (bz <= suelo + bajo || az >= suelo + alto) continue;
    if (bx < plano.x0 || ax > plano.x1 || by < plano.y0 || ay > plano.y1) continue;
    taparRect(plano, ax, ay, bx, by);
  }
}

/**
 * Las cajas de un kit de dibujo ({ pos } en coordenadas de Three: x, z arriba, y; 36 vértices por caja, como lo dejan los
 * `pushBox` de las escenas), en el mundo de la app: [x0, y0, z0, x1, y1, z1]. `m`: una matriz de Three (elements) opcional,
 * para las piezas colocadas con su posición y su giro.
 */
export function cajasDeKit(pos, m = null) {
  const out = [];
  const n = Math.floor(pos.length / 108) * 108;
  for (let k = 0; k < n; k += 108) {
    let ax = Infinity;
    let ay = Infinity;
    let az = Infinity;
    let bx = -Infinity;
    let by = -Infinity;
    let bz = -Infinity;
    for (let v = k; v < k + 108; v += 3) {
      let tx = pos[v];
      let tz = pos[v + 1];
      let ty = pos[v + 2];
      if (m) {
        const e = m;
        const X = e[0] * tx + e[4] * tz + e[8] * ty + e[12];
        const Z = e[1] * tx + e[5] * tz + e[9] * ty + e[13];
        const Y = e[2] * tx + e[6] * tz + e[10] * ty + e[14];
        tx = X;
        tz = Z;
        ty = Y;
      }
      if (tx < ax) ax = tx;
      if (tx > bx) bx = tx;
      if (ty < ay) ay = ty;
      if (ty > by) by = ty;
      if (tz < az) az = tz;
      if (tz > bz) bz = tz;
    }
    out.push([ax, ay, az, bx, by, bz]);
  }
  return out;
}

/**
 * Las cajas de lo dibujado bajo `raiz` (una escena o un grupo de Three), con su posición y su giro: solo mallas de cajas (sin
 * índices, 36 vértices por caja), opacas y visibles; ni las repetidas (InstancedMesh) ni las marcadas `userData.sinPlano`.
 * Devuelve { cajas, mallas } (las mallas, para mirar qué hay bajo el dedo).
 */
export function cajasDeEscena(raiz) {
  raiz.updateMatrixWorld(true);
  const cajas = [];
  const mallas = [];
  raiz.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || m.userData.sinPlano || m.geometry.index) return;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    if (!mat || mat.transparent || mat.visible === false) return;
    const pos = m.geometry.attributes.position?.array;
    if (!pos || pos.length % 108) return;
    const el = m.matrixWorld.elements;
    const ident = el.every((v, i) => Math.abs(v - (i % 5 === 0 ? 1 : 0)) < 1e-9);
    for (const c of cajasDeKit(pos, ident ? null : el)) cajas.push(c);
    mallas.push(m);
  });
  return { cajas, mallas };
}

/**
 * Lo primero fijo que hay bajo el dedo (`ray`, un Raycaster ya apuntado) antes de llegar al suelo, a la altura de un mueble
 * (de `bajo` a `alto` sobre `suelo`): su pie, { x, y } en el mundo de la app; o null. `lejos`: a qué distancia está el suelo bajo
 * el dedo. Así tocar un mueble, un tabique o una estantería lleva hasta allí, y no al suelo de detrás.
 */
export function golpeFijo(ray, mallas, { suelo = 0, lejos = Infinity, bajo = 0.08, alto = 3.2 } = {}) {
  for (const h of ray.intersectObjects(mallas, false)) {
    if (h.distance >= lejos - 0.05) break;
    const a = h.point.y - suelo;
    if (a < bajo || a > alto) continue;
    return { x: h.point.x, y: h.point.z };
  }
  return null;
}

const celda = (plano, x, y) => {
  const i = Math.floor((x - plano.x0) / plano.paso);
  const j = Math.floor((y - plano.y0) / plano.paso);
  return i < 0 || j < 0 || i >= plano.cols || j >= plano.rows ? -1 : j * plano.cols + i;
};
const centro = (plano, c) => [plano.x0 + ((c % plano.cols) + 0.5) * plano.paso, plano.y0 + (Math.floor(c / plano.cols) + 0.5) * plano.paso];

/** ¿Se puede estar en (x, y)? */
export function libreEn(plano, x, y) {
  const c = celda(plano, x, y);
  return c >= 0 && plano.libre[c] === 1;
}

// Los grupos de celdas libres que se tocan (lo que se alcanza andando desde cada una), una vez por plano
function grupos(plano) {
  if (plano.grupos) return plano.grupos;
  const { cols, rows, libre } = plano;
  const g = new Int32Array(cols * rows).fill(-1);
  let n = 0;
  const cola = new Int32Array(cols * rows);
  for (let s = 0; s < cols * rows; s += 1) {
    if (!libre[s] || g[s] >= 0) continue;
    let a = 0;
    let b = 0;
    cola[b++] = s;
    g[s] = n;
    while (a < b) {
      const c = cola[a++];
      const i = c % cols;
      for (const d of [i > 0 ? -1 : 0, i < cols - 1 ? 1 : 0, -cols, cols]) {
        const v = c + d;
        if (!d || v < 0 || v >= cols * rows || !libre[v] || g[v] >= 0) continue;
        g[v] = n;
        cola[b++] = v;
      }
    }
    n += 1;
  }
  plano.grupos = g;
  return g;
}

/** La celda libre más cercana a (x, y) (del grupo `grupo`, si se dice), hasta `lejos` metros; o -1. */
function cercana(plano, x, y, grupo = -1, lejos = 4) {
  const g = grupos(plano);
  const c0 = celda(plano, x, y);
  const ok = (c) => c >= 0 && plano.libre[c] && (grupo < 0 || g[c] === grupo);
  if (ok(c0)) return c0;
  const { cols, rows, paso } = plano;
  const i0 = Math.floor((x - plano.x0) / paso);
  const j0 = Math.floor((y - plano.y0) / paso);
  const R = Math.ceil(lejos / paso);
  let mejor = -1;
  let dm = Infinity;
  for (let r = 1; r <= R; r += 1) {
    for (let j = j0 - r; j <= j0 + r; j += 1)
      for (let i = i0 - r; i <= i0 + r; i += 1) {
        if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) !== r || i < 0 || j < 0 || i >= cols || j >= rows) continue;
        const c = j * cols + i;
        if (!ok(c)) continue;
        const [cx, cy] = centro(plano, c);
        const d = Math.hypot(cx - x, cy - y);
        if (d < dm) {
          dm = d;
          mejor = c;
        }
      }
    // Lo más cercano ya no puede mejorar con un anillo más (está a más de r · paso)
    if (mejor >= 0 && dm <= r * paso) break;
  }
  return mejor;
}

/** ¿Se va en línea recta de (ax, ay) a (bx, by) sin pisar nada tapado? */
function aLaVista(plano, ax, ay, bx, by) {
  const L = Math.hypot(bx - ax, by - ay);
  const n = Math.max(1, Math.ceil(L / (plano.paso * 0.4)));
  for (let k = 0; k <= n; k += 1) {
    const c = celda(plano, ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n);
    if (c < 0 || !plano.libre[c]) return false;
  }
  return true;
}

/**
 * El camino de (desde) a (hasta) por lo libre: { pts: [[x, y], …] sin el de salida, llega: [x, y], exacto }. Si en el punto
 * tocado hay un mueble o una pared, se llega al sitio libre más cercano (`exacto` = false). Si desde donde estás no se puede
 * llegar (otro lado de una pared sin paso), null.
 */
export function camino(plano, desde, hasta) {
  const g = grupos(plano);
  // Si estás en una celda tapada (rozando un mueble), sales por la libre más cercana
  const s = cercana(plano, desde[0], desde[1], -1, 2);
  if (s < 0) return null;
  const grupo = g[s];
  const t = cercana(plano, hasta[0], hasta[1], grupo, 6);
  if (t < 0) return null;
  const exacto = t === celda(plano, hasta[0], hasta[1]);
  const fin = exacto ? [hasta[0], hasta[1]] : centro(plano, t);
  const { cols, rows, libre } = plano;
  // A* en 8 direcciones (en diagonal solo si las dos de al lado están libres)
  const N = cols * rows;
  const gs = new Float32Array(N).fill(Infinity);
  const de = new Int32Array(N).fill(-1);
  const cerrado = new Uint8Array(N);
  const heap = [];
  const [tx, ty] = [t % cols, Math.floor(t / cols)];
  const h = (c) => {
    const dx = Math.abs((c % cols) - tx);
    const dy = Math.abs(Math.floor(c / cols) - ty);
    return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
  };
  const push = (c, f) => {
    heap.push([f, c]);
    let k = heap.length - 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (heap[p][0] <= heap[k][0]) break;
      [heap[p], heap[k]] = [heap[k], heap[p]];
      k = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let k = 0;
      for (;;) {
        const a = 2 * k + 1;
        const b = a + 1;
        let m = k;
        if (a < heap.length && heap[a][0] < heap[m][0]) m = a;
        if (b < heap.length && heap[b][0] < heap[m][0]) m = b;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]];
        k = m;
      }
    }
    return top[1];
  };
  gs[s] = 0;
  push(s, h(s));
  const VEC = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, Math.SQRT2],
    [1, -1, Math.SQRT2],
    [-1, 1, Math.SQRT2],
    [-1, -1, Math.SQRT2],
  ];
  while (heap.length) {
    const c = pop();
    if (cerrado[c]) continue;
    cerrado[c] = 1;
    if (c === t) break;
    const i = c % cols;
    const j = Math.floor(c / cols);
    for (const [di, dj, w] of VEC) {
      const ni = i + di;
      const nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue;
      const v = nj * cols + ni;
      if (!libre[v] || cerrado[v]) continue;
      if (di && dj && (!libre[j * cols + ni] || !libre[nj * cols + i])) continue;
      const ng = gs[c] + w;
      if (ng < gs[v]) {
        gs[v] = ng;
        de[v] = c;
        push(v, ng + h(v));
      }
    }
  }
  if (!cerrado[t]) return null;
  const celdas = [];
  for (let c = t; c !== s && c >= 0; c = de[c]) celdas.push(c);
  celdas.reverse();
  const bruto = celdas.map((c) => centro(plano, c));
  if (bruto.length) bruto[bruto.length - 1] = fin;
  else bruto.push(fin);
  // Se tira del hilo: de cada punto, al más lejano que se ve en línea recta
  const pts = [];
  let [ax, ay] = libreEn(plano, desde[0], desde[1]) ? desde : centro(plano, s);
  if (!libreEn(plano, desde[0], desde[1])) pts.push([ax, ay]);
  let k = 0;
  while (k < bruto.length) {
    let m = bruto.length - 1;
    while (m > k && !aLaVista(plano, ax, ay, bruto[m][0], bruto[m][1])) m -= 1;
    pts.push(bruto[m]);
    [ax, ay] = bruto[m];
    k = m + 1;
  }
  return { pts, llega: fin, exacto };
}
