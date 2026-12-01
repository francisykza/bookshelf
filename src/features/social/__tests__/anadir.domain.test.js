// 1.183 · Amigos en un sitio y con un verbo (docs/qa/app-intuitiva.md §5): qué es cada persona para ti, «Ahora no», el enlace
// `#amigo=`, el aviso «quiere ser tu amigo» y lo que dice Libo.
import { describe, expect, it } from 'vitest';
import { AMIGO_KEY, ahoraNo, amigoDeHash, amigoPendiente, codigoBonito, codigoLimpio, decirAhoraNo, enlaceAmigo, guardarAmigoPendiente, olvidarAmigoPendiente, quierenSer, relacionCon } from '../amigos/anadir';
import { avisosDe, fraseDe } from '../avisos/avisos';
import { sugerenciasDeAmigos, textoPlano } from '../../libo/sugerencias';

const memoria = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};

const D = {
  amigos: [{ user_id: 'b', alias: 'Bruno' }],
  esperando: [{ user_id: 'e', alias: 'Elena' }],
  solicitudes: [
    { user_id: 'd', alias: 'Dani', desde: '2026-11-30T10:00:00.000Z' },
    { user_id: 'f', alias: 'Fede', desde: '2026-11-29T10:00:00.000Z' },
  ],
};

describe('relacionCon', () => {
  it('dice qué es alguien para ti con lo que trae amigos_panel', () => {
    expect(relacionCon(D, 'a', 'a')).toBe('yo');
    expect(relacionCon(D, 'b', 'a')).toBe('amigo');
    expect(relacionCon(D, 'e', 'a')).toBe('esperando');
    expect(relacionCon(D, 'd', 'a')).toBe('quiere');
    expect(relacionCon(D, 'z', 'a')).toBe('nuevo');
    expect(relacionCon(null, 'z', 'a')).toBe('nuevo');
  });
});

describe('«Ahora no»', () => {
  it('se guarda por cuenta en el dispositivo y quita a esa persona de «Quiere ser tu amigo»', () => {
    const s = memoria();
    expect(quierenSer(D.solicitudes, 'a', s).map((p) => p.user_id)).toEqual(['d', 'f']);
    decirAhoraNo('a', 'd', s);
    expect([...ahoraNo('a', s)]).toEqual(['d']);
    expect(quierenSer(D.solicitudes, 'a', s).map((p) => p.user_id)).toEqual(['f']);
    // Otra cuenta en el mismo dispositivo no lo hereda
    expect(quierenSer(D.solicitudes, 'otra', s)).toHaveLength(2);
  });
  it('sin almacenamiento (o con basura dentro) no rompe nada', () => {
    const roto = { getItem: () => '{no', setItem: () => {}, removeItem: () => {} };
    expect(ahoraNo('a', roto).size).toBe(0);
    expect(quierenSer(D.solicitudes, 'a', null)).toHaveLength(2);
    expect(() => decirAhoraNo('a', 'd', null)).not.toThrow();
  });
});

describe('el enlace de amigo', () => {
  it('lleva el código sin guion y se lee con o sin él', () => {
    expect(enlaceAmigo('ANAK7Q2M', 'https://libotown.es')).toBe('https://libotown.es/#amigo=ANAK7Q2M');
    expect(amigoDeHash('#amigo=ANAK7Q2M')).toBe('ANAK7Q2M');
    expect(amigoDeHash('#amigo=anak-7q2m')).toBe('ANAK7Q2M');
    expect(amigoDeHash('#llave=ANAK7Q2M')).toBeNull();
    // Letras que se confunden (I, O, 1, 0) no forman un código
    expect(amigoDeHash('#amigo=ANAK7Q10')).toBeNull();
    expect(amigoDeHash('')).toBeNull();
    expect(codigoBonito('ANAK7Q2M')).toBe('ANAK-7Q2M');
    expect(codigoLimpio(' elen-az23 ')).toBe('ELENAZ23');
  });
  it('se guarda siete días hasta que se puede usar', () => {
    const s = memoria();
    const t = Date.parse('2026-12-01T10:00:00.000Z');
    guardarAmigoPendiente('ANAK7Q2M', s, t);
    expect(amigoPendiente(s, t + 6 * 86400000)).toBe('ANAK7Q2M');
    expect(amigoPendiente(s, t + 8 * 86400000)).toBeNull();
    expect(s.getItem(AMIGO_KEY)).toBeNull();
    guardarAmigoPendiente('ANAK7Q2M', s, t);
    olvidarAmigoPendiente(s);
    expect(amigoPendiente(s, t)).toBeNull();
  });
});

describe('el aviso y Libo', () => {
  it('«quiere ser tu amigo» llega a Avisos y lleva a Amigos, sin los «Ahora no»', () => {
    const lista = avisosDe({ amigos: { solicitudes: D.solicitudes }, ahoraNo: new Set(['f']) });
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ id: 'amigo:d', tipo: 'amigo', de: 'd', alias: 'Dani', destino: 'amigos' });
    expect(fraseDe(lista[0])).toBe('quiere ser tu amigo.');
  });
  it('Libo lo cuenta, con «Ahora no»', () => {
    const [s] = sugerenciasDeAmigos({ solicitudes: D.solicitudes.slice(0, 1) }, [], '2026-12-01');
    expect(s.id).toBe('amigo-quiere:d');
    expect(textoPlano(s.partes)).toBe('Dani quiere ser tu amigo. Si le añades, veréis qué leéis y os podréis regalar cosas.');
    expect(s.acciones.map((a) => a.ir)).toEqual(['amigos', 'callar']);
  });
});
