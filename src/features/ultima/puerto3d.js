import {
  Scene,
  OrthographicCamera,
  WebGLRenderer,
  Mesh,
  Group,
  BoxGeometry,
  PlaneGeometry,
  MeshBasicMaterial,
  MeshLambertMaterial,
  HemisphereLight,
  PointLight,
  CanvasTexture,
  Sprite,
  SpriteMaterial,
  BufferGeometry,
  Float32BufferAttribute,
  DoubleSide,
  SRGBColorSpace,
  TextureLoader,
} from 'three';
import { crearLector } from '../pisoLab/liboLector3d';
import { crearLua } from '../pisoLab/lua3d';
import { geometryOf } from '../pisoLab/interior3d';

// Escenario autónomo. La distribución y la luz del piso del lector permanecen intactas.
export function montar(canvas, fin) {
  const gl = new WebGLRenderer({ canvas, antialias: true });
  const recursos = new Set();
  function own(_, r) {
    recursos.add(r);
    return r;
  }
  let frame,
    cerrado = false;
  const reducir = matchMedia('(prefers-reduced-motion: reduce)');
  function cerrar() {
    cerrado = true;
    cancelAnimationFrame(frame);
    for (const r of recursos) r.dispose();
    gl.dispose();
    gl.forceContextLoss();
  }
  try {
    const ancho = Math.min(900, Math.ceil(canvas.clientWidth * devicePixelRatio));
    gl.setSize(ancho, Math.round((ancho * 3.45) / 2.25), false);
    const mundo = new Scene(),
      cam = new OrthographicCamera(-1.125, 1.125, 2.74, -0.71, 0.1, 18);
    cam.position.set(0, 3.2, 8);
    cam.lookAt(0, 0, 0);
    const pintar = () => gl.render(mundo, cam);
    const cubo = own('', new BoxGeometry()),
      paleta = new Map();
    function caja(p, c, x, y, z, w, h, d, brilla = false) {
      const key = c + '-' + brilla;
      if (!paleta.has(key)) paleta.set(key, own('', brilla ? new MeshBasicMaterial({ color: c }) : new MeshLambertMaterial({ color: c })));
      const obj = new Mesh(cubo, paleta.get(key));
      obj.position.set(x, y, z);
      obj.scale.set(w, h, d);
      p.add(obj);
      return obj;
    }
    const luz = new HemisphereLight(0xffe6dc, 0xd7b5ee, 1.05);
    const foco = new PointLight(0xffaf54, 2.1, 4, 1.5);
    foco.position.set(0.35, 1.48, -0.39);
    mundo.add(luz, foco);
    const resplandor = document.createElement('canvas');
    resplandor.width = resplandor.height = 128;
    const ctx = resplandor.getContext('2d'),
      grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, '#fffaaf');
    grad.addColorStop(0.32, '#ffac3390');
    grad.addColorStop(1, '#ff8b1800');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const mapa = own('', new CanvasTexture(resplandor));
    function halo(p, x, y, z, tam) {
      const a = new Sprite(own('', new SpriteMaterial({ map: mapa, depthWrite: false, opacity: 0.57 })));
      a.scale.set(tam, tam, 1);
      a.position.set(x, y, z);
      p.add(a);
    }
    // Pared, alféizar y contraventanas abiertas.
    const madera = 0x8c4c33,
      pared = 0x635887,
      oro = 0xffc857;
    const pieza = (...args) => caja(mundo, ...args);
    pieza(pared, 0.6, 1, -1.23, 1.54, 4, 0.09);
    pieza(pared, -0.65, 2.46, -1.23, 1, 1.1, 0.09);
    pieza(pared, -0.65, 0.02, -1.23, 1, 1.56, 0.09);
    const puerto = own(
      '',
      new TextureLoader().load('/assets/library/pasaporte-276/puerto.webp', () => {
        if (!cerrado) pintar();
      }),
    );
    puerto.colorSpace = SRGBColorSpace;
    puerto.repeat.x = 0.46;
    puerto.offset.x = 0.54;
    const vista = new Mesh(own('', new PlaneGeometry(1.02, 1.22)), own('', new MeshBasicMaterial({ map: puerto })));
    vista.position.set(-0.65, 1.36, -1.29);
    mundo.add(vista);
    for (const x of [-1.1, -0.14]) {
      pieza(madera, x, 1.38, -1.1, 0.09, 1.3, 0.16);
      pieza(0xb27948, x, 1.31, -0.88, 0.036, 1.14, 0.046);
      for (const y of [0.76, 1.13, 1.51, 1.89]) pieza(madera, x, y, -1, 0.045, 0.04, 0.32);
    }
    for (const y of [0.76, 1.98]) pieza(madera, -0.63, y, -1.08, 1.14, 0.083, 0.32);
    pieza(madera, 0, 2.29, -1.14, 3, 0.12, 0.17);
    pieza(0x392136, 0.94, 1, -1, 1, 2.1, 0.19);
    for (const y of [0.42, 1.11, 1.91]) pieza(madera, 0.96, y, -0.87, 1.17, 0.085, 0.38);
    for (let i = 0; i < 6; i++) {
      const h = 0.38 + 0.07 * (i % 3),
        x = 0.63 + i * 0.097;
      pieza([0x18505a, 0x874344, 0x86563d][i % 3], x, 1.15 + h / 2, -0.81, 0.091, h, 0.2);
      pieza(oro, x, 1.25, -0.7, 0.09, 0.019, 0.01);
    }
    pieza(0xc87e33, 0.34, 0.72, -0.61, 0.045, 1.6, 0.045);
    pieza(0xffda73, 0.34, 1.56, -0.61, 0.49, 0.5, 0.38, true);
    for (const y of [1.32, 1.8]) pieza(0xffac41, 0.34, y, -0.61, 0.51, 0.027, 0.41, true);
    halo(mundo, 0.34, 1.56, -0.39, 1.57);
    for (let i = 0; i < 11; i++) pieza([0x985032, 0x9e5736, 0xa45b38][i % 3], 0, -0.076, -0.93 + i * 0.197, 3, 0.15, 0.195);
    pieza(0x612f23, 0, -0.21, 1, 3, 0.13, 0.14);
    for (const x of [-0.9, 0.9]) pieza(madera, x, -0.49, 0.89, 0.16, 0.71, 0.18);
    // Sombra de contacto de la cubierta y filetes de la lámpara.
    const sombra = pieza(0x371921, -0.53, 0.002, 0.52, 0.71, 0.003, 0.93);
    sombra.rotation.y = 0.27;
    for (let i = -3; i <= 3; i++) pieza(0xffe994, 0.34 + i * 0.064, 1.56, -0.417, 0.009, 0.45, 0.004, true);
    const reflejo = new PointLight(0xffc476, 0.52, 2.4);
    reflejo.position.set(-0.42, 0.66, 0.92);
    mundo.add(reflejo);
    const libro = new Group();
    libro.position.set(-0.54, 0, 0.49);
    libro.rotation.set(0.16, 0.27, 0);
    libro.position.y = 0.075;
    mundo.add(libro);
    caja(libro, 0xffdf98, 0, 0.085, 0, 0.63, 0.115, 0.83);
    for (const y of [0.02, 0.15]) caja(libro, 0x682856, 0, y, 0, 0.68, 0.04, 0.88);
    caja(libro, 0x4c1c3e, -0.32, 0.08, 0, 0.05, 0.16, 0.87);
    for (const s of [-1, 1]) {
      caja(libro, oro, s * 0.295, 0.171, 0, 0.009, 0.006, 0.8, true);
      caja(libro, oro, 0, 0.171, s * 0.39, 0.6, 0.006, 0.009, true);
    }
    const libo = crearLector(own, geometryOf, own('', new MeshLambertMaterial({ vertexColors: true })), true);
    libo.gato.position.set(0.49, 0, 0.16);
    libo.gato.scale.setScalar(0.036);
    const lua = crearLua(own, true);
    mundo.add(libo.gato, lua.raiz);
    const barco = new Group();
    function pliegue(c, ...v) {
      const g = own('', new BufferGeometry());
      g.setAttribute('position', new Float32BufferAttribute(v, 3));
      barco.add(new Mesh(g, own('', new MeshBasicMaterial({ color: c, side: DoubleSide }))));
    }
    for (const s of [-1, 1]) {
      pliegue(0xfff4a8, s * 0.014, 0.025, 0, s * 0.014, 0.23, 0, s * 0.15, 0.025, 0);
      pliegue(0xffc141, 0, -0.02, 0.06, s * 0.26, 0.052, 0, s * 0.14, -0.12, 0);
      pliegue(0xfff5ac, 0, -0.02, 0.06, s * 0.14, -0.12, 0, 0, -0.12, 0.03);
    }
    caja(barco, oro, 0, 0.13, 0, 0.012, 0.34, 0.012, true);
    pliegue(0xff4821, 0, 0.29, 0, 0.146, 0.25, 0, 0, 0.208, 0);
    const sello = barco.clone();
    sello.rotation.x = -Math.PI / 2;
    sello.scale.setScalar(0.59);
    sello.position.set(0, 0.18, 0);
    libro.add(sello);
    for (const lado of [-1, 1])
      for (const borde of [-1, 1]) {
        const adorno = caja(libro, oro, 0.252 * lado, 0.174, 0.342 * borde, 0.044, 0.006, 0.044, true);
        adorno.rotation.y = Math.PI / 4;
      }
    halo(barco, 0, 0.04, -0.09, 0.91);
    const chispa = new PointLight(0xffb33e, 0.53, 1.45);
    barco.add(chispa);
    mundo.add(barco);
    const rastro = Array.from({ length: 34 }, () => pieza(0xffe18a, 0, 0, 0, 0.013, 0.013, 0.013, true));

    function suave(x) {
      const k = Math.max(0, Math.min(1, x));
      return k * k * (3 - 2 * k);
    }
    function ruta(obj, t) {
      const a = suave(t / 1.26),
        b = suave((t - 1.6) / 2.5);
      obj.position.set(-0.54 + 0.1 * Math.sin(a * Math.PI) - 0.22 * Math.sin(b * 6), 0.28 + 0.54 * a + 0.81 * b, 0.49 - 0.13 * a - 1.49 * b);
    }
    function dibujar(t) {
      const sube = suave(t / 1.26),
        vuelo = suave((t - 1.6) / 2.5);
      sello.visible = t < 0.21;
      ruta(barco, t);
      barco.rotation.set(-1.41 * (1 - sube), 0.25 + vuelo * 0.56, 0.12 * Math.sin(5 * t));
      barco.scale.setScalar((0.54 + 0.46 * sube) * (1 - 0.78 * vuelo));
      barco.visible = t > 0;
      chispa.intensity = 0.85 * (1 - vuelo);
      libo.despedir(suave(t / 0.88), vuelo, t);
      lua.raiz.position.set(-0.66 + 0.29 * vuelo, 0.81 + 0.61 * vuelo + 0.05 * Math.sin(9 * t) * vuelo, -0.93 - 0.21 * vuelo);
      lua.raiz.scale.setScalar(0.97 - 0.59 * vuelo);
      lua.orientar(cam.position, 0, true, true, 0.66 + suave((t - 0.75) / 0.58) * (0.3 + 0.19 * Math.sin(t * 12)));
      rastro.forEach((v, i) => {
        const previo = t - 0.044 * (i + 1);
        v.visible = previo > 0;
        if (!v.visible) return;
        ruta(v, previo);
        v.position.x += 0.048 * Math.sin(i * 9 + t * 2);
        v.position.y += 0.045 * Math.cos(i * 4);
        v.scale.setScalar((0.031 - 0.00056 * i) * (1 - 0.56 * vuelo));
        v.rotation.z = i + t;
      });
      pintar();
    }
    dibujar(0);
    function zarpar() {
      let inicio;
      function paso(ms) {
        inicio ??= ms;
        const t = reducir.matches ? 4.1 : Math.min(4.1, (ms - inicio) / 1000);
        dibujar(t);
        if (t < 4.1) frame = requestAnimationFrame(paso);
        else fin();
      }
      frame = requestAnimationFrame(paso);
    }
    return { cerrar, zarpar };
  } catch (error) {
    cerrar();
    throw error;
  }
}
