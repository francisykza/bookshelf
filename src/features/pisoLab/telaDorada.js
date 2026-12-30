// El canal alfa de la tela marca el pan de oro. La cubierta 3D es opaca.
// Así el reflejo aprovecha la misma textura sin cargar otra imagen por ejemplar.
export function estamparTela(g, largo) {
  g.save();
  g.shadowColor = 'transparent';
  for (let y = 0; y < 200; y += 4) {
    g.fillStyle = 'rgba(255,235,184,.07)';
    g.fillRect(0, y, 136, 1);
    g.fillStyle = 'rgba(20,8,2,.07)';
    if (y < 136) g.fillRect(y, 0, 1, 200);
  }
  g.fillStyle = 'rgba(15,4,0,.24)';
  g.fillRect(3, 0, 3, 200);
  const oro = new Path2D();
  for (const [x, y, dx, dy] of [
    [11, 11, 1, 1],
    [125, 11, -1, 1],
    [11, 189, 1, -1],
    [125, 189, -1, -1],
  ]) {
    oro.moveTo(x, y);
    oro.lineTo(x + dx * 14, y);
    oro.lineTo(x + dx * 4, y + dy * 4);
    oro.lineTo(x, y + dy * 14);
    oro.closePath();
  }
  const pliegues = [
    [
      '#f5bb48',
      [
        [27, 147],
        [66, 154],
        [47, 166],
      ],
    ],
    [
      '#ffda78',
      [
        [49, 167],
        [69, 155],
        [106, 147],
        [88, 167],
      ],
    ],
    [
      '#ffe898',
      [
        [43, 147],
        [68, 126],
        [67, 152],
      ],
    ],
    [
      '#d98c2f',
      [
        [70, 126],
        [92, 146],
        [70, 152],
      ],
    ],
  ];
  g.strokeStyle = '#eab853';
  g.lineWidth = 2;
  g.strokeRect(8, 8, 120, 184);
  g.fillStyle = '#ffda78';
  g.fill(oro);
  for (const [color, puntos] of pliegues) {
    const pieza = new Path2D();
    for (const [x, y] of puntos) pieza.lineTo(largo ? 68 + (x - 68) * 0.7 : x, largo ? 168 + (y - 146) * 0.7 : y);
    pieza.closePath();
    g.fillStyle = color;
    g.fill(pieza);
    oro.addPath(pieza);
  }
  g.globalCompositeOperation = 'destination-out';
  g.globalAlpha = 0.5;
  g.fill(oro);
  g.strokeRect(8, 8, 120, 184);
  g.restore();
}

export function reflejoDeTela(material, fase) {
  const tela = material.map;
  const brillo = { value: -1 };
  material.customProgramCacheKey = () => 'oro328';
  material.onBeforeRender = () => {
    brillo.value = material.map === tela ? fase.value : -1;
  };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.oro328 = brillo;
    shader.fragmentShader =
      'uniform float oro328;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if (oro328 >= 0.) {
        float barrido = 1. - smoothstep(.01,.18,abs(vMapUv.x+.26*vMapUv.y-oro328));
        outgoingLight += vec3(.9,.65,.25)*barrido*(1.-diffuseColor.a);
      }
      #include <opaque_fragment>`,
      );
  };
}
