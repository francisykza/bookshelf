// 1.209 · El calendario de visitas, colgado por dentro de la puerta de tu cuarto (CalendarioEscena.jsx; calendario.js). Francisco,
// 5-12-2026: un «login» con premio final; eligió «28 visitas, sin racha». Como la hucha (1.208: «en 3D en la habitación, con sus
// mecánicas integradas en 3D como la caja»), todo pasa en la escena: un calendario de papel colgado de un clavo, con sus 28
// casillas en cuatro semanas; las de cada siete, con su moneda, y la última, con el paraguas de la miniatura. Al marcar la de
// hoy, un sello de goma baja, estampa la huella de Libo y saltan las monedas, que caen rodando al suelo.
// El papel es un lienzo dibujado a mano (píxel), con la fuente de la app.
import { BoxGeometry, CanvasTexture, CylinderGeometry, Group, Mesh, MeshBasicMaterial, NearestFilter, PlaneGeometry, SRGBColorSpace, Vector2, Vector3 } from 'three';
import { CASILLAS, HITOS } from '../edificio/calendario';
import { sonarHucha } from './huchaSfx';

/** Lo que mide el papel (en metros del cuarto) y su lienzo. */
const W = 0.92;
const H = 1.06;
const TW = 368;
const TH = 424;
/** La rejilla: 7 columnas y 4 filas (una semana por fila). */
const COLS = 7;
const FILAS = 4;
const GX = 12;
const GY = 104;
const CW = (TW - GX * 2) / COLS;
const CH = 70;
/** Dónde va el centro del papel en la puerta: a lo ancho, en el centro de la hoja; de alto, a la altura de los ojos. */
const ALTO = 2.05;
const FUERA = 0.075;

const TINTA = '#3a2a22';
const PAPEL = '#f4ead6';
const PAPEL_OSC = '#e4d6bb';
const SELLO = '#b8453a';
const ORO = '#d9a441';
const ORO_OSC = '#9b6f22';
const VERDE = '#4f7a4a';
const AMBAR = '#e8b04a';

const FUENTE = 'PuertoPixel, Georgia, serif';

/** El centro de la casilla `n` (1 a 28) en px del lienzo. */
function celdaPx(n) {
  const i = n - 1;
  return { x: GX + (i % COLS) * CW + CW / 2, y: GY + Math.floor(i / COLS) * CH + CH / 2 };
}

/** La huella de Libo (cuatro deditos y la almohadilla), de tinta, en (x, y). */
function huella(g, x, y, r, color) {
  g.fillStyle = color;
  const p = (dx, dy, w, h) => g.fillRect(Math.round(x + dx * r), Math.round(y + dy * r), Math.max(2, Math.round(w * r)), Math.max(2, Math.round(h * r)));
  p(-0.42, -0.05, 0.84, 0.55);
  p(-0.3, 0.5, 0.6, 0.12);
  p(-0.62, -0.42, 0.26, 0.3);
  p(-0.25, -0.65, 0.24, 0.3);
  p(0.06, -0.65, 0.24, 0.3);
  p(0.38, -0.42, 0.26, 0.3);
}

/** Una moneda de píxel (para las casillas de cada siete). */
function moneda(g, x, y, r) {
  g.fillStyle = ORO_OSC;
  g.fillRect(Math.round(x - r), Math.round(y - r + 2), Math.round(r * 2), Math.round(r * 2 - 4));
  g.fillRect(Math.round(x - r + 2), Math.round(y - r), Math.round(r * 2 - 4), Math.round(r * 2));
  g.fillStyle = ORO;
  g.fillRect(Math.round(x - r + 2), Math.round(y - r + 2), Math.round(r * 2 - 4), Math.round(r * 2 - 4));
  g.fillStyle = '#f2d27a';
  g.fillRect(Math.round(x - r + 4), Math.round(y - r + 4), 3, Math.round(r - 2));
}

