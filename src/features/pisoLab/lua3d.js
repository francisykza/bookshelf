// Lúa en el alféizar. Cada parte articulada comparte un solo dibujo con luz de vértice.
import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial } from 'three';

export function crearLua(own) {
  const raiz = new Group(),
    cabeza = new Group(),
    mirada = new Group();
  raiz.scale.setScalar(0.92);
  raiz.add(cabeza);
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
  pieza(raiz, (p, pos, rgb, indices) => {
    p('#78432a', 0, 0.003, 0, 0.169, 0.003, 0.121);
    p(crema, 0, 0.155, 0, 0.159, 0.143, 0.132, 0, 18);
    for (const s of [-1, 1]) {
      p('#653a39', s * 0.065, 0.029, 0.064, 0.05, 0.024, 0.048);
      for (let i = -1; i <= 1; i++) p(miel, s * 0.065 + i * 0.023, 0.025, 0.089, 0.012, 0.02, 0.034);
      p(miel, s * 0.137, 0.152, 0.014, 0.052, 0.109, 0.09, s * 0.31);
      for (let i = 0; i < 3; i++) p(i === 2 ? crema : '#f6d79d', s * (0.157 - i * 0.012), 0.115 + i * 0.037, 0.047 + i * 0.014, 0.035, 0.057, 0.044, s * 0.52);
    }
    // Pañuelo, broche y dos puntas de tela.
    p('#06444f', 0, 0.24, 0.015, 0.166, 0.049, 0.142);
    p('#087780', 0, 0.258, 0.019, 0.17, 0.036, 0.142);
    p('#086071', 0.151, 0.196, 0.1, 0.036, 0.091, 0.028, 0.8);
    p('#11959a', 0.164, 0.214, 0.093, 0.027, 0.077, 0.022, 1.15);
    p(oro, 0.041, 0.228, 0.156, 0.025, 0.025, 0.013);
    p('#fff5b1', 0.036, 0.234, 0.166, 0.011, 0.011, 0.007);
    // Sobre de cantos rectos con pliegues y lacre.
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
    p('#ee402c', 0, 0.121, 0.163, 0.021, 0.021, 0.006);
  });
  pieza(cabeza, (p) => {
    p('#fae1ae', 0, 0.013, 0, 0.186, 0.155, 0.143, 0, 20);
    for (const s of [-1, 1]) {
      p('#eab96f', s * 0.141, 0.121, 0, 0.032, 0.084, 0.049, -s * 0.77);
      p(crema, s * 0.133, 0.115, 0.033, 0.031, 0.077, 0.044, -s * 0.77);
      p(miel, s * 0.079, 0.009, 0.061, 0.111, 0.117, 0.086);
      p(nieve, s * 0.079, 0.006, 0.071, 0.104, 0.11, 0.086, 0, 16);
      p('#eeb85f', s * 0.081, 0.079, 0.14, 0.099, 0.02, 0.018, s * 0.23);
      p(crema, s * 0.081, 0.086, 0.14, 0.098, 0.017, 0.021, s * 0.23);
      p('#ebae77', s * 0.113, -0.043, 0.142, 0.023, 0.009, 0.007);
    }
    p(tinta, 0, -0.021, 0.151, 0.02, 0.029, 0.022);
    p('#714968', 0, -0.014, 0.164, 0.015, 0.015, 0.013);
    p(oro, 0, 0.108, 0.115, 0.009, 0.034, 0.01);
    p(oro, 0, 0.108, 0.115, 0.029, 0.008, 0.01);
  });
  pieza(mirada, (p) => {
    for (const s of [-1, 1]) {
      p(tinta, s * 0.079, 0.014, 0.151, 0.051, 0.056, 0.018, 0, 16);
      p(oro, s * 0.079, 0.011, 0.16, 0.045, 0.047, 0.016, 0, 16);
      p('#93421a', s * 0.079, 0.019, 0.17, 0.039, 0.038, 0.009);
      p('#231825', s * 0.075, 0.019, 0.177, 0.03, 0.036, 0.008);
      p('#ffffff', s * 0.075 - 0.012, 0.037, 0.185, 0.011, 0.012, 0.004);
      p('#fff9cf', s * 0.075 + 0.014, 0.008, 0.185, 0.005, 0.005, 0.003);
    }
  });
  return {
    raiz,
    orientar(camara, t, reducido) {
      const dx = camara.x - raiz.position.x,
        dz = camara.z - raiz.position.z;
      const giro = Math.atan2(dx, dz);
      const base = raiz.userData.lateral ? Math.PI / 2 : 0;
      raiz.rotation.y = base + (giro - base) * 0.23;
      cabeza.rotation.y = (giro - base) * 0.65;
      cabeza.rotation.x = -Math.min(0.52, Math.atan2(camara.y - raiz.position.y - 0.345, Math.hypot(dx, dz)) * 0.82);
      const fase = reducido ? 0 : t % 6700;
      const gesto = fase > 3900 && fase < 5350 ? Math.sin(((fase - 3900) * Math.PI) / 1450) ** 2 : 0;
      cabeza.rotation.z = -0.055 + gesto * 0.23;
      cabeza.position.y = 0.345 + 0.008 * gesto;
      mirada.scale.y = 1 - 0.96 * Math.max(0, 1 - Math.abs(fase - 2450) / 140);
      return fase < 2310 ? 2310 - fase : fase < 2590 ? 40 : fase < 3900 ? 3900 - fase : fase < 5350 ? 75 : 6700 - fase + 2310;
    },
  };
}
