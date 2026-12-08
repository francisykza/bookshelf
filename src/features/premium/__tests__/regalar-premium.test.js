// 1.232 · Lo de la colección premium no se regala (Francisco, 8-12-2026: «No se regala»): ni aunque tengas dos copias libres.
import { describe, expect, it } from 'vitest';
import { giftable } from '../../edificio/VecinoMesa';
import { CATALOG } from '../../edificio/catalog';

describe('regalar lo premium', () => {
  it('la colección premium no sale entre lo que puedes regalar; un mueble cualquiera, sí', () => {
    const premium = CATALOG.filter((c) => c.premium).map((c) => c.id);
    expect(premium.length).toBeGreaterThan(0);
    const inventory = { copias: Object.fromEntries([...premium, 'puf'].map((id) => [id, 2])) };
    const ids = giftable(inventory, { items: [] }).map((x) => x.c.id);
    expect(ids).toContain('puf');
    for (const id of premium) expect(ids).not.toContain(id);
  });
});
