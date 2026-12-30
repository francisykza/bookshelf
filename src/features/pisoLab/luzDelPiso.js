// Luz de la ventana en coordenadas del piso. Cambiar la cámara no mueve la sombra.
// Las componentes son avance por altura, deriva lateral, intensidad de lámpara y tono del reflejo.
const horas = {
  alba: [1.95, -0.29, 0.24, [0.55, 0.23, 0.16]],
  dia: [1.42, 0.18, 0, [0.53, 0.39, 0.22]],
  tarde: [2.1, 0.33, 0.55, [0.64, 0.22, 0.04]],
  noche: [1.65, 0.075, 1, [0.065, 0.12, 0.34]],
};

export function luzDelPiso({ ventanas, lamps, pane, Vector3, Color }) {
  const direccion = { value: new Vector3() },
    reflejo = { value: new Color() },
    avance = { value: 1 };
  const cristales = ventanas.map((v) => new Vector3(v.a + (pane.x0 + pane.x1) / 2, v.pared === 'fondo' ? 0 : 1, (pane.z0 + pane.z1) / 2));
  const focos = lamps.map((l) => l.at);
  const anteriores = new Map();
  let desde, hasta;
  function fijar(hora, clima = 'despejado', estacion = '') {
    const [fondo, lado, luz, color] = horas[hora];
    direccion.value.set(fondo, lado, luz);
    reflejo.value.setRGB(...color).multiplyScalar(clima === 'lluvia' ? 0.09 : clima === 'nublado' ? 0.38 : 1);
    if (estacion && hora !== 'noche') {
      const matiz = { primavera: [1, 0.83, 1.28], verano: [1.08, 1.05, 0.92], otono: [1.15, 0.76, 0.55], invierno: [0.71, 0.91, 1.34] };
      reflejo.value.multiply(new Color(...matiz[estacion]));
    }
    desde = hasta = null;
    avance.value = 1;
    for (const [m, u] of anteriores) u.value = m.map;
  }
  function estado() {
    return { dir: direccion.value.clone(), color: reflejo.value.clone(), mapas: new Map([...anteriores.keys()].map((m) => [m, m.map])) };
  }
  function animar(t) {
    const k = t * t * (3 - 2 * t);
    direccion.value.lerpVectors(desde.dir, hasta.dir, k);
    reflejo.value.lerpColors(desde.color, hasta.color, k);
    avance.value = k;
    if (t === 1) {
      for (const [m, u] of anteriores) u.value = m.map;
      desde = hasta = null;
    }
  }
  function iniciar(inicio) {
    desde = inicio;
    hasta = estado();
    for (const [m, u] of anteriores) u.value = inicio.mapas.get(m) ?? m.map;
    animar(0);
  }
  // Reutiliza el material y su profundidad. No hay planos flotantes ni pasadas de sombras.
  function preparar(material, { proyectar = false, fundir = false, pantalla = false, satinado = false, laton = false } = {}) {
    const otro = { value: null };
    if (fundir) anteriores.set(material, otro);
    material.customProgramCacheKey = () => ['luz327', proyectar, fundir, pantalla, satinado, laton, cristales.length, focos.length].join('/');
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        direccion327: direccion,
        reflejo327: reflejo,
        mezcla327: avance,
        anterior327: otro,
        ventanas327: { value: cristales },
        focos327: { value: focos },
      });
      let cabecera = 'uniform vec3 direccion327;\n';
      if (fundir) {
        cabecera += 'uniform float mezcla327; uniform sampler2D anterior327;\n';
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          'diffuseColor *= mezcla327 >= 1. ? texture2D(map,vMapUv) : mix(texture2D(anterior327,vMapUv),texture2D(map,vMapUv),mezcla327);',
        );
      }
      if (pantalla)
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
       outgoingLight *= vec3(1.,.98,.96) + direccion327.z*vec3(.46,.13,-.19);
       #include <opaque_fragment>`,
        );
      if (proyectar) {
        const varying = 'varying vec3 punto327;\n';
        shader.vertexShader =
          varying + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npunto327=(modelMatrix*vec4(position,1.)).xyz;');
        cabecera += varying + 'uniform vec3 reflejo327;\n';
        if (cristales.length) cabecera += 'uniform vec3 ventanas327[' + cristales.length + '];\n';
        if (focos.length) cabecera += 'uniform vec3 focos327[' + focos.length + '];\n';
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
         vec3 p327=floor(punto327*32.)/32.;
         // Acortamos el dibujo en el suelo para que se vea desde el sillón.
         float sol327=0.;
         ${
           cristales.length
             ? `for(int i=0;i<${cristales.length};i++){
           vec3 ventana=ventanas327[i];
           vec2 plano=mix(p327.xz,p327.zx,ventana.y);
           vec2 uv=abs(vec2(plano.x-ventana.x-plano.y*direccion327.y,p327.y+plano.y*${material.isMeshLambertMaterial ? '2.45' : '1.'}/direccion327.x-ventana.z));
           vec2 borde=vec2(${(pane.x1 - pane.x0) / 2},${(pane.z1 - pane.z0) / 2})-uv;
           float d=min(min(borde.x,borde.y),min(uv.x,uv.y)-.044);
           sol327=max(sol327,smoothstep(-.032,.04,d));
         }`
             : ''
         }
         float calor327=0.;
         ${
           focos.length
             ? `for(int i=0;i<${focos.length};i++){
           vec2 delta=p327.xz-focos327[i].xz;
           float halo=max(0.,1.-dot(delta,delta)/16.);
           calor327=max(calor327,halo*halo);
         }`
             : ''
         }
         vec3 brillo327=sol327*reflejo327+calor327*direccion327.z*vec3(.31,.125,.024);
         outgoingLight+=brillo327*(.23+diffuseColor.rgb);
         #include <opaque_fragment>`,
        );
      }
      // La veta y el metal responden al encuadre, incluso al acercar la cámara.
      if (satinado || laton) {
        const vista = 'varying vec3 vista328;\n';
        shader.vertexShader = vista + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvista328 = -mvPosition.xyz;');
        cabecera += vista;
        shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
          vec3 ojo328=normalize(vista328);
          float foco328 = 1.-smoothstep(.0, ${laton ? '.16' : '.38'}, abs(ojo328.x + .21*ojo328.y + .22 + .18*viewMatrix[0][2]));
          ${laton ? 'outgoingLight += vec3(.30,.17,.045) * (.18+.82*foco328) * (.32+direccion327.z);'
            : 'outgoingLight += vec3(.079,.048,.024)*foco328*(.42+diffuseColor.rgb)*(1.-.4*direccion327.z);'}
          #include <opaque_fragment>`);
      }
      shader.fragmentShader = cabecera + shader.fragmentShader;
    };
    return otro;
  }
  return { preparar, fijar, estado, iniciar, animar };
}
