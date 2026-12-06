// 1.210 · Tu huertecito en la terracita (docs/qa/huertecito.md; huerto.js; HuertoEscena.jsx). Francisco, 5-12-2026, eligió «La
// terracita», «Riego y sol», «Cosecha diaria» y «Hasta 20 al día». Como la hucha y el calendario, todo pasa en la escena de tu casa:
// la jardinera va a caballo sobre la barandilla de delante (huertoForma.js), con sus seis macetas, y de cerca la cámara se pone
// delante de la maceta que cuidas. Regar es el minijuego: la regadera de latón baja, se inclina mientras mantienes el dedo, el
// agua cae y la tierra se oscurece; si te pasas, el agua rebosa por la balda. Sembrar: el sobre se sacude y caen las semillas.
// Crecer: la planta nueva brota con un saltito. Recoger: el fruto se va y saltan los Libocoins, que caen rodando por la terracita.
// Solo la usa interior3d.js. Coordenadas de Three (x, y arriba, z); las cajas van en las de la app y las pasa `geometryOf`. Con
// movimiento reducido, todo es directo.
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { MACETAS, RIEGO } from '../edificio/huerto';
import { AGUA, BALDA, BOCA_REGADERA, COLOR_FRUTO, MACETA, SUELO_MACETA, cajasJardinera, cajasMaceta, cajasPerfecta, cajasPlanta, cajasRegadera, cajasSobre, xDeMaceta } from './huertoForma';
import { sonarHucha } from './huchaSfx';

const REGADERA_ESCALA = 0.62;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * `terraza`: el suelo de la terracita en la escena ({ x0, z0, w, d }). Devuelve { partes, grupo, pintar(huerto, cambio), centro(),
 * arriba(), vista(k), tocar(ray), maceta(k), verter(si), agua(f), sembrar(k, planta), recoger(k, cuantas), arrancar(k, semillas, fruto),
 * destroy() }.
 */