/** El paraguas de la miniatura (casilla 28 de la primera vuelta). */
function paraguas(g, x, y, r) {
  g.fillStyle = VERDE;
  for (let k = 0; k < 5; k += 1) g.fillRect(Math.round(x - r + k * 2), Math.round(y - k * 2 - 2), Math.round((r - k * 2) * 2), 2);
  g.fillStyle = '#35563a';
  g.fillRect(Math.round(x - r), Math.round(y), Math.round(r * 2), 2);
  g.fillStyle = TINTA;
  g.fillRect(Math.round(x - 1), Math.round(y), 2, Math.round(r * 1.1));
  g.fillRect(Math.round(x - 4), Math.round(y + r * 1.1 - 2), 4, 2);
  // Unas gotas
  g.fillStyle = '#7fa6c9';
  for (const [dx, dy] of [[-1.2, -1.2], [1.1, -1.5], [1.4, 0.4], [-1.5, 0.3]]) g.fillRect(Math.round(x + dx * r), Math.round(y + dy * r), 2, 4);
}

/** Dibuja el papel: `estado` = { marcadas, vuelta, hoy } (hoy: la casilla por marcar, o null). */
function pintar(g, { marcadas = 0, vuelta = 1, hoy = null } = {}) {
  g.imageSmoothingEnabled = false;
  g.fillStyle = PAPEL;
  g.fillRect(0, 0, TW, TH);
  // El lomo de arriba, con los agujeros de las anillas
  g.fillStyle = '#7a5235';
  g.fillRect(0, 0, TW, 30);
  g.fillStyle = '#5a3a24';
  g.fillRect(0, 26, TW, 4);
  g.fillStyle = '#2a1a12';
  for (const x of [TW * 0.3, TW * 0.7]) g.fillRect(Math.round(x - 5), 10, 10, 10);
  // La cabecera
  g.fillStyle = TINTA;
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  g.font = `26px ${FUENTE}`;
  g.fillText('Tus visitas', GX + 2, 68);
  g.font = `15px ${FUENTE}`;
  g.textAlign = 'right';
  g.fillText(`Vuelta ${vuelta}`, TW - GX - 2, 66);
  g.fillStyle = PAPEL_OSC;
  g.fillRect(GX, 84, TW - GX * 2, 3);
  g.textAlign = 'left';
  // Las casillas
  for (let n = 1; n <= CASILLAS; n += 1) {
    const { x, y } = celdaPx(n);
    const x0 = Math.round(x - CW / 2) + 2;
    const y0 = Math.round(y - CH / 2) + 2;
    const w = Math.round(CW) - 4;
    const h = CH - 4;
    const hecha = n <= marcadas;
    const esHoy = n === hoy;
    g.fillStyle = esHoy ? AMBAR : hecha ? '#efe2c8' : '#fbf5ea';
    g.fillRect(x0, y0, w, h);
    g.fillStyle = esHoy ? ORO_OSC : PAPEL_OSC;
    g.fillRect(x0, y0 + h - 3, w, 3);
    g.fillRect(x0 + w - 3, y0, 3, h);
    // Su número
    g.fillStyle = hecha ? '#8c7a66' : TINTA;
    g.font = `14px ${FUENTE}`;
    g.fillText(String(n), x0 + 4, y0 + 16);
    // Lo que trae (si no está marcada)
    if (!hecha) {
      if (n === CASILLAS && vuelta === 1) paraguas(g, x, y + 8, 12);
      else if (HITOS.includes(n)) moneda(g, x + 2, y + 10, 10);
    }
    // El sello de lo marcado: la huella de Libo de tinta, un poco torcida cada una
    if (hecha) {
      g.save();
      g.translate(x + 2, y + 6);
      g.rotate((((n * 37) % 11) - 5) * 0.04);
      g.strokeStyle = SELLO;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0, 0, 17, 0, Math.PI * 2);
      g.stroke();
      huella(g, 0, 2, 13, SELLO);
      g.restore();
    }
  }
  // El pie: cuántas llevas
  g.fillStyle = TINTA;
  g.font = `15px ${FUENTE}`;
  g.textAlign = 'center';
  g.fillText(`${marcadas} de ${CASILLAS}`, TW / 2, GY + FILAS * CH + 24);
  g.textAlign = 'left';
}

