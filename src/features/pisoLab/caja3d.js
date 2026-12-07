// 1.172 · La caja de cartón de una pieza de miniatura, en 3D, en el suelo de tu piso junto a la puerta (Francisco, 29-11-2026: «la
// caja querría que se viese físicamente en 3D no como una imagen plana»). Solo la usa interior3d.js (que la carga con Three.js,
// bajo demanda): mismas cajas con piel de píxel que los muebles (`geometryOf`), y se abre ahí mismo. La cámara baja hasta ella y,
// con el dedo sobre la escena: el cúter corta la cinta de punta a punta, las dos solapas se abren sobre sus bisagras (y las de los
// lados detrás), la viruta sale volando y cae al suelo, el paquete de papel de seda se saca tirando hacia arriba, se abre, y la
// pieza (solo lo que esa pieza añade a la miniatura) sale flotando con su brillo. Al colocarla vuela de verdad hasta la miniatura
// o la vitrina, a su tamaño y en su sitio exacto, y encaja. Todo en coordenadas de Three (x, y arriba, z hacia el fondo); las
// cajas de `geometryOf` van en las de la app (x, y hacia el fondo, z arriba). Con movimiento reducido, cada paso es directo.
import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  Color,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NearestFilter,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { BULTOS_A_LA_VISTA, bultoDe, escalaDeCaja, huecosDeCaja } from './bultos';

/** Medidas de la caja, en celdas (una celda ≈ 65 cm): unos 40 × 30 × 22 cm. */
export const CAJA = Object.freeze({ W: 0.62, D: 0.46, H: 0.34, T: 0.016 });
const { W, D, H, T } = CAJA;
const L = D / 2;
const CINTA = 0.048;
const PAQ = { w: 0.34, d: 0.24, h: 0.085 };
const HEBRAS = 150;

const KRAFT = [204, 156, 100];
const KRAFT_OSC = [172, 124, 74];
const DENTRO = [112, 76, 44];
const DENTRO_LUZ = [138, 98, 60];
const CINTA_C = [150, 98, 46];
const CINTA_LUZ = [222, 182, 120];
const RAJA = [58, 38, 20];
const SEDA = [244, 238, 226];
const SEDA_OSC = [218, 208, 190];
const CORDEL = [150, 108, 62];
const LACRE = [170, 50, 42];
const LACRE_LUZ = [214, 96, 80];
const MANGO = [232, 182, 54];
const MANGO_OSC = [170, 126, 30];
const HOJA = [206, 212, 220];
const VIRUTA = [
  [232, 200, 128],
  [216, 176, 98],
  [200, 156, 78],
  [242, 218, 154],
  [186, 140, 66],
];

/**
 * 1.193 · Los dos aspectos de la caja. `carton`: la de siempre (miniaturas y pedidos del almacén), kraft con cinta de embalar y
 * el cúter. `regalo`: la de un vecino, envuelta en papel verde de lunares con cinta dorada y su lazo; no hay cúter, se tira de
 * la cinta, y dentro, en vez de viruta, tiras de papel de seda.
 */
const TEMAS = {
  carton: { kraft: KRAFT, kraftOsc: KRAFT_OSC, cinta: CINTA_C, cintaLuz: CINTA_LUZ, raja: RAJA, viruta: VIRUTA, cordel: CORDEL, lacre: LACRE, lacreLuz: LACRE_LUZ },
  regalo: {
    kraft: [79, 122, 74],
    kraftOsc: [53, 86, 58],
    cinta: [214, 170, 60],
    cintaLuz: [245, 220, 140],
    cintaOsc: [170, 126, 36],
    raja: [204, 156, 100],
    viruta: [
      [246, 236, 214],
      [236, 204, 198],
      [214, 230, 200],
      [250, 246, 236],
      [232, 218, 168],
    ],
    cordel: [214, 170, 60],
    lacre: [214, 170, 60],
    lacreLuz: [245, 220, 140],
  },
};

const B = (x0, y0, z0, x1, y1, z1, c, glow = false) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...(glow ? { glow: true } : {}) });
const suave = (t) => t * t * (3 - 2 * t);
const azarDe = (semilla) => {
  let s = semilla;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};

/** El frente de la caja: kraft con su tramado, la etiqueta del taller con una pluma, la marca de «frágil» y las flechas. */
function frenteTextura(tema = 'carton', cuantos = 0) {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 52;
  const g = c.getContext('2d');
  const px = (x, y, color, w = 1, h = 1) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  const textura = () => {
    const tex = new CanvasTexture(c);
    tex.magFilter = NearestFilter;
    tex.minFilter = NearestFilter;
    tex.colorSpace = SRGBColorSpace;
    return tex;
  };
  // 1.193 · El papel de regalo: verde con lunares claros en tresbolillo, sin etiqueta ni «frágil»
  if (tema === 'regalo') {
    px(0, 0, '#4f7a4a', 96, 52);
    for (let y = 0; y < 52; y += 1) for (let x = (y * 5) % 9; x < 96; x += 9) px(x, y, '#4a7346');
    for (let fila = 0; fila < 6; fila += 1) {
      for (let x = (fila % 2) * 6 + 3; x < 96; x += 12) {
        const y = fila * 9 + 3;
        px(x, y, '#a9c79a', 2, 2);
        px(x + 2, y + 1, '#3c613a');
      }
    }
    px(0, 0, '#436a40', 96, 1);
    px(0, 51, '#3c613a', 96, 1);
    return textura();
  }
  px(0, 0, '#cc9c64', 96, 52);
  // El ondulado del cartón, apenas
  for (let y = 0; y < 52; y += 1) for (let x = (y * 3) % 7; x < 96; x += 7) px(x, y, '#c49460');
  px(0, 0, '#b8884f', 96, 1);
  px(0, 51, '#a97a44', 96, 1);
  // La etiqueta: papel crema, la pluma de Olmo en tinta y tres renglones
  px(9, 22, '#7a5a34', 34, 20);
  px(8, 21, '#efe6d2', 34, 20);
  px(8, 40, '#cfc4ad', 34, 1);
  // 1.220 · En la caja grande, un paquetito dibujado por cada uno que lleva dentro
  if (cuantos) {
    for (let i = 0; i < cuantos; i += 1) {
      const x = 11 + (i % 3) * 10;
      const y = 23 + Math.floor(i / 3) * 9;
      px(x, y, ['#4f7a4a', '#aa322a', '#be8c56', '#3e4a70', '#4f7a4a', '#b5473a'][i], 8, 7);
      px(x + 3, y, '#f5dc8c', 2, 7);
    }
  } else {
  for (let k = 0; k < 11; k += 1) px(11 + k, 37 - k, '#3b3a5a');
  for (let k = 0; k < 7; k += 1) px(14 + k, 33 - k, '#7c7aa3', 2, 1);
  px(25, 26, '#3b3a5a', 14, 1);
  px(25, 30, '#3b3a5a', 11, 1);
  px(25, 34, '#3b3a5a', 13, 1);
  }
  // «Frágil»: el marco rojo, la copa y dos renglones
  const r = '#b5473a';
  px(52, 22, r, 30, 1);
  px(52, 39, r, 30, 1);
  px(52, 22, r, 1, 18);
  px(81, 22, r, 1, 18);
  px(56, 26, r, 9, 4);
  px(57, 30, r, 7, 1);
  px(59, 31, r, 3, 1);
  px(60, 32, r, 1, 4);
  px(57, 36, r, 7, 1);
  px(57, 26, '#e7a79c', 2, 1);
  px(68, 28, r, 10, 1);
  px(68, 33, r, 8, 1);
  // Las dos flechas de «este lado arriba»
  for (const x of [84, 89]) {
    px(x + 1, 5, '#6e4b25', 1, 9);
    px(x, 6, '#6e4b25', 3, 1);
    px(x - 1, 7, '#6e4b25', 5, 1);
  }
  px(5, 6, '#6e4b25', 22, 1);
  return textura();
}

