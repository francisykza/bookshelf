// 1.171 · La librería en miniatura en la app: qué fase tienes y cómo se pone al día el piso recordado.
import { describe, expect, it } from 'vitest';
import { miniaturaAlDia, miniaturaDe } from '../miniatura';

describe('la fase', () => {
  it('la de tu inventario, o ninguna', () => {
    expect(miniaturaDe({ copias: { sillon: 2 } })).toBe(null);
    expect(miniaturaDe({ copias: { 'libreria-miniatura-tres': 1 } })).toBe('libreria-miniatura-tres');
    expect(miniaturaDe(null)).toBe(null);
  });
  it('el piso recordado se pone al día, colocada o aparcada; si no hay nada que cambiar, el mismo', () => {
    const room = {
      items: [
        { uid: 1, id: 'sillon' },
        { uid: 2, id: 'libreria-miniatura-dos', x: 1, y: 2 },
      ],
      ocultos: [{ uid: 3, id: 'libreria-miniatura-dos' }],
    };
    const al = miniaturaAlDia(room, 'libreria-miniatura-tres');
    expect(al.items[1]).toEqual({ uid: 2, id: 'libreria-miniatura-tres', x: 1, y: 2 });
    expect(al.ocultos[0].id).toBe('libreria-miniatura-tres');
    expect(al.items[0]).toBe(room.items[0]);
    expect(miniaturaAlDia(al, 'libreria-miniatura-tres')).toBe(al);
    expect(miniaturaAlDia(room, null)).toBe(room);
  });
});

// 1.172 · Las miniaturas en cola (docs/qa/miniaturas-cola.md): cada una es su serie y se pone al día sin tocar las demás.
describe('la cola', () => {
  it('una fase por serie; la de la serie más avanzada en la cola es la reciente', async () => {
    const { miniaturasDe, colaDe, faseDe, serieDe } = await import('../miniatura');
    const inv = { copias: { 'libreria-miniatura': 1, 'casa-victoriana-miniatura-dos': 1, 'barco-botella-miniatura-uno': 0, sillon: 1 } };
    expect(miniaturasDe(inv).sort()).toEqual(['casa-victoriana-miniatura-dos', 'libreria-miniatura']);
    expect(miniaturaDe(inv)).toBe('casa-victoriana-miniatura-dos');
    expect(faseDe('casa-victoriana-miniatura-dos')).toBe(2);
    expect(serieDe('barco-botella-miniatura')).toBe('barco');
    expect(faseDe('barco-botella-miniatura')).toBe(6);
    expect(colaDe('barco-botella-miniatura-tres').acabada).toBe('acabado');
  });
  it('con una lista, cada fase vieja pasa a la de su serie y la librería acabada se queda', () => {
    const room = {
      items: [
        { uid: 1, id: 'libreria-miniatura' },
        { uid: 2, id: 'casa-victoriana-miniatura-uno' },
      ],
    };
    const al = miniaturaAlDia(room, ['libreria-miniatura', 'casa-victoriana-miniatura-dos']);
    expect(al.items[0]).toBe(room.items[0]);
    expect(al.items[1].id).toBe('casa-victoriana-miniatura-dos');
    expect(al.ocultos).toBeUndefined();
    expect(miniaturaAlDia(room, ['barco-botella-miniatura-uno'])).toBe(room);
  });
});

// 1.172 · Las vitrinas de las miniaturas: enseñan una fase por miniatura empezada, y las demás tapadas
describe('las vitrinas', () => {
  it('las piezas de una cuenta dicen qué fases enseñan sus vitrinas', async () => {
    const { fasesDePiezas } = await import('../vitrinaMiniaturas');
    expect(fasesDePiezas(0)).toEqual([]);
    expect(fasesDePiezas(3)).toEqual(['libreria-miniatura-tres']);
    expect(fasesDePiezas(6)).toEqual(['libreria-miniatura']);
    expect(fasesDePiezas(8)).toEqual(['libreria-miniatura', 'casa-victoriana-miniatura-dos']);
    expect(fasesDePiezas(18)).toEqual(['libreria-miniatura', 'casa-victoriana-miniatura', 'barco-botella-miniatura']);
    expect(fasesDePiezas(undefined)).toEqual([]);
    expect(fasesDePiezas(20)).toEqual(['libreria-miniatura', 'casa-victoriana-miniatura', 'barco-botella-miniatura', 'torre-dragon-miniatura-dos']);
    expect(fasesDePiezas(30)).toEqual(['libreria-miniatura', 'casa-victoriana-miniatura', 'barco-botella-miniatura', 'torre-dragon-miniatura', 'bar-sotano-miniatura']);
    expect(fasesDePiezas(99)).toHaveLength(5);
  });
  it('en una visita enseñan las de quien te recibe, y al salir otra vez las tuyas; con más miniaturas, más dibujo', async () => {
    const { SHAPES_VITRINAS, verVitrinaDe, enVitrina, fasesDePiezas } = await import('../vitrinaMiniaturas');
    const { recordarMiniatura } = await import('../miniatura');
    recordarMiniatura(['libreria-miniatura-dos']);
    expect(enVitrina()).toEqual(['libreria-miniatura-dos']);
    verVitrinaDe(fasesDePiezas(30));
    expect(enVitrina()).toHaveLength(5);
    const llena = SHAPES_VITRINAS['vitrina-miniaturas']([110, 70, 46]).length;
    verVitrinaDe([]);
    const vacia = SHAPES_VITRINAS['vitrina-miniaturas']([110, 70, 46]).length;
    expect(llena).toBeGreaterThan(vacia + 100);
    verVitrinaDe(null);
    expect(enVitrina()).toEqual(['libreria-miniatura-dos']);
    for (const f of Object.values(SHAPES_VITRINAS)) expect(f([110, 70, 46]).every((b) => b.b.length === 6 && b.b[2] >= 0)).toBe(true);
  });
  it('1.177 · cada expositor tiene sitio para las cinco, y cada una cabe en su balda sin salirse del mueble', async () => {
    const { aBalda, anchoMiniatura, colocacionEnVitrina, miniaturaAcabada, sitiosDe, VITRINAS } = await import('../vitrinaMiniaturas');
    const { CATALOG } = await import('../catalog');
    const { COLA } = await import('../miniatura');
    expect(anchoMiniatura('dragon')).toBe(2);
    expect(anchoMiniatura('bar')).toBe(1);
    for (const id of VITRINAS) {
      const lista = sitiosDe(id);
      expect(lista.map((x) => x.serie).sort()).toEqual(COLA.map((c) => c.serie).sort());
      const mueble = CATALOG.find((c) => c.id === id);
      const cajas = lista.flatMap((x) => miniaturaAcabada(x.serie).map((b) => aBalda(b, colocacionEnVitrina(id, x.serie)).b));
      for (const [x0, y0, z0, x1, y1] of cajas) {
        expect(x0).toBeGreaterThanOrEqual(0);
        expect(x1).toBeLessThanOrEqual(mueble.w);
        expect(y0).toBeGreaterThanOrEqual(0);
        expect(y1).toBeLessThanOrEqual(mueble.d);
        expect(z0).toBeGreaterThanOrEqual(0);
      }
      // Ninguna se monta encima de otra en la misma balda
      for (const a of lista)
        for (const b of lista) {
          if (a === b || Math.abs(a.z - b.z) > 0.01) continue;
          const ra = (anchoMiniatura(a.serie) * a.s) / 2;
          const rb = (anchoMiniatura(b.serie) * b.s) / 2;
          expect(Math.abs(a.cx - b.cx)).toBeGreaterThanOrEqual(ra + rb);
        }
    }
  });
});
