// 1.179 · Las poses de don Celestino y lo que dice en sus encargos.
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { POSES, poseCelestinoUrl, poseDeEncargos, poseDelAviso, retratoCelestinoUrl, saludoDelAsomo, saludoDeEncargos } from '../poses';

describe('don Celestino', () => {
  it('cada pose tiene su imagen recortada, y una pose desconocida es leer', () => {
    expect(POSES).toHaveLength(22);
    for (const p of POSES) expect(existsSync(`public${poseCelestinoUrl(p)}`)).toBe(true);
    expect(poseCelestinoUrl('nada')).toBe('/assets/celestino/poses/lee.webp');
    expect(existsSync(`public${retratoCelestinoUrl(640)}`)).toBe(true);
    expect(existsSync(`public${retratoCelestinoUrl(320)}`)).toBe(true);
  });

  it('la pose de sus encargos: tres hechas salta, de noche duerme, al abrir saluda, de mañana café y si no lee', () => {
    expect(poseDeEncargos({ hora: 2, hechas: 3 })).toBe('salta');
    expect(poseDeEncargos({ hora: 23, hechas: 1, recienAbierta: true })).toBe('duerme');
    expect(poseDeEncargos({ hora: 9, hechas: 0, recienAbierta: true })).toBe('saluda');
    expect(poseDeEncargos({ hora: 9, hechas: 1 })).toBe('cafe');
    expect(poseDeEncargos({ hora: 17, hechas: 2 })).toBe('lee');
  });

  it('su aviso: se alegra con una y salta con la última', () => {
    expect(poseDelAviso({ hechas: 1 })).toBe('celebra');
    expect(poseDelAviso({ hechas: 3 })).toBe('salta');
  });

  it('al asomarse dice cuántos encargos quedan y que tocándole te los enseña', () => {
    expect(saludoDelAsomo({ quedan: 3, total: 3 })).toMatch(/tres encargos para hoy\. Tócame/);
    expect(saludoDelAsomo({ quedan: 2, total: 3 })).toMatch(/Te quedan 2 encargos/);
    expect(saludoDelAsomo({ quedan: 1, total: 3 })).toMatch(/Solo te queda un encargo\. Tócame y te lo enseño/);
  });

  it('lo que dice va con lo que llevas', () => {
    expect(saludoDeEncargos({ hora: 9, hechas: 0 })).toMatch(/Buenos días/);
    expect(saludoDeEncargos({ hora: 15, hechas: 2 })).toMatch(/queda uno/);
    expect(saludoDeEncargos({ hora: 15, hechas: 3 })).toMatch(/tres encargos/);
  });
});
