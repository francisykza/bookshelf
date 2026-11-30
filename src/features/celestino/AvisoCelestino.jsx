// 1.179 · Don Celestino avisa de tus encargos (Francisco, 30-11-2026, «Sí, así»): cuando el servidor cuenta una misión del día
// (MisionesSync → oirMisiones), estés donde estés de la app, asoma arriba un papelito con su pose (se alegra; con la última del
// día, salta) y lo que has hecho. No se toca ni tapa nada (los toques pasan a través), se va solo y no suena. La pieza de la
// miniatura la sigue contando Libo en tu piso; aquí, solo las misiones.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { oirMisiones } from '../edificio/misionesDia';
import { AVISO_MS, hayCelestinoEnEsquina, textoDelAviso } from './aviso';
import { poseCelestinoUrl, poseDelAviso } from './poses';
import './encargos.css';

export function AvisoCelestino() {
  const [aviso, setAviso] = useState(null);
  const reloj = useRef(0);
  useEffect(
    () =>
      oirMisiones((evento) => {
        const a = textoDelAviso(evento);
        // En tu piso lo dice él asomándose (CelestinoRincon.jsx)
        if (!a || hayCelestinoEnEsquina()) return undefined;
        clearTimeout(reloj.current);
        setAviso({ ...a, id: Date.now() });
        reloj.current = setTimeout(() => setAviso(null), AVISO_MS);
        return undefined;
      }),
    [],
  );
  useEffect(() => () => clearTimeout(reloj.current), []);
  if (!aviso) return null;
  // Encima de todo (los paneles van en su propia capa), sin quitarle el foco a nadie
  return createPortal(
    <div key={aviso.id} className="cel-aviso" role="status" aria-live="polite" data-pose={poseDelAviso(aviso)}>
      <img className="cel-aviso__pose" src={poseCelestinoUrl(poseDelAviso(aviso))} alt="" width={74} height={60} draggable={false} />
      <p>
        <strong>{aviso.titulo}</strong>
        <span>{aviso.texto}</span>
        <small>Don Celestino</small>
      </p>
    </div>,
    document.body,
  );
}
