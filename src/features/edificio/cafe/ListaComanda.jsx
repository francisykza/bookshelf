// 1.247 · La comanda, como una lista de misión (Francisco, 13-12-2026; SPEC §247.6): un renglón por cosa, con su icono y su ✓ en
// cuanto queda como lo pidió. Plegada (a mitad de un gesto) son solo los iconos en fila. La frase entera la leen los lectores de
// pantalla; el excéntrico sigue con sus acertijos.
import { PixelArt } from './PixelArt';

/** `cosas`: [{ id, texto, icono, hecho, ahora }]. */
export function ListaComanda({ cosas }) {
  return (
    <ul className="cf3-comanda__lista" aria-label="Lo que ha pedido">
      {cosas.map((c) => (
        <li key={c.id} data-parte={c.id} data-hecho={c.hecho ? 'true' : undefined} data-ahora={c.ahora ? 'true' : undefined}>
          <span className="cf3-comanda__icono" aria-hidden="true">
            {c.icono && <PixelArt icono={c.icono} />}
            {c.hecho && <span className="cf3-comanda__ok">✓</span>}
          </span>
          <span className="cf3-comanda__cosa">{c.texto}</span>
          {c.hecho && <span className="px-sr">, hecho</span>}
        </li>
      ))}
    </ul>
  );
}
