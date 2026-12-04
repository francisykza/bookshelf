// Esculpir figuras con volumen para las miniaturas: en vez de amontonar cajas (que el dibujo sombrea todas igual, arriba clara,
// frente medio y lado oscuro, y se leen como láminas), se describe la figura con formas redondas (cápsulas, elipsoides, una
// falda de pliegues), se llena una rejilla de cubitos dentro de ellas y cada cubito de la superficie se colorea según hacia
// dónde mira: luz de frente, sombra en lo que da la espalda y un contraluz. Los cubitos van con `plano` para que el dibujo
// no les ponga encima su sombreado de caras, y los del mismo color se juntan en rectángulos (el relleno de dentro, que no se
// ve, sirve para unirlos). La figura queda cerrada por todos los lados: en el piso se ve desde donde se mire.

const norm = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** Cápsula de `a` a `b` que pasa de radio `ra` a `rb`. `c`: color, o una función (punto, t de 0 a 1) → color. */
export function capsula(a, b, ra, rb, c) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l2 = dot(ab, ab) || 1e-9;
  const r = Math.max(ra, rb);
  return {
    caja: [Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.min(a[2], b[2]) - r, Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + r, Math.max(a[2], b[2]) + r],
    d(p) {
      const t = clamp01(((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / l2);
      return Math.hypot(p[0] - a[0] - ab[0] * t, p[1] - a[1] - ab[1] * t, p[2] - a[2] - ab[2] * t) - (ra + (rb - ra) * t);
    },
    color(p) {
      if (typeof c !== 'function') return c;
      const t = clamp01(((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / l2);
      return c(p, t);
    },
  };
}

/** Elipsoide de centro `p` y semiejes `r` (x, y, z). */
export function elipsoide(p, r, c) {
  const m = Math.min(r[0], r[1], r[2]);
  return {
    caja: [p[0] - r[0], p[1] - r[1], p[2] - r[2], p[0] + r[0], p[1] + r[1], p[2] + r[2]],
    d(q) {
      return (Math.hypot((q[0] - p[0]) / r[0], (q[1] - p[1]) / r[1], (q[2] - p[2]) / r[2]) - 1) * m;
    },
    color: typeof c === 'function' ? (q) => c(q) : () => c,
  };
}

/**
 * Una falda o túnica vertical de `z0` a `z1` alrededor del eje (`x`, `y`): radio `radio(t)` (t de 0 abajo a 1 arriba), con
 * `n` pliegues de hondo `hondo`, achatada en y por `ay`. `c(ángulo, t)` da el color (para abrirla por delante o ribetearla).
 * El bajo ondea con `onda`.
 */
export function falda({ x, y, z0, z1, radio, n = 12, hondo = 0.012, ay = 1, onda = 0, c }) {
  const rmax = Math.max(radio(0), radio(0.5), radio(1)) + hondo;
  return {
    caja: [x - rmax, y - rmax, z0 - onda, x + rmax, y + rmax, z1],
    d(p) {
      const dx = p[0] - x;
      const dy = (p[1] - y) / ay;
      const ang = Math.atan2(dy, dx);
      const bajo = z0 - onda * Math.sin(ang * 3 + 1.3);
      const t = clamp01((p[2] - bajo) / (z1 - bajo));
      const rr = radio(t) + hondo * Math.sin(ang * n) * (1 - t * 0.6);
      const lado = (Math.hypot(dx, dy) - rr) * 0.8;
      const fuera = Math.max(bajo - p[2], p[2] - z1);
      return Math.max(lado, fuera);
    },
    color(p) {
      const ang = Math.atan2((p[1] - y) / ay, p[0] - x);
      const bajo = z0 - onda * Math.sin(ang * 3 + 1.3);
      return c(ang, clamp01((p[2] - bajo) / (z1 - bajo)));
    },
  };
}

// La cámara de las miniaturas mira desde +x, +y y arriba (YAW = 45°, 30° de alto).
const VISTA = norm([0.612, 0.612, 0.5]);

/**
 * Llena las formas `prims` con cubitos de lado `v` y devuelve las cajas de su superficie, coloreadas con la luz:
 * - `luz`: dirección de la luz principal (hacia la luz), `ambiente`: lo que se ve en sombra (0 a 1).
 * - `contra`: [{ dir, color, fuerza }], luces de detrás que perfilan los bordes (el sol rojo).
 * - `puntos`: [{ p, color, fuerza, alcance }], luces cercanas (el escudo de oro).
 * - `suave`: cuánto se funden las formas al tocarse.
 * - `centro`, `escala`: la figura se dibuja a escala 1 y sale agrandada `escala` veces alrededor de `centro` (con `v` el
 *   cubito a escala 1).
 */
export function esculpir(prims, { v = 0.01, luz = [-0.3, 0.6, 0.75], ambiente = 0.42, contra = [], puntos = [], suave = 0.012, pasos = 7, centro = [0, 0, 0], escala = 1, pliegues = 0 } = {}) {
  const L = norm(luz);
  const aMundo = (x, k) => centro[k] + (x - centro[k]) * escala;
  const caja = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const pr of prims) for (let k = 0; k < 3; k += 1) {
    caja[k] = Math.min(caja[k], pr.caja[k]);
    caja[k + 3] = Math.max(caja[k + 3], pr.caja[k + 3]);
  }
  const m = 2 * v + suave;
  const o = [caja[0] - m, caja[1] - m, caja[2] - m];
  const nx = Math.ceil((caja[3] - caja[0] + 2 * m) / v) + 1;
  const ny = Math.ceil((caja[4] - caja[1] + 2 * m) / v) + 1;
  const nz = Math.ceil((caja[5] - caja[2] + 2 * m) / v) + 1;
  const dist = new Float32Array(nx * ny * nz).fill(1);
  const quien = new Int32Array(nx * ny * nz).fill(-1);
  const idx = (i, j, k) => (k * ny + j) * nx + i;
  const smin = (a, b) => {
    const h = clamp01(0.5 + (0.5 * (b - a)) / suave);
    return b + (a - b) * h - suave * h * (1 - h);
  };
  prims.forEach((pr, n) => {
    const i0 = Math.max(0, Math.floor((pr.caja[0] - m - o[0]) / v));
    const j0 = Math.max(0, Math.floor((pr.caja[1] - m - o[1]) / v));
    const k0 = Math.max(0, Math.floor((pr.caja[2] - m - o[2]) / v));
    const i1 = Math.min(nx - 1, Math.ceil((pr.caja[3] + m - o[0]) / v));
    const j1 = Math.min(ny - 1, Math.ceil((pr.caja[4] + m - o[1]) / v));
    const k1 = Math.min(nz - 1, Math.ceil((pr.caja[5] + m - o[2]) / v));
    const p = [0, 0, 0];
    for (let k = k0; k <= k1; k += 1) {
      p[2] = o[2] + k * v;
      for (let j = j0; j <= j1; j += 1) {
        p[1] = o[1] + j * v;
        for (let i = i0; i <= i1; i += 1) {
          p[0] = o[0] + i * v;
          const d = pr.d(p);
          const q = idx(i, j, k);
          if (d < dist[q]) quien[q] = n;
          dist[q] = quien[q] === -1 ? d : smin(dist[q], d);
        }
      }
    }
  });
  const dentro = (i, j, k) => i >= 0 && j >= 0 && k >= 0 && i < nx && j < ny && k < nz && dist[idx(i, j, k)] < 0;
  // 1.201 · Los pliegues (opcional): cuánto de lo que rodea a un cubito de la superficie está lleno. En lo llano, la mitad; en
  // un surco (entre dos músculos, bajo el pecho) más, y se oscurece; en un canto, menos, y se aclara un poco. Así se marcan las
  // formas sin dibujar líneas.
  const R = Math.max(2, Math.round(0.045 / v));
  const esfera = [];
  for (let c = -R; c <= R; c += 1) for (let b = -R; b <= R; b += 1) for (let a = -R; a <= R; a += 1) if (a * a + b * b + c * c <= R * R) esfera.push([a, b, c]);
  const lleno = (i, j, k) => {
    let n = 0;
    // Lleno «suave»: con la distancia y no con el cubito, para que no salga moteado
    for (const [a, b, c] of esfera) {
      const x = i + a;
      const y = j + b;
      const z = k + c;
      if (x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz) n += clamp01(0.5 - dist[idx(x, y, z)] / (2 * v));
    }
    return n / esfera.length;
  };
  // Cada cubito de la superficie con su color (0 = vacío, -1 = por dentro: no se ve, vale de relleno para cualquier color)
  const q = Math.max(2, Math.round(255 / (pasos * 5)));
  const colores = [];
  const claveDe = new Map();
  const celda = new Int32Array(nx * ny * nz);
  for (let k = 1; k < nz - 1; k += 1) {
    for (let j = 1; j < ny - 1; j += 1) {
      for (let i = 1; i < nx - 1; i += 1) {
        if (!dentro(i, j, k)) continue;
        if (dentro(i + 1, j, k) && dentro(i - 1, j, k) && dentro(i, j + 1, k) && dentro(i, j - 1, k) && dentro(i, j, k + 1) && dentro(i, j, k - 1)) {
          celda[idx(i, j, k)] = -1;
          continue;
        }
        const p = [o[0] + i * v, o[1] + j * v, o[2] + k * v];
        const n = norm([dist[idx(i + 1, j, k)] - dist[idx(i - 1, j, k)], dist[idx(i, j + 1, k)] - dist[idx(i, j - 1, k)], dist[idx(i, j, k + 1)] - dist[idx(i, j, k - 1)]]);
        const base = prims[quien[idx(i, j, k)]].color(p).map((x) => Math.round(x / 12) * 12);
        // Todo por escalones (como un dibujo a mano, y así los vecinos comparten color y se juntan): la luz principal con su
        // sombra y el brillo donde se refleja hacia la vista, los contraluces y las luces cercanas
        const escalon = (x, n) => Math.round(x * n) / n;
        const dif = Math.max(0, dot(n, L));
        const brillo = Math.pow(Math.max(0, dot(n, norm([L[0] + VISTA[0], L[1] + VISTA[1], L[2] + VISTA[2]]))), 24) * 0.35;
        const pliegue = pliegues ? 1 - pliegues * Math.max(-0.12, Math.min(1, (lleno(i, j, k) - 0.52) * 2.6)) : 1;
        const luzP = escalon((ambiente + (1 - ambiente) * dif + brillo) * pliegue, pasos);
        let c = base.map((x) => x * luzP);
        for (const cl of contra) {
          const f = escalon(Math.pow(Math.max(0, dot(n, norm(cl.dir))), 2) * Math.pow(1 - Math.max(0, dot(n, VISTA)), 1.2), 3) * cl.fuerza;
          if (f) c = c.map((x, z) => x + cl.color[z] * f);
        }
        for (const pl of puntos) {
          const h = [pl.p[0] - aMundo(p[0], 0), pl.p[1] - aMundo(p[1], 1), pl.p[2] - aMundo(p[2], 2)];
          const l = Math.hypot(h[0], h[1], h[2]);
          if (l > pl.alcance) continue;
          const f = escalon(Math.max(0, dot(n, norm(h))) * (1 - l / pl.alcance) ** 2, 3) * pl.fuerza;
          if (f) c = c.map((x, z) => x + pl.color[z] * f);
        }
        c = c.map((x) => Math.max(0, Math.min(255, Math.round(x / q) * q)));
        const clave = c.join();
        if (!claveDe.has(clave)) {
          colores.push(c);
          claveDe.set(clave, colores.length);
        }
        celda[idx(i, j, k)] = claveDe.get(clave);
      }
    }
  }
  // 1.196 · Qué caras de un rectángulo se ven: las que dan a algún hueco (las que tocan otro cubito quedan tapadas). Un bit por
  // cara, en el orden de pushBox de interior3d.js: +y, -y, +x, -x, +z, -z. La figura es cerrada, así que no se pierde nada.
  const carasDe = (i, j, i1, j1, k) => {
    const algunHueco = (fn) => {
      for (let b = j; b <= j1; b += 1) for (let a = i; a <= i1; a += 1) if (fn(a, b)) return true;
      return false;
    };
    let m = 0;
    for (let a = i; a <= i1 && !(m & 1); a += 1) if (!dentro(a, j1 + 1, k)) m |= 1;
    for (let a = i; a <= i1 && !(m & 2); a += 1) if (!dentro(a, j - 1, k)) m |= 2;
    for (let b = j; b <= j1 && !(m & 4); b += 1) if (!dentro(i1 + 1, b, k)) m |= 4;
    for (let b = j; b <= j1 && !(m & 8); b += 1) if (!dentro(i - 1, b, k)) m |= 8;
    if (algunHueco((a, b) => !dentro(a, b, k + 1))) m |= 16;
    if (algunHueco((a, b) => !dentro(a, b, k - 1))) m |= 32;
    return m;
  };
  // Se juntan en rectángulos por capas: cada uno, de un color de superficie, crece en x y luego en y mientras encuentre su
  // color o relleno de dentro
  const out = [];
  const hecho = new Uint8Array(nx * ny * nz);
  for (let k = 1; k < nz - 1; k += 1) {
    for (let j = 1; j < ny - 1; j += 1) {
      for (let i = 1; i < nx - 1; i += 1) {
        const c = celda[idx(i, j, k)];
        if (c <= 0 || hecho[idx(i, j, k)]) continue;
        const vale = (a, b) => {
          const x = celda[idx(a, b, k)];
          return x === -1 || (x === c && !hecho[idx(a, b, k)]);
        };
        let i1 = i;
        while (i1 + 1 < nx - 1 && vale(i1 + 1, j)) i1 += 1;
        let j1 = j;
        for (;;) {
          if (j1 + 1 >= ny - 1) break;
          let fila = true;
          for (let a = i; a <= i1 && fila; a += 1) fila = vale(a, j1 + 1);
          if (!fila) break;
          j1 += 1;
        }
        // El rectángulo no termina en relleno por los lados (sin color propio no hace falta)
        while (i1 > i && celda[idx(i1, j, k)] === -1 && [...Array(j1 - j + 1).keys()].every((b) => celda[idx(i1, j + b, k)] === -1)) i1 -= 1;
        for (let b = j; b <= j1; b += 1) for (let a = i; a <= i1; a += 1) if (celda[idx(a, b, k)] === c) hecho[idx(a, b, k)] = 1;
        const b = [o[0] + i * v - v / 2, o[1] + j * v - v / 2, o[2] + k * v - v / 2, o[0] + i1 * v + v / 2, o[1] + j1 * v + v / 2, o[2] + k * v + v / 2];
        out.push({ b: b.map((x, z) => aMundo(x, z % 3)), c: colores[c - 1], grain: 0, plano: true, caras: carasDe(i, j, i1, j1, k) });
      }
    }
  }
  return out;
}
