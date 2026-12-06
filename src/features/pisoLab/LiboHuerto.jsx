// 1.213 · Libo asoma en el huerto y en el herbario (liboDelHuerto.js decide la pose y la frase). Respeta su modo: si está
// «descansando» (Ajustes de Libo), no sale. Solo es un dibujo y una frase; lo importante ya lo dice la hoja.
import { poseUrl } from "../libo/poses";

export function LiboHuerto({ pose, texto, donde = "pie" }) {
  return (
    <div className="hue-libo" data-donde={donde} data-pose={pose}>
      <img
        src={poseUrl(pose)}
        alt=""
        width="84"
        height="80"
        draggable="false"
      />
      <p className="hue-libo__dice">
        <b>Libo</b> {texto}
      </p>
    </div>
  );
}
