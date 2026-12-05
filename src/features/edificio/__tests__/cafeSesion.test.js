// 1.207 · El café que no se queda colgado al guardar: la sesión caducada se renueva y se repite; los cortes de red, dichos claro.
import { describe, expect, it, vi } from 'vitest';
import { conSesionAlDia, esSesionCaducada, esSinRed } from '../../../services/sesionAlDia';
import { errorCafe } from '../cafe/cafeService';

const caducada = { error: { code: 'PGRST301', message: 'JWT expired' }, data: null };
const bien = { error: null, data: { ok: true } };

function falso(respuestas, refresco = { error: null }) {
  const rpc = vi.fn(async () => respuestas.shift());
  const refreshSession = vi.fn(async () => refresco);
  return { sb: { rpc, auth: { refreshSession }, from: function () { return this; } }, rpc, refreshSession };
}

describe('la sesión, al día', () => {
  it('con la sesión caducada, la renueva y repite la llamada una vez', async () => {
    const { sb, rpc, refreshSession } = falso([caducada, bien]);
    const res = await conSesionAlDia(sb).rpc('cafe_entregar', { dia: '2026-12-05' });
    expect(res).toBe(bien);
    expect(refreshSession).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(rpc.mock.calls[1]).toEqual(['cafe_entregar', { dia: '2026-12-05' }, undefined]);
  });

  it('si no se puede renovar, devuelve el error de antes sin repetir', async () => {
    const { sb, rpc } = falso([caducada], { error: { message: 'refresh_token_not_found' } });
    expect(await conSesionAlDia(sb).rpc('cafe_entregar', {})).toBe(caducada);
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it('cualquier otro error no se repite (podría cobrarse dos veces)', async () => {
    const red = { error: { code: '', message: 'TypeError: Load failed' }, data: null };
    const { sb, rpc, refreshSession } = falso([red]);
    expect(await conSesionAlDia(sb).rpc('cafe_comprar', {})).toBe(red);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(refreshSession).not.toHaveBeenCalled();
  });

  it('el resto del cliente sigue igual, y es siempre el mismo envoltorio', () => {
    const { sb } = falso([]);
    const env = conSesionAlDia(sb);
    expect(env.from()).toBe(sb);
    expect(conSesionAlDia(sb)).toBe(env);
  });

  it('reconoce los cortes de red de cada navegador y la sesión caducada', () => {
    for (const m of ['TypeError: Failed to fetch', 'TypeError: Load failed', 'NetworkError when attempting to fetch resource.']) expect(esSinRed(new Error(m))).toBe(true);
    expect(esSinRed(new Error('cafe:servido'))).toBe(false);
    expect(esSesionCaducada({ message: 'JWT expired' })).toBe(true);
    expect(esSesionCaducada({ code: '42501', message: 'permission denied' })).toBe(false);
  });

  it('el café lo dice en sus palabras, sin el «No se ha podido guardar» para todo', () => {
    expect(errorCafe(new Error('TypeError: Load failed'))).toMatch(/cortado la conexión/);
    expect(errorCafe(Object.assign(new Error('JWT expired'), { code: 'PGRST301' }))).toMatch(/sesión ha caducado/);
    expect(errorCafe(new Error('cafe:servido'))).toBe('A este cliente ya lo has atendido hoy.');
    expect(errorCafe(new Error('algo raro'))).toBe('No se ha podido guardar. Vuelve a intentarlo.');
  });
});
