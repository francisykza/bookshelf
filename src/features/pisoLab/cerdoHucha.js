// 1.208 · La hucha de las obras, en tu cuarto (Francisco, 5-12-2026: «querría que se viese en 3D en la habitación, con sus
// mecánicas integradas en 3D como la caja»). El cerdito de cristal (huchaForma.js; de cristal desde el mismo día, «para que se vean
// las monedas llenarlo») vive encima de tu estantería y todo pasa ahí mismo, como con la caja de cartón (caja3d.js): la cámara se
// acerca a la estantería, las monedas caen girando desde arriba hasta la ranura y entran con su tintineo, el cerdito da un saltito y
// se menea y, a través del vidrio, sube el montón de oro. Llena, se rompe a golpecitos: tiembla cada vez más y salta en esquirlas de
// cristal con una lluvia de monedas que rebotan en la estantería y caen al suelo; después baja una hucha nueva, vacía, para la
// siguiente obra. Solo la usa interior3d.js. Coordenadas de Three (x, y arriba,
// z hacia el fondo); las cajas de la forma van en las de la app y las pasa `geometryOf`. Con movimiento reducido, todo es directo.
import { BoxGeometry, CapsuleGeometry, Color, CylinderGeometry, DoubleSide, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import { CRISTAL, MONEDA, MONEDAS, cajasHucha, cuantasMonedas } from './huchaForma';
import { sonarHucha } from './huchaSfx';

const ESCALA = 1.25;
const RANURA = new Vector3(-0.02, 0.45, 0);
const centroCuerpo = () => new Vector3(0, 0.25, 0);
// De la app (x, y a lo ancho, z arriba) a Three (x, y arriba, z)
const tres = ([x, y, z]) => new Vector3(x, z, y);

/**
 * El vidrio: casi transparente de frente y más denso en los bordes (como el cristal de verdad), en tres escalones para que case con
 * el píxel de la escena, y un brillo en diagonal arriba a la izquierda. `color` es el de la hora (lo tiñe `tinted`, como a los
 * muebles).
 */
function vidrio(rgbLineal) {
  const m = new ShaderMaterial({
    uniforms: { uColor: { value: rgbLineal } },
    vertexShader: `
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec3 n = normalize(vN);
        if (!gl_FrontFacing) n = -n;
        float borde = floor((1.0 - abs(dot(n, normalize(vV)))) * 3.0 + 0.35) / 3.0;
        float a = 0.16 + 0.55 * borde * borde;
        vec3 c = uColor * (0.85 + 0.3 * borde);
        if (gl_FrontFacing && n.x < -0.18 && n.x > -0.55 && n.y > 0.3 && n.y < 0.72) {
          c = vec3(1.0);
          a = 0.78;
        }
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  // Para `tinted` y el tinte de la hora, que cambian `color`
  m.color = m.uniforms.uColor.value;
  return m;
}

/** Las piezas de cristal (CRISTAL de huchaForma.js), lisas, con el material `mat`. */
function piezasCristal(mat) {
  const g = new Group();
  const arriba = new Vector3(0, 1, 0);
  for (const p of CRISTAL) {
    let geo;
    let m;
    if (p.tipo === 'elipsoide') {
      geo = new SphereGeometry(1, 28, 18);
      m = new Mesh(geo, mat);
      m.position.copy(tres(p.c));
      m.scale.copy(tres(p.r));
    } else {
      const a = tres(p.a);
      const b = tres(p.b);
      const eje = b.clone().sub(a);
      const largo = eje.length();
      geo = new CapsuleGeometry(p.r, largo, 5, 16);
      m = new Mesh(geo, mat);
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.quaternion.copy(new Quaternion().setFromUnitVectors(arriba, eje.normalize()));
    }
    m.renderOrder = 2;
    g.add(m);
  }
  return g;
}

/**
 * `sitio`: { x, y, z, rot } (encima de la estantería, de lado al cuarto) y `suelo(x, z)`: a qué altura cae algo en ese punto (la
 * estantería o el suelo). `color(rgb)`: el Color lineal; `tinted(material)`: con la luz de la hora, como los muebles. `sonar`: los
 * sonidos de la hucha (huchaSfx.js).
 */
export function crearHucha({ scene, sitio, suelo, geometryOf, mats, color, tinted, invalidate, reduced, sonar = sonarHucha }) {
  const grupo = new Group();
  grupo.position.set(sitio.x, sitio.y, sitio.z);
  grupo.rotation.y = sitio.rot;
  const cerdo = new Group();
  cerdo.scale.setScalar(ESCALA);
  grupo.add(cerdo);
  scene.add(grupo);
  const mesh = new Mesh(geometryOf(cajasHucha()), mats);
  mesh.userData = { id: 'hucha' };
  cerdo.add(mesh);
  // El cristal va colgado de la malla del montón: se esconde con ella y tocarlo es tocar la hucha
  const VIDRIO = tinted(vidrio(color([200, 234, 238])));
  const cristal = piezasCristal(VIDRIO);
  mesh.add(cristal);
  const golpeMonton = mesh.raycast.bind(mesh);
  mesh.raycast = (rayo, hits) => {
    golpeMonton(rayo, hits);
    const suyos = [];
    for (const m of cristal.children) m.raycast(rayo, suyos);
    if (suyos.length) hits.push({ ...suyos.sort((x, y) => x.distance - y.distance)[0], object: mesh });
  };

  const mat = (rgb) => tinted(new MeshBasicMaterial({ color: color(rgb) }));
  const ORO = mat([238, 190, 70]);
  const ORO_CANTO = mat([176, 120, 34]);
  const esquirla = (rgb, opacidad) => {
    const m = mat(rgb);
    m.transparent = true;
    m.opacity = opacidad;
    m.depthWrite = false;
    return m;
  };
  const TEJA = { cara: esquirla([196, 232, 238], 0.45), brillo: esquirla([255, 255, 255], 0.8), canto: esquirla([150, 200, 210], 0.6), lazo: mat([196, 52, 50]) };
  const moneda = new CylinderGeometry(0.045, 0.045, 0.012, 16);

  // Las monedas de dentro, sueltas (MONEDAS de huchaForma.js): una malla con todas, de la que se enseñan tantas como lo echado
  const ORO_ABAJO = mat([150, 100, 30]);
  const dentroGeo = new CylinderGeometry(MONEDA.r, MONEDA.r, MONEDA.h, 14);
  const dentro = new InstancedMesh(dentroGeo, [ORO_CANTO, ORO, ORO_ABAJO], MONEDAS.length);
  {
    const m4 = new Matrix4();
    const tinte = new Color();
    MONEDAS.forEach((c, i) => {
      // De la app a Three: la inclinación a lo largo gira sobre z (Three), la de a lo ancho sobre x y la vuelta sobre y
      m4.makeRotationFromEuler(new Euler(c.giro[1], c.giro[2], c.giro[0], 'YXZ')).setPosition(tres(c.p));
      dentro.setMatrixAt(i, m4);
      dentro.setColorAt(i, tinte.setRGB(c.tono, c.tono, c.tono * 0.96));
    });
  }
  dentro.count = 0;
  dentro.frustumCulled = false;
  mesh.add(dentro);
  const tejas = [];

  // ── El bucle: solo corre mientras algo se mueve ──
  const anims = new Set();
  const sueltos = [];
  let meneo = null;
  let temblor = 0;
  let raf = 0;
  function paso(ahora) {
    raf = 0;
    let sigue = false;
    for (const a of [...anims]) {
      const t = Math.min(1, (ahora - a.t0) / a.dur);
      a.paso(t);
      if (t >= 1) {
        anims.delete(a);
        a.resolve();
      } else sigue = true;
    }
    if (meneo) {
      const m = (ahora - meneo.t) / 520;
      if (m >= 1) {
        meneo = null;
        cerdo.rotation.z = 0;
        cerdo.position.y = 0;
      } else {
        cerdo.rotation.z = Math.sin(m * Math.PI * 5) * 0.1 * (1 - m) * meneo.f;
        cerdo.position.y = Math.sin(m * Math.PI) * 0.04 * meneo.f;
        sigue = true;
      }
    }
    if (temblor > 0) {
      cerdo.rotation.z = Math.sin(ahora / 22) * 0.025 * temblor;
      cerdo.position.x = Math.sin(ahora / 17) * 0.006 * temblor;
      sigue = true;
    }
    for (const p of sueltos) {
      if (p.quieto) continue;
      sigue = true;
      p.v.y -= 0.0024;
      p.m.position.add(p.v);
      p.m.rotation.x += p.w[0];
      p.m.rotation.z += p.w[1];
      const piso = suelo(p.m.position.x, p.m.position.z) + p.alto;
      if (p.m.position.y < piso) {
        // Si viene de arriba de la estantería y cae fuera de ella, sigue hasta el suelo
        p.m.position.y = piso;
        p.v.y *= -0.32;
        p.v.x *= 0.6;
        p.v.z *= 0.6;
        p.w[0] *= 0.5;
        p.w[1] *= 0.5;
        if (Math.abs(p.v.y) < 0.004) {
          p.quieto = true;
          p.m.rotation.x = p.plano ? Math.PI / 2 : p.m.rotation.x;
        }
      }
    }
    invalidate();
    if (sigue) raf = requestAnimationFrame(paso);
  }
  const animar = () => {
    if (!raf) raf = requestAnimationFrame(paso);
  };
  const anim = (dur, fn) =>
    new Promise((resolve) => {
      if (reduced()) {
        fn(1);
        invalidate();
        resolve();
        return;
      }
      anims.add({ t0: performance.now(), dur, paso: fn, resolve });
      animar();
    });
  const espera = (ms) => new Promise((r) => setTimeout(r, reduced() ? 0 : ms));

  /** Enseña las monedas de `f` (0 a 1); con `poco a poco`, van apareciendo de una en una hasta ahí (al echar). */
  function llenar(f, pocoAPoco = false) {
    const meta = cuantasMonedas(f);
    const desde = dentro.count;
    if (meta === desde) return Promise.resolve();
    if (!pocoAPoco || meta < desde) {
      dentro.count = meta;
      invalidate();
      return Promise.resolve();
    }
    return anim(Math.min(700, 120 + (meta - desde) * 6), (t) => {
      dentro.count = Math.round(desde + (meta - desde) * (1 - (1 - t) * (1 - t)));
    });
  }
  const enMundo = (v) => {
    grupo.updateMatrixWorld(true);
    return cerdo.localToWorld(v.clone());
  };

  /** Una moneda que cae girando desde arriba hasta la ranura y entra. */
  async function caer(k, total) {
    await espera(k * 140);
    const ranura = enMundo(RANURA);
    const m = new Mesh(moneda, [ORO_CANTO, ORO, ORO]);
    const x0 = ranura.x + (Math.random() - 0.5) * 0.16;
    const z0 = ranura.z + (Math.random() - 0.5) * 0.1;
    const alto = 0.85;
    m.position.set(x0, ranura.y + alto, z0);
    m.rotation.x = Math.PI / 2;
    scene.add(m);
    await anim(540, (t) => {
      const e = t * t;
      m.position.set(x0 + (ranura.x - x0) * e, ranura.y + alto * (1 - e), z0 + (ranura.z - z0) * e);
      m.rotation.y = t * 9;
      // De canto al entrar, como por una ranura
      m.rotation.x = (Math.PI / 2) * (1 - e);
      m.rotation.z = (Math.PI / 2) * e + sitio.rot;
      if (t > 0.88) m.scale.setScalar(Math.max(0.01, (1 - t) * 8));
    });
    scene.remove(m);
    sonar('moneda', k);
    meneo = { t: performance.now(), f: k === total - 1 ? 1 : 0.55 };
    animar();
  }

  /** Las tejitas de cerámica y la lluvia de monedas, desde donde estaba el cerdito. */
  function saltar() {
    const c = enMundo(centroCuerpo());
    const rot = sitio.rot;
    for (let i = 0; i < 26; i += 1) {
      // Un punto de la piel (el cuerpo es un elipsoide de radios 0.29, 0.19 y 0.2), en el cerdito
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(1 - 2 * (0.12 + Math.random() * 0.78));
      const n = new Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
      const local = new Vector3(n.x * 0.29, 0.25 + n.y * 0.19, n.z * 0.2);
      const p = enMundo(local);
      const nm = n.clone().applyAxisAngle(new Vector3(0, 1, 0), rot);
      const tinte = i % 5 === 0 ? TEJA.brillo : i === 13 ? TEJA.lazo : TEJA.cara;
      const geo = new BoxGeometry((0.05 + Math.random() * 0.07) * ESCALA, 0.008, (0.04 + Math.random() * 0.06) * ESCALA);
      tejas.push(geo);
      const m = new Mesh(geo, [TEJA.canto, TEJA.canto, tinte, TEJA.cara, TEJA.canto, TEJA.canto]);
      m.position.copy(p);
      m.lookAt(p.clone().add(nm));
      m.rotateX(Math.PI / 2);
      scene.add(m);
      const fuera = Math.hypot(nm.x, nm.z) || 1;
      const fuerza = 0.012 + Math.random() * 0.01;
      sueltos.push({ m, v: new Vector3((nm.x / fuera) * fuerza, 0.02 + Math.random() * 0.02, (nm.z / fuera) * fuerza), w: [(Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.25], alto: 0.008 });
    }
    for (let i = 0; i < 30; i += 1) {
      const m = new Mesh(moneda, [ORO_CANTO, ORO, ORO]);
      m.position.set(c.x + (Math.random() - 0.5) * 0.2, c.y, c.z + (Math.random() - 0.5) * 0.15);
      scene.add(m);
      const a = Math.random() * Math.PI * 2;
      const fuerza = 0.008 + Math.random() * 0.014;
      sueltos.push({ m, v: new Vector3(Math.cos(a) * fuerza, 0.03 + Math.random() * 0.025, Math.sin(a) * fuerza), w: [(Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5], alto: 0.006, plano: true });
    }
    animar();
  }

  return {
    mesh,
    grupo,
    llenar,
    /** El centro del cerdito y el punto de encima, en el mundo (para la cámara y su cartelito). */
    centro: () => enMundo(centroCuerpo()),
    arriba: () => enMundo(new Vector3(0, 0.5, 0)),
    /** Desde dónde mirarla de cerca: delante, del lado de `desde` (tu sillón), un poco por encima, con la hucha arriba del centro. */
    vista(desde) {
      const c = enMundo(centroCuerpo());
      const hacia = new Vector3(desde.x - c.x, 0, desde.z - c.z);
      if (hacia.lengthSq() < 1e-6) hacia.set(0, 0, 1);
      hacia.normalize();
      const pos = c.clone().addScaledVector(hacia, 1.55);
      pos.y = c.y + 0.42;
      return { pos, target: c.clone().add(new Vector3(0, -0.34, 0)) };
    },
    /** Echa `n` Libocoins: caen unas cuantas monedas (de una a seis) y el montón de dentro sube hasta `llenadoNuevo`. */
    async echar(n, llenadoNuevo) {
      const cuantas = Math.max(1, Math.min(6, Math.round(n / 15)));
      sonar('echa');
      await Promise.all(Array.from({ length: cuantas }, (_, k) => caer(k, cuantas)));
      await llenar(llenadoNuevo, true);
      sonar('asienta');
    },
    /** Un golpecito de la hucha llena: tiembla un poco más cada vez (`k`, de 1 a 3). */
    golpe(k) {
      sonar('golpe', k);
      temblor = Math.min(3, k);
      meneo = { t: performance.now(), f: 0.5 + k * 0.25 };
      if (reduced()) temblor = 0;
      animar();
    },
    calmar() {
      temblor = 0;
      cerdo.rotation.z = 0;
      cerdo.position.x = 0;
      invalidate();
    },
    /** Se rompe: salta en pedazos con su lluvia de monedas; se recogen y, con `hayOtra`, baja una hucha nueva, vacía. */
    async romper(hayOtra = true) {
      temblor = reduced() ? 0 : 3;
      animar();
      await espera(500);
      temblor = 0;
      cerdo.rotation.z = 0;
      cerdo.position.x = 0;
      sonar('rompe');
      mesh.visible = false;
      invalidate();
      if (!reduced()) {
        saltar();
        setTimeout(() => sonar('lluvia'), 280);
        await espera(2100);
        const idos = sueltos.splice(0);
        await anim(450, (t) => idos.forEach((p) => p.m.scale.setScalar(Math.max(0.01, 1 - t))));
        for (const p of idos) scene.remove(p.m);
        tejas.splice(0).forEach((g) => g.dispose());
      }
      if (!hayOtra) return;
      llenar(0);
      mesh.visible = true;
      sonar('nueva');
      await anim(560, (t) => {
        const e = 1 - (1 - t) * (1 - t);
        cerdo.position.y = (1 - e) * 0.8;
        cerdo.scale.setScalar(ESCALA * (0.6 + 0.4 * e));
      });
      cerdo.position.y = 0;
      cerdo.scale.setScalar(ESCALA);
      meneo = { t: performance.now(), f: 0.8 };
      animar();
    },
    destroy() {
      cancelAnimationFrame(raf);
      for (const a of anims) a.resolve();
      anims.clear();
      for (const p of sueltos) scene.remove(p.m);
      scene.remove(grupo);
      mesh.geometry.dispose();
      moneda.dispose();
      tejas.forEach((g) => g.dispose());
      [ORO, ORO_CANTO, ORO_ABAJO, VIDRIO, ...Object.values(TEJA)].forEach((m) => m.dispose());
      dentroGeo.dispose();
      dentro.dispose();
      cristal.children.forEach((m) => m.geometry.dispose());
    },
  };
}
