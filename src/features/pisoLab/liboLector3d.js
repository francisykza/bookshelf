import { Group, Mesh, CircleGeometry, MeshBasicMaterial } from 'three';

// Partes rígidas en vóxeles. La geometría y los materiales pertenecen al interior.
export function crearLector(own, geometryOf, solid, despedida = false) {
  // Compensa la sombra de la cara sin iluminar la habitación.
  const lana = own('materials', solid.clone());
  lana.color.setRGB(2.18, 2.03, 1.92);
  lana.emissive?.setRGB(.035,.015,.006);
  const gato = new Group();
  gato.scale.setScalar(0.032);
  const miel = [214, 137, 74],
    luz = [244, 177, 106],
    sombra = [139, 74, 40],
    crema = [255, 228, 175],
    tinta = [52, 32, 28],
    verde = [60, 98, 65],
    musgo = [35, 65, 57],
    oro = [239, 177, 70];
  // geometryOf recibe el plano del suelo primero y, en tercer lugar, la altura.
  const cubo = (c, x, y, z, w, h, d) => ({ c, b: [x - w / 2, z - d / 2, y - h / 2, x + w / 2, z + d / 2, y + h / 2], plano: true });
  function parte(padre, cajas, x = 0, y = 0, z = 0) {
    const m = new Mesh(own('geometries', geometryOf(cajas)), lana);
    padre.add(m);
    m.position.set(x, y, z);
    return m;
  }
  const reflejo = new Mesh(
    own('geometries', new CircleGeometry(1, 24)),
    own('materials', new MeshBasicMaterial({ color: 0x341e13, transparent: true, opacity: 0.32, depthWrite: false })),
  );
  reflejo.rotation.x = -Math.PI / 2;
  reflejo.scale.set(10, 8, 1);
  reflejo.position.y = 0.06;
  gato.add(reflejo);
  const cuerpo = new Group();
  gato.add(cuerpo);
  const traje = [cubo(sombra, 0, 4, 0, 12, 8, 9), cubo(verde, 0, 9, 0, 13, 9, 9.3), cubo(musgo, 0, 13, 0, 15, 3, 11), cubo(crema, 0, 14, 0, 14, 1, 11.3)];
  const cara = [
    cubo(miel, 0, 1, 0, 16, 9.5, 12),
    cubo(miel, 0, 5.9, 0, 14, 2.1, 11.6),
    cubo(luz, 0, 6.9, 0, 10, .8, 10),
    cubo(crema, 0, -2.95, 3, 13.7, 3.6, 7),
    cubo(crema, 0, -4.4, 2.8, 10.5, 1.4, 6.6),
    cubo(crema, 0, -2.1, 6, 7, 3.5, 2),
    cubo(tinta, 0, -1.1, 7.2, 2, 1.3, 1),
    cubo([206,113,88], -.2, -.8, 7.72, 1.35, .43, .14),
    cubo(tinta, 0, -2, 7.2, 0.65, 1, 0.6),
    cubo(sombra, 0, 5, 5.9, 1.8, 4, 0.65),
  ];
  const ojos = [];
  for (const s of [-1, 1]) {
    traje.push(
      cubo([242,157,120],s*4,1.9,10.96,2.1,1.35,.3),
      ...[-1,0,1].map(i=>cubo([243,169,132],s*4+i*1.27,3.24,10.93,.79,.64,.34)),
      cubo([232,191,134],s*4,12.9,5.97,1.9,.55,.3),
      cubo(verde, s * 7, 8, 1, 3, 7, 6),
      cubo(sombra, s * 4, 2.4, 6, 5, 4.6, 7),
      cubo(crema, s * 4, 2.2, 9, 4.9, 4.3, 3.8),
      cubo(crema, s * 4, 13, 5.6, 2, 3, 0.6),
      cubo(musgo, s * 2, 13, 5.6, 2, 3, 0.6),
    );
    cara.push(
      cubo(crema, s*6.8,-2.36,5.8,2.5,2.3,1.5),
      cubo([249,149,109],s*5.9,-1.03,6.53,2.35,.78,.4),
      cubo(luz, s*4.05,3.27,6.04,1.8,.57,.33),
      cubo(sombra,s*7.5,.15,5.4,1.4,.61,1.6),
      cubo(miel,s*6.5,7.6,2.25,3,4,1),
      cubo([255,175,134],s*6.55,8.4,2.93,1.46,2.36,.55),
      cubo(sombra, 6 * s, 7, 0, 4, 5, 5),
      cubo(miel, 6.6 * s, 9, 0, 2.8, 3, 4),
      cubo(miel, 7 * s, 10.6, 0, 1.65, 1.2, 3),
      cubo(luz, 4.8 * s, 6.2, 2, 2.8, 1.9, 2.8),
      cubo([246, 154, 123], 6 * s, 7.36, 3, 2.6, 2.35, 0.65),
      cubo(sombra, s * 3, 5.2, 5.9, 1.5, 2.8, 0.65),
      cubo(luz, s * 7.7, -1, 1, 2, 4, 9),
      cubo(sombra, s * 7.5, 1.5, 5, 1.5, 1, 2.7),
      cubo(tinta, s * 0.95, -2.7, 7, 0.95, 0.6, 0.75),
      cubo(tinta, s * 1.6, -2.35, 7, 0.6, 0.55, 0.72),
    );
    for (let j = 0; j < 2; j++) cara.push(cubo(sombra, s * (8.3-j*.36), -1.88 - j * 1.3, 6.67, 3.9, 0.32, 0.48));
    ojos.push(
      cubo(tinta,s*3.86,0,6.32,2.8,2.75,.95),
      cubo(tinta,s*3.86,.02,6.35,2.15,3.38,.8),
      cubo([155,83,36],s*3.86,-.87,6.84,2.18,.85,.18),
      cubo([255,186,72],s*3.86,-1.17,6.95,1.55,.45,.12),
      cubo([255,252,236],s*3.86-.52,.67,6.93,.92,.92,.4),
      cubo(crema,s*3.86+.69,-.32,6.91,.42,.42,.25)
    );
  }
  const sentado = parte(cuerpo, traje);
  // El lomo y las patas apoyadas comparten la cabeza de la postura de lectura.
  const ovillo = parte(cuerpo, [
    cubo(verde, 5, 5, -1, 15, 9.5, 12),
    cubo(verde, 5, 10, -1, 11, 2, 10),
    cubo(musgo, 1, 6, 0, 3, 10, 13),
    cubo(miel, 12, 4, -1, 5, 7, 10),
    ...[-8,-2].flatMap(x=>[cubo(verde,x,2,5,5,4,8),cubo(crema,x,2,9,5,4,4)]),
  ]);
  const rabo = parte(ovillo, [
    cubo(miel, 2, 1, 3, 4, 4, 9),
    cubo(sombra, 2, 1, 4, 4.2, 4.2, 2),
    cubo(miel, -2, 0, 8, 10, 4, 4),
    cubo(sombra,-2,0,8,2,4.2,4.2),
    cubo(crema,-7,0,8,3,3.8,3.8),
  ],12,2.2,-1);
  const sueno = parte(cuerpo, [0,1].flatMap(i =>
    [0,1,2,3,4].map(j=>cubo(crema, i*5+j*.7, i*3+j*.9, 0, j===0||j===4?3.5:1.1,1,.65))
  ), 5, 17, 0);
  const cabeza = parte(cuerpo, cara, 0, 19.5, 0);
  const sonrisa = parte(
    cabeza,
    [-1, 1].map((s) => cubo(tinta, s * 2, -2.05, 7, 0.68, 0.8, 0.85)),
  );
  const mirada = parte(cabeza, ojos, 0, 1);
  const alegria = parte(cabeza, [-1,1].flatMap(s=>[
    cubo(tinta, s*4,1.3,6.35,2,.75,.9),
    ...[-1,1].map(d=>cubo(tinta,s*4+d*1.25,.68,6.35,.8,1,.9))
  ]));
  const detalle = parte(cuerpo, [
    cubo(verde,0,8,4.7,12,6,1),
    cubo(oro,0,6.6,5.25,4.8,.65,.3),
    cubo(oro,0,6.1,5.25,3,.45,.3),
    cubo(oro,0,8.7,5.25,.55,3,.3),
    cubo(oro,-.75,8.2,5.25,1,1.8,.3),
    cubo(oro,.9,7.9,5.25,1,.95,.3),
    ...(despedida ? [] : [cubo(musgo,6.6,7,4.5,3.8,2,3.6),
    cubo(crema,6.6,5.8,5.1,3.3,2.4,3.3)]),
  ]);
  const brazo = parte(cuerpo, [
    cubo(verde,-3,0,0,7,3.8,4),
    cubo(musgo,-6,0,0,1.6,4,4.2),
    cubo(crema,-8,0,0,3.7,3.3,3.8),
    cubo(crema,-10,-.5,0,1.5,1.7,2)
  ],-6,10,3.6);
  const cola = parte(
    cuerpo,
    [
      cubo(miel, 4, 0, 0, 9, 3.8, 4),
      cubo(sombra, 7, 0, 0, 2, 4, 4.1),
      cubo(miel, 10, 2, 0, 4, 6, 4),
      cubo(sombra, 10, 5, 0, 4.1, 2, 4.1),
      cubo(crema, 10, 7, 0, 3.8, 2, 3.8),
    ],
    4,
    2,
    -3,
  );
  const libro = new Group();
  cuerpo.add(libro);
  libro.position.set(0, 7, 10);
  libro.rotation.x = -0.25;
  const tapas = [-1, 1].map((s) =>
    parte(libro, [
      cubo([39,86,71], 4 * s, 0, 0, 8, 9, 0.65),
      cubo([158,109,48],6.9*s,0,.39,.23,6,.16),
      cubo([158,109,48],1.1*s,0,.39,.23,6,.16),
      cubo(musgo,.35*s,0,.38,.55,9,.3),
      cubo(oro,.35*s,3.6,.57,.55,.45,.3),
      cubo(oro,.35*s,-3.6,.57,.55,.45,.3),
      cubo(crema, 4 * s, 0, -0.8, 7.6, 8.5, 1),
      cubo(oro, 4 * s, 3, 0.4, 6, 0.35, 0.2),
      cubo(oro, 4 * s, -3, 0.4, 6, 0.35, 0.2),
      cubo(oro, 4 * s, -1.2, 0.4, 4, 0.6, 0.2),
      cubo(oro, 4 * s, -1.7, 0.4, 2.7, 0.5, 0.2),
      cubo(oro, 4 * s, 0.8, 0.4, 0.75, 2.5, 0.2),
      cubo(oro, 4 * s - 0.7, 0.25, 0.4, 1, 1.4, 0.2),
      cubo(oro, 4 * s + 0.85, 0, 0.4, 1, 0.8, 0.2),

    ]),
  );
  const patas = tapas.map((tapa,i)=>parte(tapa,[cubo(crema, i ? 7.8 : -7.8, -1, 0, 2.8, 3, 3)]));
  const hoja = parte(libro, [cubo(crema, 3.6, 0.8, 0, 7.3, 8, 0.18)], 0, 0, -1);
  const cinta = parte(libro, [cubo([194, 57, 38], 0, 0, 0, 1, 10, 0.35)], 0, 0, -1.4);
  const suave = (v) => {
    v = Math.max(0, Math.min(1, v));
    return v * v * (3 - 2 * v);
  };
  function animar(t, fin, pausa, quieto, previa=false, reposo=0, guardado=false, luz=0, noche=false, aviso=0) {
    const inicio = quieto || guardado ? 1 : suave(t / 850),
      cierre = fin === null ? 0 : quieto ? 1 : suave((fin - 240) / 640);
    const marcar = suave(reposo / .22);
    const cerrar = suave((reposo-.15)/.36);
    const dejar = suave((reposo-.33)/.39);
    const dormir = suave((reposo-.55)/.45);
    const estirar = pausa || fin!==null ? 0 : Math.sin(Math.PI*suave((reposo-.25)/.5));
    const aire = quieto ? 0 : Math.sin(t/680)*dormir;
    const abierto = inicio * (1 - cierre) * (1 - cerrar);
    const acercar = luz * abierto * (1-reposo);
    // Mantener el contraste de la cubierta y los ojos al iluminar la cara.
    const realce = luz * (noche ? 1.65 : .16);
    lana.color.setRGB(2.18+realce*2.35, 2.03+realce*2.65, 1.92+realce*2.55);
    const leer = quieto || pausa || reposo>0 || fin !== null ? 0 : t;
    cuerpo.rotation.y = (1 - inicio) * -0.86;
    cuerpo.position.y = (1 - inicio) * 2;
    const levantar = previa ? (quieto ? 1 : suave((t - 180) / 550)) : 0;
    cabeza.rotation.x = (0.19 - 0.30 * levantar) * abierto + 0.03 * Math.sin(leer / 850);
    cabeza.rotation.z = 0.06 * Math.sin(leer / 1550) + cierre * 0.18;
    cuerpo.scale.setScalar(1-.13*dormir);
    cuerpo.position.z = -4*dormir;
    cuerpo.position.x = -1.5*dormir;
    const tumbado = dormir>.54;
    sentado.visible = cola.visible = !tumbado;
    sentado.scale.y = 1-.56*dormir+.14*estirar;
    ovillo.visible = tumbado;
    ovillo.scale.y = .76+.24*dormir+.035*aire;
    rabo.rotation.y = .065*aire;
    cabeza.position.set(-4*dormir,19.5-10.5*dormir+.25*aire+2*estirar,3*dormir);
    cabeza.position.y += .16*Math.sin(leer/680);
    cabeza.rotation.z += .19*dormir;
    cabeza.rotation.x += .09*dormir-.28*estirar;
    const giro = aviso * Math.sign(gato.scale.x);
    cabeza.rotation.y = -.16*dormir + .39*giro;
    cabeza.rotation.x -= .46*Math.abs(giro);
    cabeza.rotation.z += .14*giro;
    cabeza.rotation.x += .095*acercar;
    cabeza.rotation.z += .11*Math.sin(acercar*Math.PI);
    cuerpo.rotation.y += .08*acercar;
    sueno.visible = dormir>.94 && !quieto;
    sueno.position.y = 17 + aire*.7;
    reflejo.scale.x = 10 + 5*dormir;
    sonrisa.visible = cierre > 0.66;
    mirada.scale.y = dormir>.2 || estirar>.45 || cierre > 0.8 || (!quieto && !pausa && t % 4300 > 4130) ? 0.18 : 1;
    cola.rotation.z = 0.19 + 0.13 * Math.sin(leer / 880);
    tapas.forEach((m, i) => (m.rotation.y = (i === 0 ? -1 : 1) * (1.49 - abierto * 1.06 + .08*cerrar)));
    const pagina = leer % 9500;
    hoja.visible = pagina > 8400;
    const paso = suave((pagina - 8400) / 1100);
    const arco = Math.sin(paso * Math.PI);
    hoja.rotation.y = 0.52 + paso * (Math.PI - 1.04);
    hoja.rotation.z = arco * 0.39;
    hoja.position.y = 1.25 * arco;
    libro.rotation.x = -0.25 - 0.12 * arco;
    cinta.visible = fin !== null;
    cinta.position.y = fin === null ? 0 : -2 + (quieto ? 0 : 7 * (1 - suave(fin / 360)));
    libro.rotation.z = cierre * 0.7;
    libro.rotation.y = -cierre * 1.28;
    libro.position.x = -3 * cierre;
    libro.position.y = 7 + Math.sin(cierre * Math.PI) * 1.5;
    libro.position.y += 1.48*acercar;
    libro.position.z = 10-.85*acercar;
    libro.rotation.x -= .12*acercar;
    libro.scale.setScalar(1);
    for (const pata of patas) pata.visible = dejar < .35;
    tapas[0].position.x = -1.32*cerrar;
    tapas[1].position.x = 1.32*cerrar;
    cinta.scale.z = 1+3.4*cerrar;
    cinta.position.x = 0;
    cinta.position.z = -1.4;
    detalle.visible = brazo.visible = alegria.visible = guardado;
    mirada.visible = !guardado;
    if (guardado) {
      const k = quieto ? 1 : suave(t/580);
      const saludo = quieto ? 0 : Math.sin(Math.PI*suave(t/850));
      cabeza.rotation.set(.04+.12*saludo,-.23*k,.05+.15*k);
      cola.rotation.z = .24+.5*k+.22*saludo;
      brazo.rotation.set(0,.35,.42+.93*(1-k));
      sonrisa.visible = true;
      for (const pata of patas) pata.visible=false;
      tapas[0].position.x=-1.32;
      tapas[1].position.x=1.32;
      tapas[0].rotation.y=-1.57;
      tapas[1].rotation.y=1.57;
      libro.position.set(6.6,1.6,9.5);
      libro.rotation.set(-1.57,-1.57,0);
      libro.scale.setScalar(.77);
    }
    if (reposo>0) {
      cinta.visible = true;
      cinta.position.set(0, 5-7*marcar, -1.4-3*cerrar);
      libro.position.set(-17.8*dejar, 7-5*dejar+Math.sin(dejar*Math.PI)*2, 10+4*dejar);
      libro.scale.set(1+.12*dejar,1+.12*dejar,1);
      libro.rotation.set(-.25-dejar*1.32,-1.57*cerrar,0);
    }
  }
  // Solo la despedida necesita dos brazos articulados.
  let otro;
  function despedir(alzar, mirar, t) {
    if (!otro) {
      otro = brazo.clone();
      otro.position.x *= -1;
      otro.scale.x = -1;
      cuerpo.add(otro);
    }
    animar(0, null, true, true, false, 0, true);
    libro.position.set(6.7,2.1,20);
    libro.scale.setScalar(1.13);
    libro.rotation.x = -1.32;
    libro.rotateX(.32);
    const gesto = alzar * (.92 + .08 * Math.cos(t * 11));
    brazo.rotation.set(0, 1.13, .8 - 1.36 * gesto);
    otro.rotation.set(0, -1.13, -brazo.rotation.z);
    cabeza.rotation.set(.08 - .49 * mirar, -.31 - .33 * mirar, .11 + .13 * gesto);
    mirada.visible = mirar > .23;
    alegria.visible = !mirada.visible;
    cola.rotation.z += .22 * alzar * Math.sin(t * 6);
  }
  return { gato, animar, despedir };
}
