// Luz compartida en las texturas del mundo, sin volver a crear la cámara ni el atlas.
import { vecina } from './lectora337';
import { Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, BackSide, Color } from 'three';
import { atmosfera, cielo, lienzo, charcos } from './cielo336';
export function prepararExterior(scene, own, textura, centro) {
  const uniforme = { value: [0, 0, 0, 0] };
  for (const m of scene.children) {
    if (!m.material?.isMeshBasicMaterial || m.userData.foco || m.userData.luna) continue;
    m.material.onBeforeCompile = (shader) => {
      shader.uniforms.ambiente336 = uniforme;
      shader.fragmentShader =
        'uniform vec4 ambiente336;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
 vec3 original = diffuseColor.rgb;
 float sol = ambiente336.x;
 float lampara = smoothstep(.44,.9,original.r) * smoothstep(.06,.4,original.r-original.b);
 vec3 reflejo = mix(vec3(.12,.27,.39),vec3(.39,.21,.13),ambiente336.y);
 vec3 claro = original * (1.0+sol*.55) + reflejo*sol*(1.0-original)*.24;
 claro = mix(claro, original.bgr * .24 + vec3(.06,.13,.18), lampara*sol*.68);
 claro *= mix(vec3(1.),vec3(.65,.72,.92),ambiente336.z*(1.-lampara));
 claro *= mix(vec3(1.),vec3(.78,.86,.99),ambiente336.w*(1.-lampara));
 diffuseColor.rgb = claro;
 `,
        );
    };
  }
  const fondo = lienzo(1024, 256);
  const mapa = own(textura(fondo));
  const cielo3d = new Mesh(
    own(new SphereGeometry(108, 48, 20, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    own(new MeshBasicMaterial({ map: mapa, side: BackSide, depthWrite: false })),
  );
  cielo3d.position.set(centro.x, 0, centro.y);
  cielo3d.renderOrder = -1;
  scene.add(cielo3d);
  // El plano de los reflejos termina en el borde de la acera y respeta la profundidad de personas y vehículos.
  const mojado = lienzo(384, 160);
  const agua = own(textura(mojado));
  const suelo = scene.children.find((m) => m.userData.muelle);
  const { x, z, largo } = suelo.userData.muelle;
  const reflejos = new Mesh(own(new PlaneGeometry(13, largo)), own(new MeshBasicMaterial({ transparent: true, depthWrite: false, map: agua })));
  reflejos.rotation.x = -Math.PI / 2;
  reflejos.position.set(x, 0.004, z);
  scene.add(reflejos);

  const { hotel, estacion } = suelo.userData.muelle;
  const actualizar = vecina(estacion, hotel);
  const alto = hotel ? 1.86 : .92;
  const figura = new Mesh(own(new PlaneGeometry(alto*80/88,alto)),own(new MeshBasicMaterial({transparent:true,depthWrite:false,alphaTest:.02})));
  figura.position.set(x,alto*.46,hotel ? z-3.1 : z+largo/2-.14);
  figura.renderOrder=2;
  scene.add(figura);
  let pose;
  function orientarVecina(camera){
    const dx=camera.position.x-figura.position.x,dz=camera.position.z-figura.position.z;
    figura.visible=!!pose?.visible && dz>1.3;
    if(figura.visible){
      figura.rotation.y=Math.atan2(dx,dz);
      figura.material.opacity=Math.min(1,(dz-1.3)/1.5);
    }
  }
  const focos = scene.children.filter((m) => m.userData.foco);
  const luna = scene.children.find((m) => m.userData.luna);
  const original = new Color();
  const iniciarAmbiente = (host, invalidar, muelle) =>
    atmosfera(host, (p, t, fija) => {
      muelle?.(fija, t);
      uniforme.value = [p.dia, p.calido, p.estrellas, p.lluvia];
      cielo(fondo.getContext('2d'), p, t, true);
      mapa.needsUpdate = true;
      scene.background.copy(original.setRGB(...p.colores.slice(0, 3).map((v) => Math.pow(v / 255, 2.2))));
      if (luna) {
        luna.visible = p.lluvia < 1;
        luna.material.opacity = 1 - p.nubes * 0.42;
        luna.material.color.set(p.estrellas > 0.5 ? 0xffffff : 0xffe6a3);
      }
      for (const m of focos) {
        m.visible = p.luces > 0.15;
        m.material.opacity = p.luces;
      }
      reflejos.visible = p.lluvia > 0;
      if (reflejos.visible) {
        const c = mojado.getContext('2d');
        c.clearRect(0, 0, 384, 160);
        charcos(c, p, t, 0, 160);
        agua.needsUpdate = true;
      }
      invalidar();
    },(t,fija)=>{
      const estado=actualizar(t,fija);
      if (estado === pose || (!estado?.visible && !pose?.visible)) return pose?.visible;
      pose=estado;
      if(pose?.visible){
        if(!figura.material.map)figura.material.map=own(textura(pose.canvas));
        figura.material.map.needsUpdate=true;
        figura.position.x=x+pose.x;
      }
      invalidar();
      return pose?.visible;
    }, !!muelle);
  return { sky: cielo3d, iniciarAmbiente, orientarVecina };
}