export function crearHuerto({ scene, terraza, geometryOf, mats, color, tinted, invalidate, reduced = () => false, sonar = sonarHucha }) {
  const ox = terraza.x0;
  const oz = terraza.z0 + terraza.d;
  const grupo = new Group();
  grupo.position.set(ox, 0, oz);
  scene.add(grupo);
  const propios = { geos: [], mats: [] };
  const mat = (rgb, extra = {}) => {
    const m = tinted(new MeshBasicMaterial({ color: color(rgb), ...extra }));
    propios.mats.push(m);
    return m;
  };

  const jardinera = new Mesh(geometryOf(cajasJardinera(terraza.w)), mats);
  propios.geos.push(jardinera.geometry);
  jardinera.userData = { id: 'huerto', maceta: null };
  grupo.add(jardinera);
  const partes = [jardinera];

  // Cada maceta: su grupo (en su sitio de la balda), la maceta con su tierra y la planta encima, que se rehacen al cambiar
  const sueloZ = BALDA.z + BALDA.grueso;
  const centroY = 0.06;
  const macetas = Array.from({ length: MACETAS }, (_, i) => {
    const g = new Group();
    // Mirando hacia fuera, la primera a la izquierda (como en la fila de la hoja)
    g.position.set(terraza.w - xDeMaceta(i + 1), sueloZ, centroY);
    grupo.add(g);
    const planta = new Group();
    planta.position.y = SUELO_MACETA;
    g.add(planta);
    // La tierra que se moja mientras riegas: un disco oscuro encima, que se va tiñendo
    const mojado = new Mesh(new CylinderGeometry(MACETA.r1 - 0.025, MACETA.r1 - 0.025, 0.004, 18), mat([40, 28, 22], { transparent: true, opacity: 0, depthWrite: false }));
    propios.geos.push(mojado.geometry);
    mojado.position.y = SUELO_MACETA + 0.004;
    mojado.visible = false;
    g.add(mojado);
    return { g, planta, mojado, maceta: null, plantaMesh: null, clave: '', clavePlanta: '' };
  });
  const quitar = (padre, mesh) => {
    if (!mesh) return;
    padre.remove(mesh);
    mesh.geometry.dispose();
    const i = partes.indexOf(mesh);
    if (i >= 0) partes.splice(i, 1);
  };

  let estado = null;
  /** Rehace lo que ha cambiado de la maceta `i` ({ planta, fase, regada, recogida, … }). */
  function ponerMaceta(i, m) {
    const s = macetas[i];
    const data = { id: 'huerto', maceta: i + 1 };
    const clave = m?.regada ? 'humeda' : 'seca';
    if (clave !== s.clave) {
      quitar(s.g, s.maceta);
      s.maceta = new Mesh(geometryOf(cajasMaceta(i + 1, { humeda: Boolean(m?.regada) })), mats);
      s.maceta.userData = data;
      s.g.add(s.maceta);
      partes.push(s.maceta);
      s.clave = clave;
    }
    // 1.212 · La perfecta, con su aro de latón y sus chispitas doradas
    const clavePlanta = m?.planta ? `${m.planta}:${m.fase}:${m.recogida ? 1 : 0}:${m.perfecta ? 1 : 0}` : '';
    if (clavePlanta !== s.clavePlanta) {
      quitar(s.planta, s.plantaMesh);
      s.plantaMesh = null;
      const cajas = [...cajasPlanta(m), ...(m?.planta && m.perfecta ? cajasPerfecta() : [])];
      if (cajas.length) {
        s.plantaMesh = new Mesh(geometryOf(cajas), mats);
        s.plantaMesh.userData = data;
        s.planta.add(s.plantaMesh);
        partes.push(s.plantaMesh);
      }
      s.clavePlanta = clavePlanta;
      return true;
    }
    return false;
  }

  // ── Lo que se mueve: un bucle propio, solo mientras hay algo que mover ──
  let anim = 0;
  let destruido = false;
  const tareas = new Set();
  function paso(t) {
    anim = 0;
    if (destruido) return;
    for (const f of [...tareas]) if (f(t) === false) tareas.delete(f);
    invalidate();
    if (tareas.size) anim = requestAnimationFrame(paso);
  }
  const mover = (f) => {
    tareas.add(f);
    if (!anim && !destruido) anim = requestAnimationFrame(paso);
  };
  /** Una animación de `ms`: `f(k)` con k de 0 a 1. */
  const durante = (ms, f) =>
    new Promise((resolve) => {
      const t0 = performance.now();
      mover((t) => {
        const k = Math.min(1, (t - t0) / ms);
        f(k);
        if (k >= 1) {
          resolve();
          return false;
        }
        return true;
      });
    });
  /** La planta de la maceta `i` brota: crece desde más pequeña con un saltito. */
  function brotar(i) {
    const p = macetas[i].planta;
    if (reduced()) return;
    durante(520, (k) => {
      const e = k < 0.6 ? 0.55 + (k / 0.6) * 0.55 : 1.1 - ((k - 0.6) / 0.4) * 0.1;
      p.scale.set(1, e, 1).multiplyScalar(k < 0.6 ? 0.85 + k * 0.25 : 1);
      if (k >= 1) p.scale.set(1, 1, 1);
    });
  }

  // La regadera (aparece al regar) y sus gotas
  const regadera = new Group();
  const regaderaMesh = new Mesh(geometryOf(cajasRegadera()), mats);
  propios.geos.push(regaderaMesh.geometry);
  regaderaMesh.scale.setScalar(REGADERA_ESCALA);
  regadera.add(regaderaMesh);
  regadera.visible = false;
  grupo.add(regadera);
  const gotaGeo = new BoxGeometry(0.018, 0.05, 0.018);
  propios.geos.push(gotaGeo);
  const aguaMat = mat(AGUA);
  const gotas = Array.from({ length: 16 }, () => {
    const m = new Mesh(gotaGeo, aguaMat);
    m.visible = false;
    grupo.add(m);
    return { m, t: Math.random() };
  });
  // El agua que rebosa por la balda cuando te pasas
  const charco = new Mesh(new BoxGeometry(0.42, 0.006, 0.3), mat(AGUA, { transparent: true, opacity: 0, depthWrite: false }));
  propios.geos.push(charco.geometry);
  charco.visible = false;
  grupo.add(charco);
  let regando = null;

  const boca = () => {
    const [bx, by, bz] = BOCA_REGADERA;
    return regaderaMesh.localToWorld(new Vector3(bx, bz, by)).sub(grupo.position);
  };

  /** Coloca la regadera a la derecha de la maceta `i`, inclinada `ang` (0, de pie). */
  function ponerRegadera(i, ang) {
    const s = macetas[i].g.position;
    regadera.position.set(s.x + 0.47, s.y + SUELO_MACETA + 0.24, s.z - 0.05);
    regadera.rotation.z = ang;
  }

  // Las monedas y los frutos que saltan al recoger
  const monedaGeo = new CylinderGeometry(0.045, 0.045, 0.012, 12);
  const frutoGeo = new BoxGeometry(0.06, 0.06, 0.06);
  propios.geos.push(monedaGeo, frutoGeo);
  const oro = mat([224, 170, 62]);
  const oroCanto = mat([168, 122, 42]);
  const frutoMat = Object.fromEntries(Object.entries(COLOR_FRUTO).map(([id, c]) => [id, mat(c)]));
  const semillaMat = mat([236, 220, 170]);
  const sueltas = [];
  // 1.213 · `semillas`: además, las semillas que vuelven al cosechar entera (granitos claros)
  function saltar(desde, cuantas, fruto, semillas = 0) {
    for (let n = 0; n < cuantas + semillas; n += 1) {
      const esSemilla = n >= cuantas;
      const esFruto = !esSemilla && Boolean(frutoMat[fruto]) && n < 3;
      const m = esSemilla ? new Mesh(frutoGeo, semillaMat) : esFruto ? new Mesh(frutoGeo, frutoMat[fruto]) : new Mesh(monedaGeo, [oroCanto, oro, oro]);
      if (esSemilla) m.scale.set(0.55, 0.35, 0.55);
      m.position.copy(desde);
      m.rotation.set(Math.PI / 2, Math.random() * Math.PI, 0);
      grupo.add(m);
      // Hacia la terracita (-z), abriéndose a los lados
      const v = new Vector3((Math.random() - 0.5) * 0.03, 0.03 + Math.random() * 0.025, -(0.008 + Math.random() * 0.014));
      sueltas.push({ m, v, w: [(Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4], vida: 2400 + Math.random() * 600, fruto: esFruto });
    }
    mover(() => {
      for (let i = sueltas.length - 1; i >= 0; i -= 1) {
        const s = sueltas[i];
        s.v.y -= 0.0024;
        s.m.position.add(s.v);
        s.m.rotation.x += s.w[0];
        s.m.rotation.z += s.w[1];
        // Por dentro de la barandilla caen al suelo de la terracita; encima de la balda, en ella
        const suelo = s.m.position.z > -0.24 ? sueloZ + 0.01 : 0.012;
        if (s.m.position.y < suelo) {
          s.m.position.y = suelo;
          s.v.y = Math.abs(s.v.y) * 0.36;
          s.v.x *= 0.7;
          s.v.z *= 0.7;
          s.w[0] *= 0.6;
          s.w[1] *= 0.6;
        }
        s.vida -= 16;
        if (s.vida < 500) s.m.scale.setScalar(Math.max(0.01, s.vida / 500));
        if (s.vida <= 0) {
          grupo.remove(s.m);
          sueltas.splice(i, 1);
        }
      }
      return sueltas.length > 0;
    });
  }

  // El sobre de semillas
  let sobre = null;

  const enMundo = (v) => grupo.localToWorld(v.clone());
  const centroMaceta = (i) => {
    const s = macetas[i].g.position;
    return new Vector3(s.x, s.y + SUELO_MACETA, s.z);
  };

  return {
    partes,
    grupo,
    /**
     * Pone al día lo dibujado con el huerto (`huertoDe`). Si `crece` es el número de una maceta, su planta nueva brota con un
     * saltito.
     */
    pintar(h, crece = null) {
      estado = h;
      for (let i = 0; i < MACETAS; i += 1) {
        const cambio = ponerMaceta(i, h?.macetas?.[i] ?? null);
        if (cambio && crece === i + 1) {
          sonar('brota');
          brotar(i);
        }
      }
      invalidate();
    },
    /** El centro de la jardinera y el punto de encima (para su cartel), en el mundo. */
    centro: () => enMundo(new Vector3(terraza.w / 2, sueloZ + 0.3, centroY)),
    arriba: () => enMundo(new Vector3(terraza.w / 2, sueloZ + 1.25, centroY)),
    /** La maceta `k` (1 a 6), en el mundo: su tierra. */
    maceta: (k) => enMundo(centroMaceta(k - 1)),
    /** Desde dónde mirar la maceta `k` de cerca: desde dentro de la terracita, un poco por encima, con la maceta arriba en la pantalla. */
    vista(k) {
      const c = enMundo(centroMaceta(k - 1));
      const pos = c.clone().add(new Vector3(0, 0.62, -1.75));
      return { pos, target: c.clone().add(new Vector3(0, -0.42, 0)) };
    },
    /** Si el rayo da en el huerto: { maceta } (1 a 6, o null en la balda); null si no le da. */
    tocar(ray) {
      const hit = grupo.visible ? ray.intersectObjects(partes, false)[0] : null;
      if (!hit) return null;
      return { maceta: hit.object.userData.maceta ?? null };
    },
    /** Lo mismo, con la distancia (para saber si hay algo delante): { maceta, distance } o null. */
    tocarRayo(ray) {
      const hit = grupo.visible ? ray.intersectObjects(partes, false)[0] : null;
      return hit ? { maceta: hit.object.userData.maceta ?? null, distance: hit.distance } : null;
    },
    /** Empieza o acaba el riego de la maceta `k`: la regadera baja y se inclina; las gotas caen mientras dura. */
    async verter(k, si) {
      const i = k - 1;
      if (si) {
        regando = { i, agua: 0 };
        ponerRegadera(i, 0);
        regadera.visible = true;
        macetas[i].mojado.visible = true;
        macetas[i].mojado.material.opacity = 0;
        charco.visible = false;
        const s = macetas[i].g.position;
        charco.position.set(s.x - 0.05, sueloZ + 0.004, s.z - 0.05);
        if (!reduced()) {
          const quieta = regadera.position.clone();
          await durante(220, (e) => {
            regadera.position.y = quieta.y + 0.25 * (1 - e);
            regadera.rotation.z = 0.62 * e;
          });
        } else regadera.rotation.z = 0.62;
        if (!regando) return;
        mover((t) => {
          if (!regando) {
            for (const g of gotas) g.m.visible = false;
            return false;
          }
          const b = boca();
          const suelo = macetas[regando.i].g.position.y + SUELO_MACETA;
          for (const [n, g] of gotas.entries()) {
            g.t = (g.t + 0.045 + (n % 3) * 0.006) % 1;
            g.m.visible = true;
            const lado = Math.sin(n * 2.3 + t / 140) * 0.05;
            g.m.position.set(b.x - 0.04 + lado, b.y - (b.y - suelo) * g.t, b.z + Math.cos(n * 1.7) * 0.05);
          }
          if (regando.tick === undefined || t - regando.tick > 140) {
            regando.tick = t;
            sonar('agua', regando.agua);
          }
          return true;
        });
        return;
      }
      regando = null;
      for (const g of gotas) g.m.visible = false;
      if (!reduced()) {
        const quieta = regadera.position.clone();
        await durante(260, (e) => {
          regadera.rotation.z = 0.62 * (1 - e);
          regadera.position.y = quieta.y + 0.3 * e;
        });
      }
      regadera.visible = false;
      invalidate();
    },
    /** Lo regado (0 a 1): la tierra se oscurece; si te pasas, el agua rebosa por la balda. */
    agua(k, f) {
      const s = macetas[k - 1];
      if (regando) regando.agua = f;
      s.mojado.visible = true;
      s.mojado.material.opacity = Math.min(0.65, f * 0.75);
      const sobra = Math.max(0, f - (RIEGO.hasta + RIEGO.casi * 0.5));
      charco.visible = sobra > 0;
      charco.material.opacity = Math.min(0.75, sobra * 6);
      charco.scale.set(0.6 + sobra * 4, 1, 0.6 + sobra * 3);
      invalidate();
    },
    /** Acaba lo del riego (al guardar o al cancelar): la tierra vuelve a lo que dice el huerto. */
    secar(k) {
      const s = macetas[k - 1];
      s.mojado.visible = false;
      charco.visible = false;
      invalidate();
    },
    /** Siembra en la maceta `k`: el sobre baja, se sacude y caen las semillas. */
    async sembrar(k, planta) {
      const i = k - 1;
      if (sobre) {
        grupo.remove(sobre);
        sobre.geometry.dispose();
      }
      sobre = new Mesh(geometryOf(cajasSobre(planta)), mats);
      const c = centroMaceta(i);
      sobre.position.set(c.x + 0.1, c.y + 0.32, c.z - 0.06);
      sobre.rotation.z = 2.3;
      grupo.add(sobre);
      sonar('semillas');
      if (!reduced()) {
        const semillas = Array.from({ length: 6 }, (_, n) => {
          const m = new Mesh(gotaGeo, semillaMat);
          m.scale.set(1, 0.4, 1);
          m.position.set(c.x + 0.02 + (n % 3) * 0.02, c.y + 0.28, c.z - 0.06 + (n % 2) * 0.03);
          m.visible = false;
          grupo.add(m);
          return m;
        });
        await durante(900, (e) => {
          sobre.rotation.z = 2.3 + Math.sin(e * Math.PI * 7) * 0.22;
          for (const [n, m] of semillas.entries()) {
            const t = Math.max(0, Math.min(1, e * 1.6 - n * 0.1));
            m.visible = t > 0 && t < 1;
            m.position.y = c.y + 0.28 - 0.28 * t * t;
          }
        });
        for (const m of semillas) grupo.remove(m);
      }
      grupo.remove(sobre);
      sobre.geometry.dispose();
      sobre = null;
      invalidate();
    },
    /** Recoge la maceta `k`: un tironcito de la planta y saltan sus frutos y `cuantas` Libocoins. */
    async recoger(k, cuantas, fruto) {
      const i = k - 1;
      const p = macetas[i].planta;
      sonar('cosecha');
      if (!reduced())
        await durante(260, (e) => {
          const s = 1 + Math.sin(e * Math.PI) * 0.12;
          p.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
        });
      p.scale.set(1, 1, 1);
      const desde = centroMaceta(i).add(new Vector3(0, 0.35, -0.08));
      if (!reduced()) saltar(desde, Math.max(1, Math.min(8, cuantas)) + 3, fruto);
      if (cuantas > 0) sonar('premio', 1);
      await espera(reduced() ? 0 : 450);
    },
    /**
     * 1.213 · Cosecha entera la maceta `k`: la planta se arranca con un tirón (sube, se balancea y se va) y saltan sus frutos y
     * las `semillas` que vuelven. Después hay que pintar el huerto (ya sin ella).
     */
    async arrancar(k, semillas, fruto) {
      const i = k - 1;
      const p = macetas[i].planta;
      sonar('cosecha');
      if (!reduced()) {
        await durante(240, (e) => {
          const s = 1 + Math.sin(e * Math.PI * 2) * 0.08;
          p.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
        });
        await durante(620, (e) => {
          p.position.y = SUELO_MACETA + 0.5 * e * e;
          p.rotation.z = Math.sin(e * Math.PI * 3) * 0.18 * (1 - e);
          const s = e < 0.6 ? 1 : Math.max(0.01, 1 - (e - 0.6) / 0.4);
          p.scale.setScalar(s);
        });
      }
      p.position.y = SUELO_MACETA;
      p.rotation.z = 0;
      p.scale.set(1, 1, 1);
      // Hasta que se pinte de nuevo, la planta ya no se ve
      if (macetas[i].plantaMesh) macetas[i].plantaMesh.visible = false;
      const desde = centroMaceta(i).add(new Vector3(0, 0.45, -0.08));
      if (!reduced()) saltar(desde, 3, fruto, Math.max(1, semillas) * 3);
      sonar('semillas');
      await espera(reduced() ? 0 : 500);
    },
    /** De cerca, solo cuenta lo de la maceta (las otras siguen ahí). */
    hay: () => Boolean(estado?.terraza),
    destroy() {
      destruido = true;
      cancelAnimationFrame(anim);
      tareas.clear();
      scene.remove(grupo);
      for (const s of macetas) {
        s.maceta?.geometry.dispose();
        s.plantaMesh?.geometry.dispose();
      }
      for (const geo of propios.geos) geo.dispose();
      for (const m of propios.mats) m.dispose();
    },
  };
}