/**
 * Monta el calendario en la puerta. `puerta`: { pared: 'fondo' | 'izq', a } (la de room.items). `tinted`: la luz de la hora sobre
 * un material. Devuelve { mesh, grupo, pintar(estado), centro(), arriba(), vista(desde), tocar(ray), marcar(n, premio, estado),
 * activo(si), destroy() }.
 */
export function crearCalendario({ scene, puerta, tinted, invalidate, reduced = () => false, sonar = sonarHucha }) {
  const fondo = puerta.pared === 'fondo';
  const grupo = new Group();
  if (fondo) grupo.position.set(puerta.a + 1, ALTO, FUERA);
  else {
    grupo.position.set(FUERA, ALTO, puerta.a + 1);
    grupo.rotation.y = Math.PI / 2;
  }
  scene.add(grupo);
  const propios = { geos: [], mats: [] };
  const mat = (color) => {
    const m = tinted(new MeshBasicMaterial({ color }));
    propios.mats.push(m);
    return m;
  };
  const caja = (w, h, d, x, y, z, m) => {
    const g = new BoxGeometry(w, h, d);
    propios.geos.push(g);
    const mesh = new Mesh(g, m);
    mesh.position.set(x, y, z);
    grupo.add(mesh);
    return mesh;
  };

  // El cartón de detrás, el papel y el clavo con su cordel
  const carton = caja(W + 0.04, H + 0.05, 0.014, 0, -0.005, -0.004, mat('#6b4a32'));
  const lienzo = document.createElement('canvas');
  lienzo.width = TW;
  lienzo.height = TH;
  const g = lienzo.getContext('2d');
  let estado = { marcadas: 0, vuelta: 1, hoy: null };
  pintar(g, estado);
  const tex = new CanvasTexture(lienzo);
  tex.colorSpace = SRGBColorSpace;
  tex.magFilter = NearestFilter;
  tex.minFilter = NearestFilter;
  tex.generateMipmaps = false;
  const papelGeo = new PlaneGeometry(W, H);
  propios.geos.push(papelGeo);
  const papelMat = tinted(new MeshBasicMaterial({ map: tex }));
  propios.mats.push(papelMat);
  const papel = new Mesh(papelGeo, papelMat);
  papel.position.z = 0.0045;
  grupo.add(papel);
  const metal = mat('#3b3631');
  for (const x of [-W * 0.2, W * 0.2]) caja(0.035, 0.07, 0.03, x, H / 2 - 0.005, 0.012, metal);
  caja(0.03, 0.03, 0.05, 0, H / 2 + 0.17, 0.0, metal);
  const cordel = mat('#c9b48a');
  for (const s of [-1, 1]) {
    const c = caja(0.012, 0.34, 0.008, s * 0.12, H / 2 + 0.08, 0.002, cordel);
    c.rotation.z = s * 0.95;
  }
  const data = { id: 'calendario' };
  for (const m of [carton, papel]) m.userData = data;

  // Lo de marcar: el sello de goma (mango de madera y goma roja) y las monedas que saltan
  const sello = new Group();
  const mango = new CylinderGeometry(0.035, 0.045, 0.13, 10);
  const base = new BoxGeometry(0.12, 0.12, 0.04);
  propios.geos.push(mango, base);
  const madera = mat('#8a5a36');
  const goma = mat('#a33a30');
  const m1 = new Mesh(mango, madera);
  m1.rotation.x = Math.PI / 2;
  m1.position.z = 0.1;
  const m2 = new Mesh(base, [madera, madera, madera, madera, madera, goma]);
  m2.position.z = 0.02;
  sello.add(m1, m2);
  sello.visible = false;
  grupo.add(sello);
  const monedaGeo = new CylinderGeometry(0.05, 0.05, 0.012, 14);
  propios.geos.push(monedaGeo);
  const oro = mat('#e0aa3e');
  const oroCanto = mat('#a87a2a');
  const sueltas = [];

  const enMundo = (local) => grupo.localToWorld(local.clone());
  const celdaLocal = (n) => {
    const { x, y } = celdaPx(n);
    return new Vector3((x / TW - 0.5) * W, (0.5 - y / TH) * H, 0.006);
  };
  const normal = () => (fondo ? new Vector3(0, 0, 1) : new Vector3(1, 0, 0));

  // El latido de la casilla de hoy de cerca, las monedas y el sello: un bucle propio solo mientras hay algo que mover
  let anim = 0;
  let activo = false;
  const marco = new Mesh(new PlaneGeometry(CW / TW * W, (CH / TH) * H), new MeshBasicMaterial({ color: AMBAR, transparent: true, opacity: 0, depthWrite: false }));
  propios.geos.push(marco.geometry);
  propios.mats.push(marco.material);
  marco.position.z = 0.007;
  marco.visible = false;
  grupo.add(marco);
  let destruido = false;
  function paso(t) {
    anim = 0;
    if (destruido) return;
    let sigue = false;
    if (activo && estado.hoy && !reduced()) {
      marco.visible = true;
      marco.material.opacity = 0.18 + 0.18 * Math.sin(t / 260);
      sigue = true;
    } else marco.visible = false;
    for (let i = sueltas.length - 1; i >= 0; i -= 1) {
      const s = sueltas[i];
      s.v.y -= 0.0026;
      s.m.position.add(s.v);
      s.m.rotation.x += s.w[0];
      s.m.rotation.z += s.w[1];
      if (s.m.position.y < 0.012) {
        s.m.position.y = 0.012;
        s.v.y = Math.abs(s.v.y) * 0.38;
        s.v.x *= 0.7;
        s.v.z *= 0.7;
        s.w[0] *= 0.6;
        s.w[1] *= 0.6;
        if (Math.abs(s.v.y) < 0.004) {
          s.v.set(0, 0, 0);
          s.m.rotation.set(0, s.m.rotation.y, 0);
        }
      }
      s.vida -= 16;
      if (s.vida < 600) s.m.scale.setScalar(Math.max(0.01, s.vida / 600));
      if (s.vida <= 0) {
        scene.remove(s.m);
        sueltas.splice(i, 1);
      } else sigue = true;
    }
    invalidate();
    if (sigue) anim = requestAnimationFrame(paso);
  }
  const animar = () => {
    if (!anim && !destruido) anim = requestAnimationFrame(paso);
  };

  function ponerMarco() {
    if (!estado.hoy) return;
    const c = celdaLocal(estado.hoy);
    marco.position.x = c.x;
    marco.position.y = c.y;
  }

  /** Saltan `cuantas` monedas de la casilla `n` hacia el cuarto y caen al suelo. */
  function saltar(n, cuantas) {
    const c = enMundo(celdaLocal(n));
    const fuera = normal();
    for (let i = 0; i < cuantas; i += 1) {
      const m = new Mesh(monedaGeo, [oroCanto, oro, oro]);
      m.position.copy(c).addScaledVector(fuera, 0.05);
      m.rotation.set(Math.PI / 2, Math.random() * Math.PI, 0);
      scene.add(m);
      const lado = (Math.random() - 0.5) * 0.024;
      const v = fuera.clone().multiplyScalar(0.006 + Math.random() * 0.008);
      if (fondo) v.x += lado;
      else v.z += lado;
      v.y = 0.032 + Math.random() * 0.02;
      sueltas.push({ m, v, w: [(Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4], vida: 2600 + Math.random() * 600 });
    }
    animar();
  }

  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  /** Mueve el sello entre dos puntos locales en `ms`. */
  function llevar(de, a, ms) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      const mover = (t) => {
        const k = Math.min(1, (t - t0) / ms);
        const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
        sello.position.lerpVectors(de, a, e);
        invalidate();
        if (k < 1 && !destruido) requestAnimationFrame(mover);
        else resolve();
      };
      requestAnimationFrame(mover);
    });
  }

  return {
    mesh: papel,
    partes: [carton, papel],
    grupo,
    /** Pone al día lo dibujado: { marcadas, vuelta, hoy }. */
    pintar(nuevo) {
      estado = { ...estado, ...nuevo };
      pintar(g, estado);
      tex.needsUpdate = true;
      ponerMarco();
      invalidate();
      if (activo) animar();
    },
    /** El centro de la casilla `n`, en el mundo. */
    celda: (n) => enMundo(celdaLocal(n)),
    /** El centro del papel y el punto de encima del clavo, en el mundo. */
    centro: () => enMundo(new Vector3(0, 0, 0)),
    arriba: () => enMundo(new Vector3(0, H / 2 + 0.16, 0)),
    /** Desde dónde mirarlo de cerca: de frente, con el papel un poco por encima del centro de la pantalla. */
    vista() {
      const c = enMundo(new Vector3(0, 0, 0));
      const pos = c.clone().addScaledVector(normal(), 1.5);
      pos.y = c.y + 0.02;
      return { pos, target: c.clone().add(new Vector3(0, -0.3, 0)) };
    },
    /** Si el rayo da en el papel: { casilla } (1 a 28, o null fuera de la rejilla); null si no le da. */
    tocar(ray) {
      const hit = ray.intersectObjects([papel, carton], false)[0];
      if (!hit) return null;
      if (hit.object !== papel || !hit.uv) return { casilla: null };
      const px = hit.uv.x * TW;
      const py = (1 - hit.uv.y) * TH;
      const col = Math.floor((px - GX) / CW);
      const fila = Math.floor((py - GY) / CH);
      if (col < 0 || col >= COLS || fila < 0 || fila >= FILAS) return { casilla: null };
      return { casilla: fila * COLS + col + 1 };
    },
    /** De cerca, la casilla de hoy late. */
    activo(si) {
      activo = Boolean(si);
      ponerMarco();
      if (activo) animar();
      else {
        marco.visible = false;
        invalidate();
      }
    },
    /**
     * Marca la casilla `n`: el sello baja, estampa y sube; saltan las monedas de `premio.tickets` y queda `nuevo` dibujado.
     * Con movimiento reducido, de golpe.
     */
    async marcar(n, premio, nuevo) {
      const c = celdaLocal(n);
      const fin = () => {
        estado = { ...estado, ...nuevo };
        pintar(g, estado);
        tex.needsUpdate = true;
        ponerMarco();
        invalidate();
      };
      if (reduced()) {
        sonar('sello');
        fin();
        sonar('premio', premio?.mueble ? 2 : 1);
        return;
      }
      const arribaS = new Vector3(c.x + 0.05, c.y + 0.12, 0.42);
      const cerca = new Vector3(c.x, c.y, 0.07);
      const toca = new Vector3(c.x, c.y, 0.012);
      sello.position.copy(arribaS);
      sello.visible = true;
      sonar('coge');
      await llevar(arribaS, cerca, 380);
      await llevar(cerca, toca, 110);
      sonar('sello');
      fin();
      sello.scale.set(1.08, 1.08, 0.86);
      invalidate();
      await espera(140);
      sello.scale.set(1, 1, 1);
      await llevar(toca, arribaS, 320);
      sello.visible = false;
      invalidate();
      const cuantas = Math.max(3, Math.min(12, Math.round((premio?.tickets ?? 20) / 10)));
      saltar(n, cuantas);
      sonar('premio', premio?.mueble ? 2 : 1);
      await espera(650);
    },
    destroy() {
      destruido = true;
      cancelAnimationFrame(anim);
      for (const s of sueltas) scene.remove(s.m);
      scene.remove(grupo);
      tex.dispose();
      for (const geo of propios.geos) geo.dispose();
      for (const m of propios.mats) m.dispose();
    },
  };
}

/** Para las pruebas: la casilla de un punto (u, v) del papel. */
export const _casillaDeUv = (u, v) => {
  const col = Math.floor((u * TW - GX) / CW);
  const fila = Math.floor(((1 - v) * TH - GY) / CH);
  return col < 0 || col >= COLS || fila < 0 || fila >= FILAS ? null : fila * COLS + col + 1;
};
/** El centro (u, v) de una casilla, para las pruebas. */
export const _uvDeCasilla = (n) => {
  const { x, y } = celdaPx(n);
  return new Vector2(x / TW, 1 - y / TH);
};