/** El brillo cálido de la pieza recién sacada: un círculo difuso. */
function brilloTextura() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  grad.addColorStop(0, 'rgba(255, 228, 160, 0.95)');
  grad.addColorStop(0.45, 'rgba(255, 200, 110, 0.4)');
  grad.addColorStop(1, 'rgba(255, 190, 90, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/**
 * Monta la caja (oculta) en la escena. `sitio`: { x, z, ang } en el suelo; `geometryOf`, `mats` ([piel, brillo]), `tinted` y
 * `own`: los de interior3d, para que tenga la misma piel, el mismo tinte de la hora y se libere al salir. `vista()`: { pos, target }
 * del sillón; `fly`, `aim`, `invalidate`, `reduced`: los de la escena.
 */
export function crearCaja({ scene, camera, container, sitio, geometryOf, mats, tinted, own, fly, aim, invalidate, reduced, home, despejar = () => {}, aclarar = () => {}, tema = 'carton' }) {
  const P = TEMAS[tema] ?? TEMAS.carton;
  const esRegalo = tema === 'regalo';
  // 1.220 · La caja grande de varios paquetes (`varios:4`): la misma, a más escala, sin viruta y con los paquetes dentro
  const cuantos = String(tema).startsWith('varios:') ? Math.max(1, Number(String(tema).slice(7)) || 2) : 0;
  const E = cuantos ? (sitio.escala ?? escalaDeCaja(cuantos)) : 1;
  const raiz = new Group();
  raiz.position.set(sitio.x, 0, sitio.z);
  raiz.rotation.y = sitio.ang;
  raiz.scale.setScalar(E);
  raiz.visible = false;
  scene.add(raiz);
  const malla = (boxes) => new Mesh(own('geometries', geometryOf(boxes)), mats);

  // La sombra en el suelo
  const sombra = new Mesh(own('geometries', new PlaneGeometry(W + 0.12, D + 0.12)), own('materials', new MeshBasicMaterial({ color: 0x1e120a, transparent: true, opacity: 0.32, depthWrite: false })));
  sombra.rotation.x = -Math.PI / 2;
  sombra.position.y = 0.004;
  raiz.add(sombra);

  // El cuerpo: fondo, cuatro paredes y, dentro, la sombra; la cinta que baja por los costados y la pestaña pegada de una esquina
  const cuerpo = new Group();
  raiz.add(cuerpo);
  cuerpo.add(
    malla([
      B(-W / 2, -D / 2, 0, W / 2, D / 2, T, P.kraftOsc),
      B(-W / 2, -D / 2, 0, W / 2, -D / 2 + T, H, P.kraft),
      B(-W / 2, D / 2 - T, 0, W / 2, D / 2, H, P.kraft),
      B(-W / 2, -D / 2 + T, 0, -W / 2 + T, D / 2 - T, H, P.kraft),
      B(W / 2 - T, -D / 2 + T, 0, W / 2, D / 2 - T, H, P.kraft),
      B(-W / 2 + T, -D / 2 + T, T, W / 2 - T, -D / 2 + T + 0.003, H - 0.004, DENTRO_LUZ),
      B(-W / 2 + T, D / 2 - T - 0.003, T, W / 2 - T, D / 2 - T, H - 0.004, DENTRO),
      B(-W / 2 + T, -D / 2 + T, T, -W / 2 + T + 0.003, D / 2 - T, H - 0.004, DENTRO),
      B(W / 2 - T - 0.003, -D / 2 + T, T, W / 2 - T, D / 2 - T, H - 0.004, DENTRO),
      B(-W / 2 + T, -D / 2 + T, T, W / 2 - T, D / 2 - T, T + 0.003, DENTRO),
      ...(esRegalo
        ? []
        : [
            B(-W / 2 - 0.004, -CINTA, H - 0.12, -W / 2, CINTA, H, P.cinta),
            B(-W / 2 - 0.005, -CINTA * 0.5, H - 0.12, -W / 2 - 0.004, -CINTA * 0.2, H, P.cintaLuz),
            B(W / 2, -CINTA, H - 0.12, W / 2 + 0.004, CINTA, H, P.cinta),
            B(W / 2 + 0.004, -CINTA * 0.5, H - 0.12, W / 2 + 0.005, -CINTA * 0.2, H, P.cintaLuz),
            B(W / 2 - 0.002, -D / 2 - 0.003, 0.012, W / 2 + 0.003, -D / 2 + 0.05, H - 0.012, P.kraftOsc),
          ]),
    ]),
  );
  const frenteMat = tinted(new MeshBasicMaterial({ map: own('textures', frenteTextura(tema, cuantos)) }));
  const frente = new Mesh(own('geometries', new PlaneGeometry(W - 0.01, H - 0.01)), frenteMat);
  frente.position.set(0, H / 2, D / 2 + 0.0015);
  cuerpo.add(frente);

  // Las solapas grandes, cada una con su mitad de cinta y su brillo; las pequeñas de los lados, debajo
  const solapa = (z, boxes) => {
    const g = new Group();
    g.position.set(0, H, z);
    g.add(malla(boxes));
    raiz.add(g);
    return g;
  };
  const atras = solapa(-D / 2, [
    B(-W / 2, 0, 0, W / 2, L, T, P.kraft),
    ...(esRegalo ? [] : [B(-W / 2 - 0.003, L - CINTA, T, W / 2 + 0.003, L, T + 0.004, P.cinta),
    B(-W / 2 - 0.003, L - CINTA * 0.62, T + 0.004, W / 2 + 0.003, L - CINTA * 0.42, T + 0.0046, P.cintaLuz)]),
  ]);
  const delante = solapa(D / 2, [
    B(-W / 2, -L, 0, W / 2, 0, T, P.kraft),
    ...(esRegalo ? [] : [B(-W / 2 - 0.003, -L, T, W / 2 + 0.003, -L + CINTA, T + 0.004, P.cinta),
    B(-W / 2 - 0.003, -L + CINTA * 0.58, T + 0.004, W / 2 + 0.003, -L + CINTA * 0.78, T + 0.0046, P.cintaLuz)]),
  ]);
  const lado = (x, boxes) => {
    const g = new Group();
    g.position.set(x, H, 0);
    g.add(malla(boxes));
    raiz.add(g);
    return g;
  };
  const izq = lado(-W / 2 + T, [B(0, -L + T + 0.01, -T, W * 0.3, L - T - 0.01, 0, P.kraftOsc)]);
  const der = lado(W / 2 - T, [B(-W * 0.3, -L + T + 0.01, -T, 0, L - T - 0.01, 0, P.kraftOsc)]);

  // La raja que va dejando el cúter, de izquierda a derecha
  const raja = malla([B(0, -0.004, H + T + 0.0042, W, 0.004, H + T + 0.0056, P.raja)]);
  raja.position.x = -W / 2;
  raiz.add(raja);

  // El cúter: mango amarillo con su estría y la hoja; la punta en el origen
  const cuter = new Group();
  cuter.add(
    malla(
      esRegalo
        ? // 1.193 · El lazo: el nudo, dos lazadas (por dentro, más oscuras) y dos colas
          [
            B(-0.024, -0.022, 0, 0.024, 0.022, 0.026, P.cinta),
            B(-0.01, -0.023, 0.016, 0.01, 0.023, 0.026, P.cintaLuz),
            B(-0.1, -0.03, 0.006, -0.024, 0.03, 0.05, P.cinta),
            B(-0.085, -0.031, 0.016, -0.04, 0.031, 0.038, P.cintaOsc),
            B(-0.1, -0.03, 0.046, -0.06, 0.03, 0.05, P.cintaLuz),
            B(0.024, -0.03, 0.006, 0.1, 0.03, 0.05, P.cinta),
            B(0.04, -0.031, 0.016, 0.085, 0.031, 0.038, P.cintaOsc),
            B(0.06, -0.03, 0.046, 0.1, 0.03, 0.05, P.cintaLuz),
            B(-0.05, 0.02, 0, -0.016, 0.1, 0.006, P.cinta),
            B(0.016, 0.02, 0, 0.05, 0.11, 0.006, P.cinta),
          ]
        : [
            B(-0.17, -0.018, 0.012, -0.03, 0.018, 0.042, MANGO),
            B(-0.15, -0.0185, 0.022, -0.05, 0.0185, 0.03, MANGO_OSC),
            B(-0.04, -0.016, 0.014, -0.02, 0.016, 0.04, [120, 124, 132]),
            B(-0.022, -0.004, 0.0, 0.012, 0.004, 0.026, HOJA),
          ],
    ),
  );
  raiz.add(cuter);
  // 1.193 · La cinta del regalo, que da la vuelta a la caja en cruz: la de lado a lado se va soltando por donde pasa el dedo
  // (`cintaX`, que se encoge desde su punta derecha) y la otra, con los costados, cae al pasar el lazo
  const cintaX = new Group();
  const cruz = new Group();
  const costadoI = new Group();
  const costadoD = new Group();
  if (esRegalo) {
    cintaX.position.x = W / 2;
    cintaX.add(
      malla([
        B(-W - 0.003, -CINTA * 0.6, H + T, 0.003, CINTA * 0.6, H + T + 0.005, P.cinta),
        B(-W - 0.003, -CINTA * 0.2, H + T + 0.005, 0.003, CINTA * 0.05, H + T + 0.0058, P.cintaLuz),
      ]),
    );
    cruz.add(
      malla([
        B(-CINTA * 0.6, -D / 2 - 0.003, H + T + 0.0005, CINTA * 0.6, D / 2 + 0.003, H + T + 0.0052, P.cinta),
        B(-CINTA * 0.6, -D / 2 - 0.004, 0, CINTA * 0.6, -D / 2, H + T, P.cinta),
        B(-CINTA * 0.6, D / 2 + 0.002, 0, CINTA * 0.6, D / 2 + 0.006, H + T, P.cinta),
        B(-CINTA * 0.15, D / 2 + 0.006, 0, CINTA * 0.1, D / 2 + 0.007, H + T, P.cintaLuz),
      ]),
    );
    costadoI.add(malla([B(-W / 2 - 0.004, -CINTA * 0.6, 0, -W / 2, CINTA * 0.6, H + T, P.cinta)]));
    costadoD.add(malla([B(W / 2, -CINTA * 0.6, 0, W / 2 + 0.004, CINTA * 0.6, H + T, P.cinta)]));
    raiz.add(cintaX, cruz, costadoI, costadoD);
  }

  // El paquete de papel de seda: la base, dos hojas que se abren y el cordel con su lacre
  const paquete = new Group();
  paquete.position.set(0, T, 0);
  raiz.add(paquete);
  paquete.add(
    malla([
      B(-PAQ.w / 2, -PAQ.d / 2, 0, PAQ.w / 2, PAQ.d / 2, PAQ.h, SEDA),
      B(-PAQ.w / 2 + 0.03, -PAQ.d / 2 - 0.001, 0.02, -PAQ.w / 2 + 0.06, PAQ.d / 2 + 0.001, PAQ.h - 0.01, SEDA_OSC),
      B(PAQ.w / 2 - 0.07, -PAQ.d / 2 - 0.001, 0.03, PAQ.w / 2 - 0.05, PAQ.d / 2 + 0.001, PAQ.h - 0.02, SEDA_OSC),
    ]),
  );
  const hoja = (x, boxes) => {
    const g = new Group();
    g.position.set(x, PAQ.h, 0);
    g.add(malla(boxes));
    paquete.add(g);
    return g;
  };
  const hojaI = hoja(-PAQ.w / 2, [B(0, -PAQ.d / 2 - 0.006, 0, PAQ.w / 2 + 0.014, PAQ.d / 2 + 0.006, 0.012, SEDA), B(0.05, -PAQ.d / 2 - 0.007, 0.004, 0.08, PAQ.d / 2 + 0.007, 0.012, SEDA_OSC)]);
  const hojaD = hoja(PAQ.w / 2, [B(-PAQ.w / 2 - 0.014, -PAQ.d / 2 - 0.006, 0.002, 0, PAQ.d / 2 + 0.006, 0.015, SEDA), B(-0.1, -PAQ.d / 2 - 0.007, 0.006, -0.07, PAQ.d / 2 + 0.007, 0.015, SEDA_OSC)]);
  const nudo = new Group();
  nudo.position.set(0, PAQ.h + 0.016, 0);
  nudo.add(
    malla([
      B(-PAQ.w / 2 - 0.004, -0.006, 0, PAQ.w / 2 + 0.004, 0.006, 0.005, P.cordel),
      B(-0.006, -PAQ.d / 2 - 0.004, 0, 0.006, PAQ.d / 2 + 0.004, 0.005, P.cordel),
      B(-0.024, -0.024, 0.005, 0.024, 0.024, 0.018, P.lacre),
      B(-0.01, -0.016, 0.018, 0.006, -0.004, 0.02, P.lacreLuz),
    ]),
  );
  paquete.add(nudo);

  // 1.220 · Los paquetes de la caja grande: cada uno en su hueco, con su envoltorio (bultos.js)
  const BULTO_H = 0.19;
  const BULTO_Y = H - BULTO_H - 0.045;
  const huecos = huecosDeCaja(cuantos, W - 2 * T - 0.02, D - 2 * T - 0.02);
  const bultos = []; // { id, clase, g, hueco, sube }
  if (cuantos) paquete.visible = false;
  /** Los que hay ahora dentro ([{ id, clase }]): los que ya estaban no se mueven; los nuevos ocupan los huecos libres. */
  function ponerBultos(lista) {
    for (let i = bultos.length - 1; i >= 0; i -= 1) {
      if (lista.some((l) => l.id === bultos[i].id)) continue;
      raiz.remove(bultos[i].g);
      bultos.splice(i, 1);
    }
    for (const { id, clase } of lista.slice(0, BULTOS_A_LA_VISTA)) {
      const hueco = huecos.findIndex((_, i) => !bultos.some((b) => b.hueco === i));
      if (hueco < 0 || bultos.some((b) => b.id === id)) continue;
      const c = huecos[hueco];
      const g = new Group();
      g.add(malla(bultoDe(clase, c.w, c.d, BULTO_H)));
      g.position.set(c.x, BULTO_Y, c.y);
      raiz.add(g);
      bultos.push({ id, clase, g, hueco });
    }
  }

  // La viruta: hebras cortas, una sola malla con una instancia por hebra
  const virutaMat = tinted(new MeshBasicMaterial({ color: 0xffffff }));
  const viruta = new InstancedMesh(own('geometries', new BoxGeometry(0.06, 0.012, 0.018)), virutaMat, HEBRAS);
  raiz.add(viruta);
  if (cuantos) viruta.visible = false;
  const hebras = [];
  {
    const azar = azarDe(11);
    const color = new Color();
    for (let i = 0; i < HEBRAS; i += 1) {
      const x = (azar() - 0.5) * (W - 2 * T - 0.06);
      const z = (azar() - 0.5) * (D - 2 * T - 0.06);
      const encima = Math.abs(x) < PAQ.w / 2 + 0.02 && Math.abs(z) < PAQ.d / 2 + 0.02;
      const base = encima ? T + PAQ.h + 0.03 : T + 0.012;
      const y = base + Math.sqrt(azar()) * (H - 0.012 - base);
      hebras.push({ casa: new Vector3(x, y, z), p: new Vector3(x, y, z), v: new Vector3(), r: new Euler(azar() * 3, azar() * 6.3, azar() * 3), giro: (azar() - 0.5) * 18, estado: 'caja', encima });
      const [r, g, b] = P.viruta[Math.floor(azar() * P.viruta.length)];
      viruta.setColorAt(i, color.setRGB(r / 255, g / 255, b / 255, SRGBColorSpace));
    }
  }
  const m4 = new Matrix4();
  const q = new Quaternion();
  const uno = new Vector3(1, 1, 1);
  const ponerHebras = () => {
    hebras.forEach((h, i) => viruta.setMatrixAt(i, m4.compose(h.p, q.setFromEuler(h.r), uno)));
    viruta.instanceMatrix.needsUpdate = true;
  };

  // La pieza, su brillo y unas chispas; se rehacen con cada caja
  const brilloMat = own('materials', new SpriteMaterial({ map: own('textures', brilloTextura()), transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0 }));
  const brillo = new Sprite(brilloMat);
  brillo.visible = false;
  scene.add(brillo);
  const chispaGeo = own('geometries', new BoxGeometry(0.016, 0.016, 0.016));
  const chispaMat = own('materials', new MeshBasicMaterial({ color: 0xffe6a0 }));
  const chispas = Array.from({ length: 7 }, (_, i) => {
    const m = new Mesh(chispaGeo, chispaMat);
    m.visible = false;
    m.userData.fase = (i / 7) * Math.PI * 2;
    scene.add(m);
    return m;
  });
  const eje = new Group(); // gira la pieza sobre su centro
  scene.add(eje);
  let pieza = null; // { mesh, centro (local, celdas), lado, final: { pos, escala } | null }

  // ── Estado ──
  let st = null;
  let rafId = 0;
  let saltoTimer = 0;
  let mostrada = false;
  let tocada = null;

  function reiniciar() {
    st = {
      etapa: 'cerrada',
      corte: 0,
      auto: false,
      atras: 0,
      delante: 0,
      lados: 0,
      objAtras: 0,
      objDelante: 0,
      objLados: 0,
      tiro: 0,
      objTiro: 0,
      fuera: 0,
      abierto: 0,
      flota: 0,
      toque: null,
      ultimoSonido: 0,
      t: 0,
    };
    for (const h of hebras) {
      h.p.copy(h.casa);
      h.v.set(0, 0, 0);
      h.estado = 'caja';
    }
    ponerHebras();
    quitarPieza();
    ponerTodo();
  }

  function quitarPieza() {
    if (pieza) {
      eje.remove(pieza.mesh);
      pieza.mesh.geometry.dispose();
      pieza = null;
    }
    brillo.visible = false;
    for (const c of chispas) c.visible = false;
  }

  /** Pone cada parte donde dice el estado. */
  function ponerTodo() {
    const s = st;
    atras.rotation.x = -s.atras * Math.PI;
    delante.rotation.x = s.delante * Math.PI;
    izq.rotation.z = s.lados * Math.PI * 0.62;
    der.rotation.z = -s.lados * Math.PI * 0.62;
    const cerrada = s.atras < 0.01 && s.delante < 0.01;
    raja.visible = cerrada && s.corte > 0.005;
    raja.scale.x = Math.max(0.001, s.corte);
    const atada = s.etapa === 'cerrada' || s.etapa === 'cinta';
    // 1.193 · En el regalo: la cinta se suelta por donde pasa el dedo y el lazo se afloja, sube y, suelto, cae junto a la caja
    if (esRegalo) {
      cintaX.visible = atada && s.corte < 0.995;
      cintaX.scale.x = Math.max(0.001, 1 - s.corte);
      costadoI.visible = atada && s.corte < 0.03;
      costadoD.visible = atada && s.corte < 0.99;
      cruz.visible = atada && s.corte < 0.5;
      if (atada) {
        const afloja = Math.max(0, (s.corte - 0.35) / 0.65);
        cuter.position.set(0, H + T + 0.004 + afloja * 0.05, 0);
        cuter.rotation.set(0, afloja * 0.9, 0);
        cuter.scale.setScalar(1 - afloja * 0.3);
      } else {
        cuter.position.set(W / 2 + 0.17, 0.002, D / 2 - 0.04);
        cuter.rotation.set(0, 0.7, 0);
        cuter.scale.setScalar(0.8);
      }
      cuter.visible = true;
    } else if (s.etapa === 'cerrada' || s.etapa === 'cinta') {
      cuter.visible = s.etapa === 'cinta';
      cuter.position.set(-W / 2 + s.corte * W, H + T + 0.005, 0);
      cuter.rotation.set(0, 0, -0.42);
    } else {
      cuter.visible = true;
      cuter.position.set(W / 2 + 0.16, 0.002, D / 2 - 0.02);
      cuter.rotation.set(0, 0.5, 0);
    }
    // El paquete sube con el dedo y, sacado, se queda encima de la caja
    const sube = s.fuera > 0 ? 0.14 + suave(s.fuera) * 0.16 : s.tiro * 0.12;
    paquete.position.y = T + sube;
    hojaI.rotation.z = s.abierto * Math.PI * 0.78;
    hojaD.rotation.z = -s.abierto * Math.PI * 0.78;
    nudo.visible = s.abierto < 0.35;
    nudo.position.y = PAQ.h + 0.016 + s.abierto * 0.12;
    nudo.scale.setScalar(Math.max(0.001, 1 - s.abierto * 2.4));
    // 1.220 · Los de la caja grande asoman al abrirla; el elegido sube al centro y se deshace al abrirse
    for (const b of bultos) {
      const c = huecos[b.hueco];
      const suyo = s.bulto === b.id;
      const f = suyo ? suave(s.fuera) : 0;
      const fin = Math.max(suyo ? s.abierto : 0, s.todo ? Math.min(1, Math.max(0, s.todo * 1.6 - b.hueco * 0.1)) : 0);
      b.g.visible = !atada && fin < 0.99;
      b.g.position.set(c.x * (1 - f), BULTO_Y + (s.asoma ?? 0) * 0.1 + f * 0.24 + (s.todo ? fin * 0.35 : 0), c.y * (1 - f));
      b.g.rotation.y = fin * 1.2;
      b.g.scale.setScalar(Math.max(0.001, 1 - fin));
    }
  }

  // ── Dónde cae cada cosa en la pantalla ──
  const enMundo = (local) => raiz.localToWorld(local.clone());
  function pantalla(world) {
    aim();
    camera.updateMatrixWorld();
    const p = world.clone().project(camera);
    const r = container.getBoundingClientRect();
    return { x: ((p.x + 1) / 2) * r.width, y: ((1 - p.y) / 2) * r.height, delante: p.z < 1 };
  }
  const local = (x, y, z) => pantalla(enMundo(new Vector3(x, y, z)));
  const centroSolapa = (g, signo) => enMundo(new Vector3(0, 0.004, signo * L * 0.5).applyEuler(g.rotation).add(g.position));
  const puntos = () => ({
    cinta: [local(-W / 2, H + T, 0), local(W / 2, H + T, 0)],
    cuter: local(-W / 2 + st.corte * W, H + T, 0),
    atras: pantalla(centroSolapa(atras, 1)),
    delante: pantalla(centroSolapa(delante, -1)),
    viruta: local(0, H * 0.8, 0),
    paquete: local(0, paquete.position.y + PAQ.h, 0),
  });

  /**
   * El cuadro de la cámara para abrirla: desde dentro de la habitación (la caja tiene la pared detrás y la etiqueta de FRÁGIL
   * hacia ti), de arriba y un poco de tres cuartos hacia el lado del sillón, con la caja por encima del centro (abajo van el
   * paso y la hoja). Nunca desde el lado de la puerta, que tiene su marco.
   */
  function vistaDeApertura() {
    raiz.updateMatrixWorld(true);
    const casa = raiz.worldToLocal(home.pos.clone());
    const lado = Math.sign(casa.x || 1) * 0.2;
    return { pos: enMundo(new Vector3(lado * 1.2, H * 0.5 + 1.16, 0.98)), target: enMundo(new Vector3(0, H * 0.5 - 0.22, 0.05)) };
  }

  // ── El bucle: solo corre mientras hay algo que se mueve ──
  let ultimo = 0;
  function bucle(now) {
    rafId = 0;
    const dt = Math.min(0.05, ultimo ? (now - ultimo) / 1000 : 0.016);
    ultimo = now;
    const seguir = paso(dt);
    ponerTodo();
    invalidate();
    if (seguir) rafId = requestAnimationFrame(bucle);
    else ultimo = 0;
  }
  const animar = () => {
    if (!rafId) rafId = requestAnimationFrame(bucle);
  };
  // 1.193.1 · Lo que responde a tu dedo (el cúter, las solapas, la viruta, el paquete que sube y se abre) se mueve siempre,
  // también con «Reducir movimiento» en el teléfono: es la respuesta a lo que haces, breve y sin que se mueva la cámara (los
  // viajes de la cámara siguen siendo cortes). Lo que se mueve solo (los golpecitos de la caja cerrada, la pieza girando y
  // sus chispas) sí se queda quieto.
  const acercar = (actual, objetivo, dt, vel = 5) => {
    const d = objetivo - actual;
    if (Math.abs(d) < 0.004) return objetivo;
    return actual + d * Math.min(1, dt * vel) + Math.sign(d) * Math.min(Math.abs(d), dt * 0.4);
  };

  function paso(dt) {
    const s = st;
    if (!s) return false;
    s.t += dt;
    let mueve = false;
    // El cúter que corre solo
    if (s.auto && s.etapa === 'cinta') {
      s.corte = Math.min(1, s.corte + dt * 1.5);
      sonar('rasga', s.corte, 70);
      if (s.corte >= 1) cortada();
      mueve = true;
    }
    for (const [k, obj] of [
      ['atras', 'objAtras'],
      ['delante', 'objDelante'],
      ['lados', 'objLados'],
      ['tiro', 'objTiro'],
    ]) {
      if (s[k] !== s[obj]) {
        s[k] = acercar(s[k], s[obj], dt, k === 'lados' ? 7 : 5);
        mueve = true;
      }
    }
    // Abiertas las dos grandes, las pequeñas de los lados saltan detrás
    if (s.etapa === 'solapas' && s.atras > 0.9 && s.delante > 0.9 && s.objLados === 0) {
      s.objLados = 1;
      sonar('solapa', 0.6);
    }
    if (s.etapa === 'solapas' && s.lados > 0.95) pasar(cuantos ? 'dentro' : 'viruta');
    if (cuantos && s.etapa !== 'solapas' && s.etapa !== 'cinta' && s.etapa !== 'cerrada' && s.asoma !== 1) {
      s.asoma = acercar(s.asoma ?? 0, 1, dt, 6);
      mueve = true;
    }
    // La viruta que vuela cae al suelo, fuera de la caja
    for (const h of hebras) {
      if (h.estado !== 'vuela') continue;
      mueve = true;
      h.v.y -= 5.2 * dt;
      h.p.addScaledVector(h.v, dt);
      h.r.x += h.giro * dt;
      h.r.z += h.giro * 0.6 * dt;
      const fuera = Math.abs(h.p.x) > W / 2 + 0.01 || Math.abs(h.p.z) > D / 2 + 0.01;
      if (h.v.y < 0 && fuera && h.p.y <= 0.008) {
        h.p.y = 0.006 + Math.random() * 0.006;
        h.r.set(Math.PI / 2 + (Math.random() - 0.5) * 0.4, Math.random() * 6.3, 0);
        h.estado = 'suelo';
      } else if (h.v.y < 0 && !fuera && h.p.y <= T + 0.01) {
        // La que se ha quedado dentro vuelve a salir
        h.v.set(Math.sign(h.p.x || 1) * 1.1, 1.6, Math.sign(h.p.z || 1) * 0.5);
      }
    }
    if (mueve || s.etapa === 'viruta') ponerHebras();
    // Sacado: el paquete sube, se abre y sale la pieza flotando
    if (s.etapa === 'sacando') {
      s.fuera = Math.min(1, s.fuera + dt * 2.4);
      if (s.fuera >= 1) {
        s.abierto = Math.min(1, s.abierto + dt * 2.2);
        if (s.abierto >= 0.3 && !s.sonoPieza) {
          s.sonoPieza = true;
          sonar('pieza');
        }
        if (s.abierto >= 1) s.flota = Math.min(1, s.flota + dt * 1.6);
      }
      if (s.flota >= 1) pasar('pieza');
      mueve = true;
    }
    if (pieza && (s.etapa === 'sacando' || s.etapa === 'pieza') && !s.volando) {
      // El giro empieza al salir (no al empezar a abrir la caja): así sale siempre de frente
      if (s.desde == null) s.desde = s.t;
      colocarFlotando(s.flota, s.t, s.t - s.desde);
      mueve = mueve || !reduced();
    }
    return mueve || Boolean(s.auto) || (s.etapa === 'pieza' && !reduced());
  }

  /** La pieza sale del paquete y se queda flotando encima de la caja, girando despacio, con su brillo y sus chispas. */
  function puntoFlotando() {
    return enMundo(new Vector3(0, H + 0.36, 0));
  }
  function colocarFlotando(f, t, fuera = t) {
    const arriba = puntoFlotando();
    const desde = enMundo(new Vector3(0, cuantos ? H + 0.2 : paquete.position.y + PAQ.h * 0.5, 0));
    const e = suave(f);
    const quieto = reduced();
    eje.position.copy(desde).lerp(arriba, e);
    if (!quieto) eje.position.y += Math.sin(t * 2.1) * 0.012 * e;
    eje.scale.setScalar(pieza.lado * E * (0.25 + 0.75 * e));
    // 1.219 · Sale de frente a quien abre la caja (antes, según lo que tardaras en abrirla, una estantería enseñaba primero la espalda)
    eje.rotation.set(0, sitio.ang + (quieto ? 0.4 : fuera * 0.6 - 1.1), 0);
    brillo.visible = e > 0.05;
    brillo.position.copy(eje.position);
    brillo.scale.setScalar(E * (0.46 + 0.1 * e + (quieto ? 0 : Math.sin(t * 3) * 0.02)));
    brilloMat.opacity = 0.5 * e;
    chispas.forEach((c, i) => {
      c.visible = e > 0.3;
      const a = c.userData.fase + (quieto ? 0 : t * 1.3);
      c.position.set(eje.position.x + Math.cos(a) * 0.2 * E, eje.position.y + Math.sin(a * 2 + i) * 0.06 * E, eje.position.z + Math.sin(a) * 0.2 * E);
    });
  }

  // ── Los pasos ──
  let alEtapa = () => {};
  let alSonido = () => {};
  let alElegir = () => {};
  const puntoBulto = (b) => local(b.g.position.x, b.g.position.y + BULTO_H, b.g.position.z);
  /** 1.220 · El paquete que hay bajo el dedo (o el primero, con Intro). */
  function elegir(x = null, y = null) {
    if (st.todo) return;
    const cerca = bultos.map((b) => ({ b, d: x == null ? b.hueco : Math.hypot(puntoBulto(b).x - x, puntoBulto(b).y - y) })).sort((p, q2) => p.d - q2.d)[0];
    if (cerca && (x == null || cerca.d < 80)) alElegir(cerca.b.id);
  }
  function sonar(nombre, dato, cada = 0) {
    if (cada && performance.now() - st.ultimoSonido < cada) return;
    st.ultimoSonido = performance.now();
    alSonido(nombre, dato);
  }
  function pasar(etapa) {
    if (st.etapa === etapa) return;
    st.etapa = etapa;
    alEtapa(etapa);
    animar();
  }
  function cortada() {
    st.auto = false;
    st.corte = 1;
    sonar('cinta');
    pasar('solapas');
  }
  function abrirSolapa(cual) {
    const s = st;
    if (cual === 'atras' && s.objAtras === 0) s.objAtras = 1.14;
    else if (cual === 'delante' && s.objDelante === 0) s.objDelante = 1.1;
    else return;
    sonar('solapa');
    animar();
  }
  /** La viruta que hay cerca de (x, y) en la pantalla sale volando hacia fuera; con `n`, las n más cercanas. */
  function soplar(x, y, radio = 34, n = 0) {
    const s = st;
    const candidatas = hebras
      .map((h) => ({ h, p: pantalla(enMundo(h.p)) }))
      .filter(({ h }) => h.estado === 'caja')
      .map((c) => ({ ...c, d: Math.hypot(c.p.x - x, c.p.y - y) }))
      .sort((a, b) => a.d - b.d);
    const elegidas = n ? candidatas.slice(0, n) : candidatas.filter((c) => c.d < radio);
    for (const { h } of elegidas) {
      const fuera = new Vector3(h.p.x, 0, h.p.z);
      if (fuera.lengthSq() < 1e-4) fuera.set(Math.random() - 0.5, 0, Math.random() - 0.5);
      fuera.normalize().multiplyScalar(0.75 + Math.random() * 0.6);
      h.v.set(fuera.x, 1.5 + Math.random() * 0.9, fuera.z);
      h.estado = 'vuela';
    }
    if (elegidas.length) sonar('viruta', undefined, 70);
    // Casi todo fuera: lo que queda se aparta solo
    const quedan = hebras.filter((h) => h.estado === 'caja').length;
    if (s.etapa === 'viruta' && quedan <= HEBRAS * 0.3) {
      for (const h of hebras) {
        if (h.estado !== 'caja') continue;
        const fuera = new Vector3(h.p.x || 0.01, 0, h.p.z || 0.01).normalize().multiplyScalar(0.7 + Math.random() * 0.5);
        h.v.set(fuera.x, 1.2 + Math.random() * 0.6, fuera.z);
        h.estado = 'vuela';
      }
      pasar('sacar');
    }
    animar();
  }
  function sacar() {
    if (st.etapa !== 'sacar') return;
    st.objTiro = 0;
    st.tiro = 0;
    sonar('seda');
    pasar('sacando');
  }

  // ── El dedo (px dentro del contenedor) ──
  function gesto(tipo, x, y) {
    const s = st;
    if (!s || s.volando) return;
    if (tipo === 'down') {
      s.toque = { x0: x, y0: y, x, y, t0: performance.now(), movido: false, que: null };
      const p = puntos();
      if (s.etapa === 'solapas') {
        const da = s.objAtras ? Infinity : Math.hypot(p.atras.x - x, p.atras.y - y);
        const dd = s.objDelante ? Infinity : Math.hypot(p.delante.x - x, p.delante.y - y);
        s.toque.que = da <= dd ? 'atras' : 'delante';
      }
      if (s.etapa === 'sacar' && Math.hypot(p.paquete.x - x, p.paquete.y - y) < 90) s.toque.que = 'paquete';
      if (s.etapa === 'viruta') soplar(x, y);
      return;
    }
    const t = s.toque;
    if (!t) return;
    if (tipo === 'move') {
      t.x = x;
      t.y = y;
      if (Math.hypot(x - t.x0, y - t.y0) > 8) t.movido = true;
      if (s.etapa === 'cinta' && !s.auto) {
        const [a, b] = puntos().cinta;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const l2 = dx * dx + dy * dy || 1;
        const u = ((x - a.x) * dx + (y - a.y) * dy) / l2;
        const lejos = Math.abs((x - a.x) * dy - (y - a.y) * dx) / Math.sqrt(l2);
        // Por la cinta (con margen para el dedo) y sin saltos: el cúter sigue al dedo desde donde está
        if (lejos < 46 && u > s.corte && u - s.corte < 0.35) {
          const antes = s.corte;
          s.corte = Math.min(1, u);
          if (Math.floor(s.corte * 20) !== Math.floor(antes * 20)) sonar('rasga', s.corte);
          if (s.corte >= 0.96) cortada();
          animar();
        }
      } else if (s.etapa === 'solapas' && t.que && t.movido) {
        abrirSolapa(t.que);
        t.que = null;
      } else if (s.etapa === 'viruta') {
        soplar(x, y);
      } else if (s.etapa === 'sacar' && t.que === 'paquete') {
        s.objTiro = Math.max(0, Math.min(1, (t.y0 - y) / 120));
        s.tiro = s.objTiro;
        if (s.objTiro >= 0.85) sacar();
        animar();
      }
      return;
    }
    // Al soltar: un toque sin arrastrar hace el paso solo
    s.toque = null;
    const toque = !t.movido && performance.now() - t.t0 < 500;
    if (toque) auto(t.x, t.y, t.que);
    else if (s.etapa === 'sacar') {
      if (s.tiro > 0.45) sacar();
      else {
        s.objTiro = 0;
        animar();
      }
    }
  }
  /** Lo que hace un toque (o Intro) en cada paso. */
  function auto(x = null, y = null, que = null) {
    const s = st;
    if (!s) return;
    if (s.etapa === 'cinta') {
      s.auto = true;
      animar();
    } else if (s.etapa === 'solapas') abrirSolapa(que ?? (s.objAtras ? 'delante' : 'atras'));
    else if (s.etapa === 'viruta') {
      const p = puntos().viruta;
      soplar(x ?? p.x, y ?? p.y, 0, Math.ceil(HEBRAS / 3));
    } else if (s.etapa === 'sacar') sacar();
    else if (s.etapa === 'dentro') elegir(x, y);
  }

  /** La «!» de lo siguiente: dónde va en la pantalla. */
  function aviso() {
    if (!st || st.volando) return null;
    const p = puntos();
    if (st.etapa === 'cinta') return st.auto ? null : p.cuter;
    if (st.etapa === 'solapas') return st.objAtras === 0 ? p.atras : st.objDelante === 0 ? p.delante : null;
    if (st.etapa === 'viruta') return p.viruta;
    if (st.etapa === 'sacar') return p.paquete;
    if (st.etapa === 'dentro' && bultos.length && !st.todo) return puntoBulto(bultos[0]);
    return null;
  }

  // ── En el suelo: dos golpecitos de vez en cuando, como si algo se moviera dentro ──
  function saltar() {
    clearTimeout(saltoTimer);
    if (!mostrada || reduced() || (st && (st.etapa !== 'cerrada' || st.abriendo))) return;
    saltoTimer = setTimeout(() => {
      const t0 = performance.now();
      const paso1 = (now) => {
        const t = (now - t0) / 420;
        if (!mostrada || (st && (st.etapa !== 'cerrada' || st.abriendo))) return;
        const golpe = t < 0.5 ? Math.sin((t / 0.5) * Math.PI) : t < 1 ? Math.sin(((t - 0.5) / 0.5) * Math.PI) * 0.6 : 0;
        raiz.position.y = golpe * 0.025;
        raiz.rotation.z = golpe * 0.04;
        invalidate();
        if (t < 1) requestAnimationFrame(paso1);
        else {
          raiz.position.y = 0;
          raiz.rotation.z = 0;
          invalidate();
          saltar();
        }
      };
      requestAnimationFrame(paso1);
    }, 3200);
  }

  reiniciar();

  return {
    raiz,
    /** En el suelo (cerrada) o fuera. */
    mostrar(on) {
      mostrada = Boolean(on);
      // 1.193.2 · La que se está abriendo no se esconde: mientras la cámara baja sigue «cerrada», y un «fuera del suelo» de la
      // escena en ese momento la dejaba invisible con la cámara mirando al hueco (la captura de Francisco del 3-12-2026)
      if (st?.etapa === 'cerrada' && !st.abriendo) raiz.visible = mostrada;
      invalidate();
      saltar();
    },
    visible: () => raiz.visible,
    /** 1.193.2 · Abierta (o abriéndose): entonces no se cambia por otra caja ni se esconde. */
    abierta: () => Boolean(st && (st.abriendo || st.etapa !== 'cerrada')),
    /** Lo de tocar: si el rayo da en la caja, a qué distancia. */
    distancia(ray) {
      if (!raiz.visible || st?.etapa !== 'cerrada' || st.abriendo) return null;
      const hits = ray.intersectObject(cuerpo, true);
      const tapa = ray.intersectObjects([atras, delante], true);
      const d = Math.min(hits[0]?.distance ?? Infinity, tapa[0]?.distance ?? Infinity);
      return Number.isFinite(d) ? d : null;
    },
    alTocar(fn) {
      tocada = fn;
    },
    tocar: () => tocada?.(),
    /** Encima de la caja (para su etiqueta), en px del contenedor. */
    ancla() {
      const p = local(0, H + 0.1, 0);
      const r = container.getBoundingClientRect();
      return { ...p, dentro: p.delante && p.x > 0 && p.x < r.width && p.y > 0 && p.y < r.height, width: r.width, height: r.height };
    },
    /**
     * Abrirla: la cámara baja hasta ella. `pieza`: { geometry, mats, centro (Vector3 local), lado (la escala para enseñarla) y
     * final ({ pos, escala, vista } en el mundo, o null si no tiene sitio) }.
     */
    async abrir({ pieza: nueva, varios = null, ya = false, onEtapa, onSonido, onElegir }) {
      reiniciar();
      alElegir = onElegir ?? (() => {});
      if (varios) ponerBultos(varios);
      const turno = st;
      st.abriendo = true;
      alEtapa = onEtapa ?? (() => {});
      alSonido = onSonido ?? (() => {});
      raiz.visible = true;
      clearTimeout(saltoTimer);
      raiz.position.y = 0;
      raiz.rotation.z = 0;
      if (nueva) {
        const mesh = new Mesh(nueva.geometry, nueva.mats);
        mesh.position.copy(nueva.centro).multiplyScalar(-1);
        eje.add(mesh);
        pieza = { mesh, ...nueva };
        eje.scale.setScalar(0.001);
      }
      const vista = vistaDeApertura();
      await fly(vista, 900);
      // 1.192 · Lo que se interponga entre la cámara y la caja (y el paquete cuando sube) se aparta mientras la abres
      despejar(vista.pos, [[0, H * 0.5, 0], [-W / 2, H, 0], [W / 2, H, 0], [0, H, -D / 2], [0, H + 0.5, 0]].map(([x, y, z]) => enMundo(new Vector3(x, y, z))));
      // Por si algo la hubiera escondido mientras bajaba la cámara
      raiz.visible = true;
      // Cerrada mientras bajaba la cámara
      if (st !== turno) return;
      st.etapa = 'cinta';
      ponerTodo();
      alEtapa('cinta');
      invalidate();
      // 1.220 · La que ya habías abierto no se vuelve a cortar: sus solapas se abren solas
      if (ya) {
        st.corte = 1;
        pasar('solapas');
        abrirSolapa('atras');
        abrirSolapa('delante');
      }
    },
    /** 1.220 · De la caja grande: ese paquete sube, se abre solo y sale lo de dentro. */
    sacarBulto(id, { pieza: nueva, onEtapa }) {
      // La hoja se ha vuelto a montar con el mismo paquete saliendo: solo cambia a quién se avisa
      if (st.bulto === id && st.etapa === 'sacando') {
        alEtapa = onEtapa ?? alEtapa;
        nueva?.geometry.dispose();
        return;
      }
      if (st.etapa !== 'dentro' || !nueva) return;
      quitarPieza();
      const mesh = new Mesh(nueva.geometry, nueva.mats);
      mesh.position.copy(nueva.centro).multiplyScalar(-1);
      eje.add(mesh);
      eje.visible = true;
      eje.scale.setScalar(0.001);
      pieza = { mesh, ...nueva };
      Object.assign(st, { bulto: id, fuera: 0, abierto: 0, flota: 0, sonoPieza: false, desde: null });
      alEtapa = onEtapa ?? alEtapa;
      sonar('seda');
      pasar('sacando');
    },
    /** 1.220 · Lo que flota se va a su sitio (o vuelve a su envoltorio, con `queda`) y se sigue con los que quedan dentro. */
    async aDentro(lista, queda = false) {
      const s = st;
      s.volando = true;
      const e0 = eje.scale.x;
      const y0 = eje.position.y;
      if (!queda) sonar('seda');
      for (const t0 = performance.now(); !reduced() && pieza; ) {
        const t = Math.min(1, (performance.now() - t0) / 260);
        eje.scale.setScalar(Math.max(0.001, e0 * (1 - t)));
        eje.position.y = y0 + (queda ? -0.2 : 0.2) * t;
        brilloMat.opacity = 0.5 * (1 - t);
        invalidate();
        if (t >= 1) break;
        await new Promise((r) => requestAnimationFrame(r));
      }
      if (st !== s) return;
      quitarPieza();
      Object.assign(s, { bulto: null, fuera: 0, abierto: 0, flota: 0, volando: false, etapa: 'dentro' });
      ponerBultos(lista);
      ponerTodo();
      invalidate();
    },
    /** 1.220 · «Guardarlo todo»: salen todos seguidos. */
    async sacarTodo() {
      const s = st;
      sonar('seda');
      for (const t0 = performance.now(); ; ) {
        s.todo = reduced() ? 1.4 : Math.max(0.001, (performance.now() - t0) / 900);
        ponerTodo();
        invalidate();
        if (s.todo >= 1.2 || st !== s) break;
        await new Promise((r) => requestAnimationFrame(r));
      }
      if (st === s) sonar('pieza');
    },
    bultos: () => {
      const r = container.getBoundingClientRect();
      return bultos.map((b) => ({ id: b.id, clase: b.clase, x: puntoBulto(b).x + r.left, y: puntoBulto(b).y + r.top }));
    },
    /** 1.192 · Otro destino elegido en la hoja (otro expositor): la pieza que flota se rehace con su forma en ese sitio. */
    cambiarPieza(nueva) {
      if (!pieza || !nueva) return;
      pieza.mesh.geometry.dispose();
      pieza.mesh.geometry = nueva.geometry;
      pieza.mesh.position.copy(nueva.centro).multiplyScalar(-1);
      Object.assign(pieza, { geometry: nueva.geometry, centro: nueva.centro, lado: nueva.lado, final: nueva.final });
      if (st.etapa === 'pieza') eje.scale.setScalar(pieza.lado * E);
      invalidate();
    },
    gesto,
    auto: () => auto(),
    aviso,
    puntos: () => {
      const r = container.getBoundingClientRect();
      const p = puntos();
      const c = (v) => ({ x: v.x + r.left, y: v.y + r.top });
      return { etapa: st.etapa, cinta: p.cinta.map(c), cuter: c(p.cuter), atras: c(p.atras), delante: c(p.delante), viruta: c(p.viruta), paquete: c(p.paquete) };
    },
    /**
     * La pieza vuela a su sitio mientras la cámara la sigue, y encaja: resuelve con dónde ha encajado en la pantalla (o null sin
     * sitio: entonces se encoge y se va a la balda).
     */
    async colocar() {
      const s = st;
      if (!pieza || s.etapa !== 'pieza') return null;
      s.volando = true;
      cancelAnimationFrame(rafId);
      rafId = 0;
      const desde = eje.position.clone();
      const escala0 = eje.scale.x;
      const giro0 = eje.rotation.y % (Math.PI * 2);
      const final = pieza.final;
      const destino = final ? final.pos.clone().add(pieza.centro.clone().multiplyScalar(final.escala)) : desde.clone().add(new Vector3(0, 0.25, 0));
      const escala1 = final ? final.escala : 0.001;
      const ms = reduced() ? 0 : final ? 1250 : 650;
      const v0 = vistaDeApertura();
      aclarar();
      if (!final && !reduced()) sonar('seda');
      await new Promise((resolve) => {
        const t0 = performance.now();
        const vuela = (now) => {
          const t = ms ? Math.min(1, (now - t0) / ms) : 1;
          const e = suave(t);
          eje.position.copy(desde).lerp(destino, e);
          eje.position.y += Math.sin(Math.PI * t) * (final ? 0.45 : 0.08);
          eje.scale.setScalar(escala0 + (escala1 - escala0) * e);
          // Gira hasta quedar derecha, como va en su sitio
          eje.rotation.y = giro0 * (1 - e);
          brillo.position.copy(eje.position);
          brilloMat.opacity = 0.5 * (1 - e * 0.7);
          if (final) {
            // La cámara va detrás de la pieza: la mira por el aire y, al llegar, mira su sitio
            const pos = v0.pos.clone().lerp(final.vista.pos, e);
            pos.y += Math.sin(Math.PI * t) * 0.35;
            fly({ pos, target: eje.position.clone().lerp(final.vista.target, e * e) }, 0, true);
          }
          brillo.scale.setScalar(Math.max(0.2, 0.5 * (final ? 1 : 1 - e)));
          chispas.forEach((c, i) => {
            const a = c.userData.fase + now / 700;
            c.position.set(eje.position.x + Math.cos(a) * 0.16 * (1 - e * 0.5), eje.position.y + Math.sin(a * 2 + i) * 0.05, eje.position.z + Math.sin(a) * 0.16 * (1 - e * 0.5));
          });
          invalidate();
          if (t < 1) requestAnimationFrame(vuela);
          else resolve();
        };
        requestAnimationFrame(vuela);
      });
      if (final) {
        fly(final.vista, 0, true);
        // Que nada tape la pieza en su sitio (el expositor, nunca)
        despejar(final.vista.pos, [destino], final.uid ?? null);
      }
      // Encaja: la pieza que volaba se va y la miniatura (o la vitrina) la enseña ya montada
      eje.visible = false;
      brillo.visible = false;
      for (const c of chispas) c.visible = false;
      raiz.visible = false;
      invalidate();
      if (!final) return null;
      aim();
      camera.updateMatrixWorld();
      return pantalla(destino);
    },
    /** Vuelve la cámara al sillón y deja la caja cerrada para la siguiente (si la hay). */
    async terminar() {
      reiniciar();
      eje.visible = true;
      raiz.visible = mostrada;
      aclarar();
      await fly(null, 800);
      saltar();
    },
    /** Cerrada a medias (la × o Atrás): vuelve a quedar cerrada en el suelo. */
    async cerrar() {
      cancelAnimationFrame(rafId);
      rafId = 0;
      reiniciar();
      raiz.visible = mostrada;
      aclarar();
      await fly(null, 700);
      saltar();
    },
    etapa: () => st?.etapa ?? null,
    tema,
    destroy() {
      cancelAnimationFrame(rafId);
      clearTimeout(saltoTimer);
      quitarPieza();
      // 1.193 · Fuera de la escena (al cambiar de aspecto se monta otra); lo de `own` se libera al salir de la habitación
      scene.remove(raiz, brillo, eje, ...chispas);
    },
  };
}
