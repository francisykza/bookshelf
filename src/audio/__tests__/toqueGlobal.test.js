// 1.180 · El toque global: solo suena si nada ha sonado desde que empezó el toque (un toque, un sonido).
import { describe, expect, it } from 'vitest';
import { debeSonarToque, marcarSonido, TOCABLE, ultimoSonido } from '../toqueGlobal';

describe('toque global', () => {
  it('suena si no ha sonado nada desde que bajó el dedo', () => {
    expect(debeSonarToque({ desde: 1000, ultimo: -Infinity })).toBe(true);
    expect(debeSonarToque({ desde: 1000, ultimo: 400 })).toBe(true);
  });

  it('se calla si el control ya tenía su sonido (sonó al bajar el dedo o con el clic)', () => {
    expect(debeSonarToque({ desde: 1000, ultimo: 1000 })).toBe(false);
    expect(debeSonarToque({ desde: 1000, ultimo: 1040 })).toBe(false);
    // Unos milisegundos antes, por el redondeo de los relojes, también cuenta como del mismo toque
    expect(debeSonarToque({ desde: 1000, ultimo: 997 })).toBe(false);
  });

  it('apunta el último sonido sin volver atrás', () => {
    marcarSonido(5000);
    marcarSonido(4000);
    expect(ultimoSonido()).toBe(5000);
  });

  it('suenan los controles, no los campos de texto', () => {
    for (const sel of ['button', 'a[href]', '[role="button"]', '[role="tab"]', '[role="switch"]', 'input[type="checkbox"]', 'summary']) expect(TOCABLE).toContain(sel);
    expect(TOCABLE).not.toMatch(/input\[type="text"\]|textarea|input,/);
  });
});
