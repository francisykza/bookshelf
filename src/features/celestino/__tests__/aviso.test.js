// 1.179 · Lo que dice don Celestino al contar una misión del día.
import { describe, expect, it } from 'vitest';
import { missionsOf } from '../../edificio/dailyMissions';
import { celestinoEnEsquina, hayCelestinoEnEsquina, textoDelAviso } from '../aviso';

const dia = '2026-11-30';
const [a, b, c] = missionsOf(dia).map((m) => m.id);

describe('el aviso de don Celestino', () => {
  it('una misión: cuál y sus Plumas (desde la 1.217, leer da 20 y las otras 10)', () => {
    const t = textoDelAviso({ mision: a, dia, armario: { hechas: [a] } });
    expect(a).toBe('leer');
    expect(t.titulo).toBe('¡Encargo hecho!');
    expect(t.texto).toMatch(/\+20 Plumas$/);
    expect(t.hechas).toBe(1);
    expect(textoDelAviso({ mision: b, dia, armario: { hechas: [a, b] } }).texto).toMatch(/\+10 Plumas$/);
  });

  it('con las tres, el premio del día: la prenda o, con toda la ropa, los Libocoins', () => {
    expect(textoDelAviso({ mision: c, dia, armario: { hechas: [a, b, c], nueva: 'boina' } }).titulo).toBe('¡Los tres encargos de hoy!');
    expect(textoDelAviso({ mision: c, dia, armario: { hechas: [a, b, c], tickets: 5 } }).texto).toMatch(/\+5 Libocoins/);
    // 1.214 · Y el sobre de su huerto, si llega
    expect(textoDelAviso({ mision: c, dia, armario: { hechas: [a, b, c], tickets: 5, sobre: 'menta' } }).texto).toBe('Ya tienes toda la ropa: +5 Libocoins. Y un sobre para tu huerto: una semilla de menta.');
    expect(textoDelAviso({ mision: c, dia, armario: { hechas: [a, b, c], nueva: 'boina', sobre: 'girasol' } }).texto).toMatch(/una semilla de girasol enano\.$/);
    expect(textoDelAviso({ mision: c, dia, armario: { hechas: [a, b, c], sobre: 'nada' } }).texto).not.toMatch(/sobre/);
  });

  it('mientras está en su esquina, los avisos los da él (y soltar dos veces no descuenta de más)', () => {
    expect(hayCelestinoEnEsquina()).toBe(false);
    const a = celestinoEnEsquina();
    const b = celestinoEnEsquina();
    a();
    a();
    expect(hayCelestinoEnEsquina()).toBe(true);
    b();
    expect(hayCelestinoEnEsquina()).toBe(false);
  });

  it('lo que no es de hoy no se cuenta', () => {
    expect(textoDelAviso({ mision: 'nada', dia, armario: { hechas: [] } })).toBeNull();
  });
});
