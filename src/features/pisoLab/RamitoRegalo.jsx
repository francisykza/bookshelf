// 1.214 · Un ramito de tu huerto, en la hoja «Un regalo» de la visita (Francisco, 6-12-2026: «Al cosechar entera»; se regala uno
// al día a un amigo o a un vecino, le llega envuelto y queda como adorno). Va aparte del mueble del día: se puede dejar los dos.
// Solo sale si tienes la terracita; los ramitos que guardas (de cada cosecha entera) y el día los cuenta el servidor
// (20270125120000_huerto_sobres_ramitos.sql).
import { useEffect, useMemo, useState } from "react";
import { ORDEN_PLANTAS, PLANTAS, muebleDeRamito } from "../edificio/huerto";
import { cargarHuerto, regalarRamito } from "../edificio/service";
import { todayKey } from "../edificio/dailyMissions";
import { renderThumb } from "../edificio/render";
import { Button } from "../../components/ui";

const LADO = 48;

export function RamitoRegalo({ paraId, alias }) {
  const [h, setH] = useState(null);
  const [elegido, setElegido] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [hecho, setHecho] = useState("");

  useEffect(() => {
    let off = false;
    cargarHuerto(todayKey()).then(
      (x) => !off && setH(x),
      () => {},
    );
    return () => {
      off = true;
    };
  }, []);

  const tengo = useMemo(
    () => ORDEN_PLANTAS.filter((id) => (h?.ramitos?.[id] ?? 0) > 0),
    [h],
  );
  const thumbs = useMemo(() => {
    const t = {};
    for (const id of tengo)
      t[id] = renderThumb(muebleDeRamito(id), 0, LADO, null, 90).toDataURL();
    return t;
  }, [tengo]);

  if (!paraId || !h?.terraza) return null;

  const dejar = async () => {
    if (!elegido || busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await regalarRamito(paraId, elegido, todayKey());
      setH(r);
      setHecho(
        `Le has dejado un ramito de ${PLANTAS[elegido].nombre.toLowerCase()}. Le llegará envuelto a su piso. Mañana podrás regalar otro.`,
      );
      setElegido(null);
    } catch (e) {
      setError(`No se ha podido dejar: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  let cuerpo;
  if (hecho || h.ramitoHoy) {
    cuerpo = (
      <p className="vh-ramitos__dice" role="status" aria-live="polite">
        {hecho || "Hoy ya has regalado tu ramito. Mañana, otro."}
      </p>
    );
  } else if (!tengo.length) {
    cuerpo = (
      <p className="vh-ramitos__dice">
        Cuando cosechas entera una planta de tu huerto, guardas un ramito para
        regalar.
      </p>
    );
  } else {
    cuerpo = (
      <>
        <div
          className="vh-muebles"
          role="group"
          aria-label="Elige qué ramito dejarle"
        >
          {tengo.map((id) => (
            <button
              key={id}
              type="button"
              className="vh-mueble"
              aria-pressed={elegido === id}
              aria-label={`Ramito de ${PLANTAS[id].nombre.toLowerCase()} (tienes ${h.ramitos[id]})`}
              onClick={() => {
                setElegido(id);
                setError("");
              }}
            >
              <img src={thumbs[id]} alt="" width={LADO} height={LADO} />
              <span>{PLANTAS[id].nombre}</span>
              <b aria-hidden="true">×{h.ramitos[id]}</b>
            </button>
          ))}
        </div>
        {error && (
          <p className="vh-error" role="alert">
            {error}
          </p>
        )}
        <Button
          ancho
          className="vh-ramitos__accion"
          disabled={!elegido || busy}
          onClick={dejar}
        >
          {busy ? "Envolviendo…" : "Dejarle el ramito"}
        </Button>
      </>
    );
  }

  return (
    <section className="vh-ramitos" aria-label={`Un ramito para ${alias}`}>
      <h3 className="vh-ramitos__titulo">
        <span aria-hidden="true">✿</span> Y un ramito de tu huerto
      </h3>
      {cuerpo}
    </section>
  );
}
