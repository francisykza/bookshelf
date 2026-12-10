// 1.173 · Decorar en 3D (Francisco, 29-11-2026: «cuando le das a decorar te abre la versión antigua de app», la isométrica, «y
// confunde»): lo que el editor de piso.js necesita de la habitación 3D vista desde arriba (interior3d.js con `arriba`). Qué
// mueble hay bajo el dedo, en qué punto del suelo o de la pared cae, dónde se ve cada mueble en la pantalla, y lo que ha
// cambiado desde que se montó la escena: lo de verdad se esconde y una copia exacta de sus piezas se pone donde está ahora,
// girada como esté (en la mano, un poco levantada). Lo nuevo de la balda, con la pieza del catálogo. Lo elegido lleva su
// contorno: ámbar si cabe y rojo si no. Todo en px del contenedor. Nada de esto cambia el piso: eso lo hace piso.js.
// 1.174 (Francisco: «más dinámico»): la copia no salta, va hacia donde está ahora (sigue al dedo con un poco de retraso, sube al
// cogerla, cae con un rebote al soltarla y se gira de un cuarto de vuelta en vez de aparecer girada); y en la mano lleva debajo
// su huella en el suelo, ámbar o roja, donde caería.
import { Box3, Box3Helper, BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Plane, PlaneGeometry, Raycaster, Vector2, Vector3 } from 'three';
import { catalogItem } from '../edificio/catalog';
import { heightOf, medidas, rectOf } from '../edificio/room';
import { isRetirado } from '../edificio/retirados';

const AMBAR = new Color('#f2c14e');
const ROJO = new Color('#e0503c');
/** Lo que se levanta el mueble en la mano (y se despega de la pared lo de pared). */
const SUBE = 0.12;
/** Un toque que cae justo al lado de un mueble lo sigue eligiendo (px). */
const DEDO = 10;
/** 1.174 · Cómo va la copia hacia su sitio: `w`, lo rápido (rad/s); `amort`, 1 sin pasarse y menos, con rebote. */
const SIGUE = { w: 26, amort: 0.85 };
const CAE = { w: 24, amort: 0.3 };
const reducido = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Dónde está el centro de un mueble en el mundo (x, altura, profundidad) y hacia dónde mira (cuartos de vuelta). */
function centroDe(room, item) {
  const ROOM = medidas(room);
  const cat = catalogItem(item.id);
  if (cat.capa === 'pared') {
    const s = item.a + cat.w / 2;
    // 1.175 · Las cuatro paredes: mirando hacia dentro, a un cuarto de vuelta cada una
    if (item.pared === 'izq') return { p: new Vector3(0, 0, s), giro: -1 };
    if (item.pared === 'der') return { p: new Vector3(ROOM.w, 0, s), giro: 1 };
    if (item.pared === 'frente') return { p: new Vector3(s, 0, ROOM.d), giro: 2 };
    return { p: new Vector3(s, 0, 0), giro: 0 };
  }
  const r = rectOf(item);
  return { p: new Vector3((r.x0 + r.x1) / 2, heightOf(room, item), (r.y0 + r.y1) / 2), giro: item.rot ?? 0 };
}

/** 1.175 · Hacia dentro de la habitación desde cada pared. */
const HACIA_DENTRO = { fondo: new Vector3(0, 0, 1), izq: new Vector3(1, 0, 0), der: new Vector3(-1, 0, 0), frente: new Vector3(0, 0, -1) };
/** Cada pared: su plano (normal, constante) y por dónde se cuenta a lo largo de ella. */
/** 1.197 · Con las medidas del piso (con obras, más grande). */
const planosDe = (ROOM) => [
  { pared: 'fondo', n: new Vector3(0, 0, 1), c: 0, s: (p) => p.x, largo: ROOM.w },
  { pared: 'izq', n: new Vector3(1, 0, 0), c: 0, s: (p) => p.z, largo: ROOM.d },
  { pared: 'der', n: new Vector3(1, 0, 0), c: -ROOM.w, s: (p) => p.z, largo: ROOM.d },
  { pared: 'frente', n: new Vector3(0, 0, 1), c: -ROOM.d, s: (p) => p.x, largo: ROOM.w },
];

