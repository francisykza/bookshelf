import { useMemo } from 'react';
import { EDITIONS } from '../../domain/books';
import { langCode, languageName } from '../../domain/bookSearch';

export function FiltrosLectura({ books, valor, cambiar }) {
  const campo = (k, label, opciones) => (
    <label>
      {label}
      <select value={valor[k] || ''} onChange={(e) => cambiar({ ...valor, [k]: e.target.value })}>
        <option value="">Cualquiera</option>
        {opciones.map(([id, texto]) => (
          <option key={id} value={id}>
            {texto}
          </option>
        ))}
      </select>
    </label>
  );
  const idiomas = useMemo(
    () =>
      [...new Set([...books.map((b) => langCode(b.language)), valor.idioma].filter(Boolean))].sort((a, b) =>
        languageName(a).localeCompare(languageName(b), 'es'),
      ),
    [books, valor.idioma],
  );
  const formatos = useMemo(() => [...new Set([...books.map((b) => b.editionType), valor.formato].filter(Boolean))], [books, valor.formato]);
  return (
    <div className="lit-lectura">
      {campo(
        'formato',
        'Formato',
        formatos.map((id) => [id, EDITIONS[id]?.short || id]),
      )}
      {campo(
        'idioma',
        'Idioma',
        idiomas.map((id) => [id, languageName(id)]),
      )}
      {campo('paginas', 'Páginas', [
        ['corto', 'Menos de 200'],
        ['medio', '200 a 399'],
        ['largo', '400 o más'],
        ['sin', 'Sin total'],
      ])}
      {campo('estrellas', 'Valoración', [
        ['5', '5 estrellas'],
        ['4', '4 o más'],
        ['3', '3 o más'],
        ['sin', 'Sin valorar'],
      ])}
      <label>
        <input type="checkbox" checked={!!valor.favoritos} onChange={(e) => cambiar({ ...valor, favoritos: e.target.checked })} />
        Favoritos
      </label>
      <label>
        <input type="checkbox" checked={!!valor.notas} onChange={(e) => cambiar({ ...valor, notas: e.target.checked })} />
        Con notas o citas
      </label>
    </div>
  );
}
