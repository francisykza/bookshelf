// Lúa en el alféizar. Cada parte articulada comparte un solo dibujo con luz de vértice.
import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial } from 'three';

export function crearLua(own, vuelo = false) {
  const raiz = new Group(),
    pecho = new Group(),
    entrega = new Group(),
    cabeza = new Group(),
    mirada = new Group();
  raiz.scale.setScalar(0.92);
  raiz.add(pecho);
  pecho.add(cabeza, entrega);
  pecho.name = 'pecho';
  entrega.name = 'entrega';
  cabeza.name = 'cabeza';
  cabeza.position.y = 0.345;
  cabeza.add(mirada);
  const material = own('materials', new MeshBasicMaterial({ vertexColors: true }));
  function pieza(grupo, dibujar) {
    const pos = [],
      rgb = [],
      indices = [];
    function pluma(color, x, y, z, w, h, d, angulo = 0, n = 12) {
      const base = new Color(color),
        a = Math.cos(angulo),
        b = Math.sin(angulo),
        inicio = pos.length / 3,
        filas = Math.ceil(n * 0.65);
      for (let j = 0; j <= filas; j++) {
        const phi = (Math.PI * j) / filas;
        for (let i = 0; i < n; i++) {
          const theta = (2 * Math.PI * i) / n;
          const u = Math.sin(phi) * Math.cos(theta),
            v = Math.cos(phi),
            f = Math.sin(phi) * Math.sin(theta);
          pos.push(x + a * w * u - b * h * v, y + b * w * u + a * h * v, z + d * f);
          const luz = 0.48 + 0.58 * Math.max(0, 0.71 * (b * u + a * v) + 0.55 * f - 0.4 * (a * u - b * v)) + 0.14 * v;
          rgb.push(base.r * luz, base.g * luz, base.b * luz);
          if (j) {
            const k = inicio + j * n + i,
              l = inicio + j * n + ((i + 1) % n);
            indices.push(k - n, l - n, k, k, l - n, l);
          }
        }
      }
    }
    dibujar(pluma, pos, rgb, indices);
    const geo = own('geometries', new BufferGeometry());
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new Float32BufferAttribute(rgb, 3));
    geo.setIndex(indices);
    grupo.add(new Mesh(geo, material));
  }
  const crema = '#fff1cb',
    miel = '#dfa355',
    nieve = '#fff9e6',
    tinta = '#301e30',
    oro = '#ffbe39';
  pieza(raiz, (p) => {
    p('#542e28', 0, 0.003, 0, 0.181, 0.003, 0.131);
    for (const s of [-1, 1]) {
      p('#653a39', s * 0.065, 0.029, 0.064, 0.05, 0.024, 0.048);
      for (let i = -1; i <= 1; i++) p(miel, s * 0.065 + i * 0.023, 0.025, 0.089, 0.012, 0.02, 0.034);
    }
  });
  // El ala gira desde el hombro, sin arrastrar el pañuelo ni el sobre.
  const ala = new Group();
  ala.position.set(.13,.22,.014);
  pecho.add(ala);
  pieza(ala, (p) => {
    p(miel,.007,-.068,0,.052,.109,.09,.31);
    for(let i=0;i<3;i++) p(i===2 ? crema : '#f6d79d',.027-i*.012,-.105+i*.037,.033+i*.014,.035,.057,.044,.52);
  });
  const izquierda = vuelo ? ala.clone() : null;
  if (izquierda) {
    izquierda.position.x *= -1;
    izquierda.scale.x = -1;
    pecho.add(izquierda);
  }
  // Las patas y la sombra se quedan sobre la madera al respirar.
  pieza(pecho, (p) => {
    p(crema, 0, 0.155, 0, 0.159, 0.143, 0.132, 0, 18);
    if (!vuelo) for (const s of [-1]) {
      p(miel, s * 0.137, 0.152, 0.014, 0.052, 0.109, 0.09, s * 0.31);
      for (let i = 0; i < 3; i++) p(i === 2 ? crema : '#f6d79d', s * (0.157 - i * 0.012), 0.115 + i * 0.037, 0.047 + i * 0.014, 0.035, 0.057, 0.044, s * 0.52);
    }
    // Pañuelo, broche y dos puntas de tela.
    p('#06444f', 0, 0.24, 0.015, 0.166, 0.049, 0.142);
    p('#088889', 0, 0.258, 0.019, 0.17, 0.036, 0.142);
    p('#086071', 0.151, 0.196, 0.1, 0.036, 0.091, 0.028, 0.8);
    p('#11959a', 0.164, 0.214, 0.093, 0.027, 0.077, 0.022, 1.15);
    estrella(p,.034,.225,.161,.037);
  });
  // Las puntas de las alas sujetan el sobre durante todo el gesto.
  pieza(entrega, (p, pos, rgb, indices) => {
    const base = pos.length / 3;
    for (const z of [0.118, 0.154])
      for (const [x, y] of [
        [-0.096, 0.07],
        [0.096, 0.07],
        [0.096, 0.17],
        [-0.096, 0.17],
      ]) {
        pos.push(x, y, z);
        rgb.push(1, y > 0.1 ? 0.79 : 0.59, y > 0.1 ? 0.42 : 0.23);
      }
    for (const [a, b, c, d] of [
      [4, 5, 6, 7],
      [1, 0, 3, 2],
      [7, 6, 2, 3],
      [0, 1, 5, 4],
      [1, 2, 6, 5],
      [0, 4, 7, 3],
    ])
      indices.push(base + a, base + b, base + c, base + a, base + c, base + d);
    for (const s of [-1, 1]) {
      p('#b47536', s * 0.046, 0.142, 0.155, 0.058, 0.004, 0.004, s * 0.48);
      p(crema, s * 0.113, 0.15, 0.122, 0.039, 0.061, 0.036, -s * 0.5);
    }
    p('#991732', 0, 0.119, 0.155, 0.029, 0.028, 0.009);
    p('#df322c',0,.121,.163,.022,.022,.006);
    for(const s of [-1,1]){
      p('#ffe093',s*.006,.12,.17,.005,.009,.002,-s*.27,8);
      p(nieve,s*.117,.146,.148,.023,.05,.024,-s*.6);
      p(crema,s*.132,.123,.141,.02,.045,.02,-s*.47);
    }
  });
  function estrella(p,x,y,z,r){
    for(let i=0;i<4;i++){
      const largo=i%2?r*.62:r;
      p('#b96a1b',x,y-.002,z,largo*1.08,r*.17,.004,i*Math.PI/4,8);
      p(oro,x,y,z+.003,largo,r*.135,.005,i*Math.PI/4,8);
    }
    p('#fff197',x,y,z+.008,r*.26,r*.26,.006);
  }
  pieza(cabeza, (p) => {
    p('#f5cb92', 0, .016, 0, .19, .158, .146, 0, 20);
    for(const s of [-1,1]){
      // Plumones claros escalonados, con base cálida.
      for(let j=0;j<3;j++){
        const x=s*(.143+.013*j),y=.111-.026*j;
        p('#d89655',x,y-.007,.018,.021,.068-j*.009,.036,-s*(.96+.12*j));
        p(crema,x,y,.026,.021,.069-j*.009,.037,-s*(.96+.12*j));
      }
      p('#de9956', s*.079,.007,.058,.115,.126,.089);
      p('#ffe4b2', s*.077,.007,.067,.111,.123,.088,0,18);
      for(let j=0;j<4;j++){
        const x=s*(.058+.029*j),y=-.085+.009*j;
        p('#efbc80',x,y-.008,.088,.026,.037,.025,s*.67);
        p(crema,x,y,.095,.025,.038,.03,s*.67);
      }
      p(nieve,s*.076,.001,.079,.105,.112,.085,0,20);
      p('#ffce91',s*.082,.026,.133,.079,.072,.026,0,18);
      p(nieve,s*.082,.015,.136,.078,.073,.028,0,18);
      p('#ef9964',s*.127,-.043,.149,.022,.009,.006,-s*.24);
      p('#ffbd88',s*.123,-.041,.153,.018,.006,.003,-s*.24);
      for(let j=0;j<3;j++)p('#d49150',s*(.049+.024*j),-.064+Math.abs(j-1)*.006,.152-.007*j,.003,.008,.003,s*.42,7);
      p('#fff1cd',s*.041,.117,.086,.03,.051,.035,-s*.52);
    }
    // Pico afilado y marca de cuatro puntas.
    p('#522943',0,-.013,.16,.021,.021,.022);
    p('#37203c',0,-.026,.167,.013,.023,.013);
    p('#ad6472',-.004,-.006,.18,.01,.004,.004);
    estrella(p,0,.112,.135,.031);
  });
  pieza(mirada, (p) => {
    for(const s of [-1,1]){
      const x=s*.077;
      p('#472332',x,.014,.159,.058,.057,.018,0,20);
      p('#e68018',x,.01,.166,.054,.052,.017,0,18);
      p('#ffbc24',x,.001,.171,.048,.042,.016,0,18);
      p('#ffda5c',x,-.011,.175,.038,.031,.013,0,16);
      p('#642d1c',x,.017,.18,.042,.044,.011,0,18);
      p('#251521',x-s*.004,.02,.187,.035,.038,.01,0,18);
      p('#fffef3',x-.016,.037,.197,.012,.014,.003,-.3);
      p('#fff5b0',x+.014,.008,.198,.005,.006,.003);
      p('#fff9de',x-.003,.046,.198,.004,.004,.002);
      p(tinta,s*.118,.054,.164,.029,.006,.006,s*.34);
      p(tinta,s*.124,.043,.163,.024,.004,.006,s*.33);
    }
  });
  let inicio = -Infinity;
  const duracion = 300;
  return {
    raiz,
    ofrecer(t) {
      inicio = t;
      return duracion;
    },
    orientar(camara, t, reducido, descanso = false, saludo = 0) {
      const dx = camara.x - raiz.position.x,
        dz = camara.z - raiz.position.z;
      const giro = Math.atan2(dx, dz);
      const base = raiz.userData.lateral ? Math.PI / 2 : 0;
      raiz.rotation.y = base + (giro - base) * 0.23;
      cabeza.rotation.y = (giro - base) * 0.65;
      cabeza.rotation.x = -Math.min(0.52, Math.atan2(camara.y - raiz.position.y - 0.345, Math.hypot(dx, dz)) * 0.82);
      // El ladeo sigue la distancia real, también al retroceder o detenerse.
      const cercania = reducido ? 0 : Math.max(0, Math.min(1, (3.8 - Math.hypot(dx, dz)) / 2.45));
      const curiosidad = cercania * cercania * (3 - 2 * cercania);
      const aire = reducido ? 0 : (1 - Math.cos((2 * Math.PI * t) / 3800)) / 2;
      pecho.scale.set(1 + .014 * aire, 1 + .018 * aire, 1 + .032 * aire);
      const fase = reducido ? 0 : t % 6700;
      const gesto = fase > 3900 && fase < 5350 ? Math.sin(((fase - 3900) * Math.PI) / 1450) ** 2 : 0;
      const progreso = (t - inicio) / duracion;
      const ofreciendo = !reducido && progreso >= 0 && progreso < 1;
      const alzar = ofreciendo ? Math.sin(Math.min(1, progreso / .73) * Math.PI / 2) ** 2 : 0;
      entrega.position.set(0, .032 * alzar, .022 * alzar);
      entrega.rotation.z = -.045 * alzar;
      cabeza.rotation.z = reducido ? -.147 : -.045 - curiosidad * .128 + gesto * .16 + alzar * .075;
      cabeza.position.y = .345 + .008 * gesto + .011 * alzar;
      mirada.scale.y = ofreciendo ? 1 : 1 - .96 * Math.max(0, 1 - Math.abs(fase - 2450) / 140);
      entrega.visible = !descanso;
      ala.rotation.z = saludo * 1.94;
      if (izquierda) izquierda.rotation.z = -ala.rotation.z;
      if (descanso && saludo > 0) {
        cabeza.rotation.z = -.16 + saludo * .32;
        mirada.scale.y = .045 + saludo * .955;
      } else if (descanso) {
        cabeza.rotation.x += .23;
        cabeza.rotation.z = -.16;
        mirada.scale.y = .045;
      }
      if (ofreciendo) return 16;
      const espera = fase < 2310 ? 2310 - fase : fase < 2590 ? 40 : fase < 3900 ? 3900 - fase : fase < 5350 ? 75 : 6700 - fase + 2310;
      return Math.min(espera, cercania > 0 ? 90 : 240);
    },
  };
}