/**
 * `scene`, `camera`, `container`; `room` (el piso con que se montó la escena); `shelf` (la estantería principal, de la que
 * son los libros); `floor` (la malla del suelo); `geometria(item, cat)` (la del catálogo, compartida) y `materialesDe(item,
 * cat)` (los suyos, como en la escena); `own(kind, x)`; `invalidate()`; `aim()`.
 */
export function crearDecor({ scene, camera, container, room, shelf, floor, geometria, materialesDe, repintar = () => false, origenPared = null, cortadas = () => ({}), own, invalidate, aim }) {
  const ray = new Raycaster();
  // 1.197 · Las medidas del piso, con sus obras (no cambian mientras se decora: una obra vuelve a montar la escena)
  const ROOM = medidas(room);
  const PLANOS = planosDe(ROOM);
  const madera = own('materials', new MeshLambertMaterial({ color: new Color('#8a5a3a') }));
  const cajasSimples = new Map();

  // De quién es cada cosa de la escena: lo que lleva su uid, los libros de la estantería y, lo demás pequeño (sombras, el
  // tablero pintado de una mesa, el libro de la mesa), del mueble sobre el que está (el más pequeño, a su altura)
  const piezas = new Map(); // uid → [Mesh | Sprite]
  const dueno = new Map(); // Mesh → uid
  const cajas = room.items.filter((i) => catalogItem(i.id) && catalogItem(i.id).capa !== 'pared').map((i) => ({ uid: i.uid, r: rectOf(i), z: heightOf(room, i) }));
  const bb = new Box3();
  const c = new Vector3();
  const s = new Vector3();
  const deQuien = (o) => {
    for (let p = o; p; p = p.parent) {
      if (p.userData?.uid != null) return p.userData.uid;
      if (p.userData?.id === 'estanteria' && shelf) return shelf.uid;
    }
    return null;
  };
  scene.traverse((o) => {
    if (!(o.isMesh || o.isSprite) || o === floor) return;
    let uid = deQuien(o);
    if (uid == null) {
      bb.setFromObject(o);
      if (bb.isEmpty()) return;
      bb.getCenter(c);
      bb.getSize(s);
      // Paredes, suelo y lo que se ve por la ventana no son de nadie
      if (s.x > 3.2 || s.z > 3.2 || s.y > 3.2) return;
      let mejor = null;
      for (const k of cajas) {
        if (c.x < k.r.x0 - 0.05 || c.x > k.r.x1 + 0.05 || c.z < k.r.y0 - 0.05 || c.z > k.r.y1 + 0.05 || c.y < k.z - 0.3) continue;
        const area = (k.r.x1 - k.r.x0) * (k.r.y1 - k.r.y0);
        if (!mejor || area < mejor.area) mejor = { uid: k.uid, area };
      }
      uid = mejor?.uid ?? null;
    }
    if (uid == null) return;
    if (!piezas.has(uid)) piezas.set(uid, []);
    piezas.get(uid).push(o);
    if (o.isMesh) dueno.set(o, uid);
  });
  const original = new Map(room.items.map((i) => [i.uid, i]));

  const rect = () => container.getBoundingClientRect();
  function rayo(x, y) {
    const r = rect();
    aim();
    camera.updateMatrixWorld();
    ray.setFromCamera(new Vector2((x / r.width) * 2 - 1, -(y / r.height) * 2 + 1), camera);
    return ray.ray;
  }
  const enPlano = (normal, constante, x, y) => rayo(x, y).intersectPlane(new Plane(normal, constante), new Vector3());

  let ocultos = new Set();
  const fantasmas = new Map(); // uid → [Object3D] (su copia, donde está ahora)
  const contornos = [];
  // 1.174 · Cada copia, de camino a su sitio: { objetos, objetivo, giro, nuevo, colocar(off, offG), off, vel, offG, velG }
  const registros = new Map();
  let elegidosAhora = [];
  let anim = 0;
  let antesT = 0;
  // La huella en el suelo de lo que va en la mano
  const huella = new Mesh(
    own('geometries', new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
    own('materials', new MeshBasicMaterial({ color: AMBAR, transparent: true, opacity: 0.4, depthWrite: false })),
  );
  huella.visible = false;
  huella.userData.decor = true;
  huella.renderOrder = 5;
  scene.add(huella);
  // 1.241 · La cuadrícula del suelo (el botón «Cuadrícula» del carril de Decorar): una línea por celda, apagada hasta pedirla
  const lineas = [];
  for (let x = 0; x <= ROOM.w; x += 1) lineas.push(x, 0.02, 0, x, 0.02, ROOM.d);
  for (let y = 0; y <= ROOM.d; y += 1) lineas.push(0, 0.02, y, ROOM.w, 0.02, y);
  const geoRejilla = own('geometries', new BufferGeometry());
  geoRejilla.setAttribute('position', new Float32BufferAttribute(lineas, 3));
  const rejilla = new LineSegments(geoRejilla, own('materials', new LineBasicMaterial({ color: new Color('#f5cf82'), transparent: true, opacity: 0.55, depthWrite: false })));
  rejilla.visible = false;
  rejilla.userData.decor = true;
  rejilla.renderOrder = 4;
  scene.add(rejilla);

  function esconder(uids) {
    const nuevos = new Set(uids);
    // Lo de una pared quitada (interior3d.js, `cortar`) sigue sin verse: se anota cómo quedará al volver
    for (const uid of new Set([...ocultos, ...nuevos]))
      for (const o of piezas.get(uid) ?? []) {
        if (o.userData.cortada) o.userData.antes = !nuevos.has(uid);
        else o.visible = !nuevos.has(uid);
      }
    ocultos = nuevos;
  }
  function limpiar() {
    for (const lista of fantasmas.values()) for (const o of lista) o.removeFromParent();
    fantasmas.clear();
    registros.clear();
    for (const h of contornos.splice(0)) {
      h.removeFromParent();
      h.geometry.dispose();
      h.material.dispose();
    }
  }
  function contorno(box, color) {
    const h = new Box3Helper(box.clone().expandByScalar(0.04), color);
    h.material.depthTest = false;
    h.material.transparent = true;
    h.renderOrder = 10;
    scene.add(h);
    contornos.push(h);
  }
  /** El volumen del mundo que ocupan unos muebles: su copia, si la tienen, o lo de verdad. */
  function caja(uids) {
    const b = new Box3();
    for (const uid of uids) {
      if (fantasmas.has(uid)) for (const o of fantasmas.get(uid)) b.expandByObject(o);
      else for (const o of piezas.get(uid) ?? []) if (o.isMesh && o.visible !== false) b.expandByObject(o);
    }
    return b;
  }
  function project(x, y, z = 0) {
    aim();
    camera.updateMatrixWorld();
    const q = new Vector3(x, z, y).project(camera);
    const r = rect();
    return { sx: ((q.x + 1) / 2) * r.width, sy: ((1 - q.y) / 2) * r.height };
  }
  function golpe(x, y, fuera) {
    rayo(x, y);
    const objetos = [...dueno.keys()].filter((o) => o.visible && !fuera.has(dueno.get(o)));
    for (const [uid, lista] of fantasmas) if (!fuera.has(uid)) objetos.push(...lista.filter((o) => o.isMesh));
    const hit = ray.intersectObjects(objetos, false)[0];
    return hit ? { uid: hit.object.userData.fantasma ?? dueno.get(hit.object) ?? 0, point: hit.point } : null;
  }
  const pickExacto = (x, y, fuera) => golpe(x, y, fuera)?.uid ?? 0;

  /**
   * La copia de un mueble que ya estaba: sus mismas piezas, llevadas de donde estaban a donde está ahora. `colocar(off, offG)`
   * la pone apartada `off` (mundo) y girada `offG` cuartos de vuelta de más: lo que le falta para llegar.
   */
  function copiaDe(uid, item, ahora, lift) {
    const antes = centroDe(room, original.get(uid));
    const luego = centroDe(ahora, item);
    // Lo de pared, despegado de su pared; lo demás, levantado
    const objetivo = luego.p.clone();
    if (catalogItem(item.id).capa !== 'pared') objetivo.y += lift;
    else objetivo.addScaledVector(HACIA_DENTRO[item.pared] ?? HACIA_DENTRO.fondo, lift);
    const giro = luego.giro - antes.giro;
    const objetos = [];
    const bases = [];
    // 1.175 · Con otro color, ya con él
    const viejo = original.get(uid);
    const otroColor = viejo.tono !== item.tono || (viejo.acabado ?? null) !== (item.acabado ?? null);
    for (const o of piezas.get(uid) ?? []) {
      o.updateWorldMatrix(true, false);
      const copia = o.clone(false);
      copia.matrixAutoUpdate = false;
      copia.visible = true;
      copia.userData = { ...copia.userData, fantasma: uid };
      if (otroColor) repintar(copia, item);
      scene.add(copia);
      objetos.push(copia);
      bases.push(o.matrixWorld.clone());
    }
    const m = new Matrix4();
    const r = new Matrix4();
    const t = new Matrix4().makeTranslation(-antes.p.x, -antes.p.y, -antes.p.z);
    const colocar = (off, offG) => {
      m.makeTranslation(objetivo.x + off.x, objetivo.y + off.y, objetivo.z + off.z)
        .multiply(r.makeRotationY((-(giro + offG) * Math.PI) / 2))
        .multiply(t);
      objetos.forEach((o, i) => {
        o.matrix.multiplyMatrices(m, bases[i]);
        o.matrixWorldNeedsUpdate = true;
      });
    };
    return { objetos, objetivo, giro: luego.giro, nuevo: false, colocar, desde: { pos: antes.p.clone(), giro: antes.giro } };
  }
  /** Lo nuevo (de la balda): la pieza del catálogo con sus materiales; si no la tiene (mesas y piezas propias), su caja. */
  function nuevo(item, ahora, lift) {
    const cat = catalogItem(item.id);
    const g = geometria(item, cat);
    let mesh;
    if (g.attributes.position.count) mesh = new Mesh(g, materialesDe(item, cat));
    else {
      const r = rectOf(item);
      const alto = cat.sup ?? 1;
      const key = `${r.x1 - r.x0}|${r.y1 - r.y0}|${alto}`;
      if (!cajasSimples.has(key)) cajasSimples.set(key, own('geometries', new BoxGeometry(r.x1 - r.x0, alto, r.y1 - r.y0).translate((r.x1 - r.x0) / 2, alto / 2, (r.y1 - r.y0) / 2)));
      mesh = new Mesh(cajasSimples.get(key), madera);
    }
    const objetivo = cat.capa === 'pared' ? (origenPared?.(item) ?? new Vector3(item.a, 0, 0)).addScaledVector(HACIA_DENTRO[item.pared] ?? HACIA_DENTRO.fondo, lift) : new Vector3(item.x, heightOf(ahora, item) + lift, item.y);
    mesh.userData = { fantasma: item.uid };
    scene.add(mesh);
    const colocar = (off) => mesh.position.copy(objetivo).add(off);
    return { objetos: [mesh], objetivo, giro: item.rot ?? 0, nuevo: true, colocar, desde: null };
  }

  /** 1.174 · Un paso de cada copia hacia su sitio (muelles: siguen sin pasarse y caen con rebote). Si alguna sigue en camino, true. */
  function muelle(rec, dt) {
    const k = SIGUE.w * SIGUE.w;
    const c = 2 * SIGUE.amort * SIGUE.w;
    const ky = CAE.w * CAE.w;
    const cy = 2 * CAE.amort * CAE.w;
    rec.vel.x += (-k * rec.off.x - c * rec.vel.x) * dt;
    rec.vel.y += (-ky * rec.off.y - cy * rec.vel.y) * dt;
    rec.vel.z += (-k * rec.off.z - c * rec.vel.z) * dt;
    rec.off.addScaledVector(rec.vel, dt);
    rec.velG += (-k * rec.offG - c * rec.velG) * dt;
    rec.offG += rec.velG * dt;
    if (rec.off.lengthSq() > 1e-6 || rec.vel.lengthSq() > 1e-4 || Math.abs(rec.offG) > 1e-3 || Math.abs(rec.velG) > 1e-2) return true;
    rec.off.set(0, 0, 0);
    rec.vel.set(0, 0, 0);
    rec.offG = 0;
    rec.velG = 0;
    return false;
  }
  function paso(now) {
    anim = 0;
    const dt = Math.min(0.034, antesT ? (now - antesT) / 1000 : 1 / 60);
    antesT = now;
    let vivo = false;
    for (const rec of registros.values()) {
      // Dos medios pasos: el muelle no se embala aunque un cuadro tarde
      const a = muelle(rec, dt / 2);
      const b = muelle(rec, dt / 2);
      vivo ||= a || b;
      rec.colocar(rec.off, rec.offG);
    }
    if (contornos[0] && elegidosAhora.length) contornos[0].box.copy(caja(elegidosAhora)).expandByScalar(0.04);
    invalidate();
    if (vivo) anim = requestAnimationFrame(paso);
    else antesT = 0;
  }

  return {
    /** El mueble bajo el dedo (su uid) o 0; `fuera`: uids que no cuentan (lo de delante de una pila, ya visto). */
    pick(x, y, fuera = []) {
      const no = new Set(fuera);
      for (const [dx, dy] of [
        [0, 0],
        [DEDO, 0],
        [-DEDO, 0],
        [0, DEDO],
        [0, -DEDO],
      ]) {
        const uid = pickExacto(x + dx, y + dy, no);
        if (uid) return uid;
      }
      return 0;
    },
    /** Dónde toca el dedo a `uid` (en celdas y su altura: { x, y, h }) o null si ahí no se ve. */
    puntoEn(x, y, uid) {
      const g = golpe(x, y, new Set());
      return g && g.uid === uid ? { x: g.point.x, y: g.point.z, h: g.point.y } : null;
    },
    /** El punto del suelo (o de un plano a la altura `h`) bajo el dedo, en celdas del piso: { x, y }. */
    groundAt(x, y, h = 0) {
      const p = enPlano(new Vector3(0, 1, 0), -h, x, y);
      return p ? { x: p.x, y: p.z } : { x: ROOM.w / 2, y: ROOM.d / 2 };
    },
    /** La pared bajo el dedo: { pared, s } (s, a lo largo de ella). Apuntando al suelo junto a una pared, esa pared. */
    wallAt(x, y) {
      // 1.175 · De las cuatro, las que se ven (las quitadas, no)
      const quitadas = cortadas();
      const visibles = PLANOS.filter((p) => !quitadas[p.pared]);
      const opciones = [];
      for (const p of visibles) {
        const punto = enPlano(p.n, p.c, x, y);
        if (!punto) continue;
        const s = p.s(punto);
        if (s >= -0.5 && s <= p.largo + 0.5 && punto.y >= 0 && punto.y <= ROOM.wallH + 0.6) opciones.push({ pared: p.pared, s, d: ray.ray.origin.distanceTo(punto), largo: p.largo });
      }
      if (!opciones.length) {
        // En el suelo: la pared más cercana de las que se ven
        const g = this.groundAt(x, y);
        const lejos = { fondo: g.y, izq: g.x, der: ROOM.w - g.x, frente: ROOM.d - g.y };
        for (const p of visibles.length ? visibles : PLANOS) opciones.push({ pared: p.pared, s: p.pared === 'fondo' || p.pared === 'frente' ? g.x : g.y, d: lejos[p.pared], largo: p.largo });
      }
      opciones.sort((a, b) => a.d - b.d);
      const w = opciones[0];
      return { pared: w.pared, s: Math.max(0, Math.min(w.largo, w.s)) };
    },
    /** Dónde cae un punto del piso (x, y en celdas; z, la altura) en la pantalla: { sx, sy }. */
    project,
    /** El rectángulo de la pantalla que ocupan unos muebles: { x0, y0, x1, y1 } o null. */
    boxOf(uids) {
      const b = caja(uids);
      if (b.isEmpty()) return null;
      const out = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
      for (const x of [b.min.x, b.max.x])
        for (const y of [b.min.y, b.max.y])
          for (const z of [b.min.z, b.max.z]) {
            const p = project(x, z, y);
            out.x0 = Math.min(out.x0, p.sx);
            out.y0 = Math.min(out.y0, p.sy);
            out.x1 = Math.max(out.x1, p.sx);
            out.y1 = Math.max(out.y1, p.sy);
          }
      return out;
    },
    /**
     * El dibujo de ahora. `cambiados`: los muebles (de `room`) que no están como en la escena, ya donde están ahora (se esconden
     * y se pone su copia); `quitados`: uids que ya no están; `enMano`: si van en la mano (levantados); `ok`: si caben (si no,
     * el contorno en rojo); `elegidos`: uids con el contorno (el mueble elegido y lo que lleva encima).
     */
    pintar({ room: ahora = room, cambiados = [], quitados = [], enMano = false, ok = true, elegidos = [] } = {}) {
      // Dónde se veía cada copia (para que la de ahora salga de ahí y no salte)
      const previos = new Map([...registros].map(([uid, r]) => [uid, { pos: r.objetivo.clone().add(r.off), giro: r.giro + r.offG, vel: r.vel.clone(), velG: r.velG, nuevo: r.nuevo }]));
      limpiar();
      esconder([...quitados, ...cambiados.map((i) => i.uid)]);
      const lift = enMano ? SUBE : 0;
      const quieto = reducido();
      for (const item of cambiados) {
        // Lo retirado no se dibuja en 3D (retirados.js): tampoco su copia
        if (!catalogItem(item.id) || isRetirado(item.id)) continue;
        const rec = original.has(item.uid) && piezas.has(item.uid) ? copiaDe(item.uid, item, ahora, lift) : nuevo(item, ahora, lift);
        Object.assign(rec, { off: new Vector3(), vel: new Vector3(), offG: 0, velG: 0 });
        // Sale de donde se veía: su copia de antes o, la primera vez, el mueble de verdad
        const p = previos.get(item.uid) ?? (rec.desde && { ...rec.desde, vel: new Vector3(), velG: 0, nuevo: false });
        if (p && !quieto && p.nuevo === rec.nuevo) {
          rec.off.copy(p.pos).sub(rec.objetivo);
          // Muy lejos (otra pared, de la balda al otro lado) no se recorre: aparece
          if (rec.off.length() > 4) rec.off.set(0, 0, 0);
          else rec.vel.copy(p.vel);
          if (!rec.nuevo) {
            rec.offG = ((((p.giro - rec.giro) % 4) + 6) % 4) - 2;
            rec.velG = p.velG;
          }
        }
        rec.colocar(rec.off, rec.offG);
        fantasmas.set(item.uid, rec.objetos);
        registros.set(item.uid, rec);
      }
      elegidosAhora = elegidos;
      if (elegidos.length) {
        const b = caja(elegidos);
        if (!b.isEmpty()) contorno(b, ok ? AMBAR : ROJO);
      }
      // La huella de lo que va en la mano, en el suelo (o sobre lo que vaya a quedar), donde caería
      const enLaMano = enMano && ahora.items.find((i) => i.uid === elegidos[0]);
      huella.visible = Boolean(enLaMano) && catalogItem(enLaMano.id)?.capa !== 'pared';
      if (huella.visible) {
        const r = rectOf(enLaMano);
        huella.scale.set(r.x1 - r.x0, 1, r.y1 - r.y0);
        huella.position.set((r.x0 + r.x1) / 2, heightOf(ahora, enLaMano) + 0.03, (r.y0 + r.y1) / 2);
        huella.material.color.copy(ok ? AMBAR : ROJO);
      }
      if (!anim && [...registros.values()].some((r) => r.off.lengthSq() || r.offG || r.vel.lengthSq())) anim = requestAnimationFrame(paso);
      invalidate();
    },
    /** 1.174 · Dónde está el centro de un mueble del piso `ahora`: { x, y } en celdas (lo de pared, un poco por delante). */
    centro(ahora, uid) {
      const item = ahora.items.find((i) => i.uid === uid);
      if (!item || !catalogItem(item.id)) return null;
      const { p } = centroDe(ahora, item);
      if (catalogItem(item.id).capa !== 'pared') return { x: p.x, y: p.z };
      const dentro = HACIA_DENTRO[item.pared] ?? HACIA_DENTRO.fondo;
      return { x: p.x + dentro.x * 0.8, y: p.z + dentro.z * 0.8 };
    },
    /** 1.241 · Enseña o esconde la cuadrícula del suelo. */
    cuadricula(on) {
      rejilla.visible = Boolean(on);
      invalidate();
    },
    /** Para las pruebas: si alguna copia sigue de camino a su sitio. */
    moviendo: () => Boolean(anim),
    /** Los uids que tienen algo en la escena (para las pruebas). */
    uids: () => [...piezas.keys()],
    destroy() {
      cancelAnimationFrame(anim);
      anim = 0;
      limpiar();
      huella.removeFromParent();
      rejilla.removeFromParent();
    },
  };
}
