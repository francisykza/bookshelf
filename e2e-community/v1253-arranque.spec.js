import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { alEdificio } from './entrada';
import { abrirCasa } from './v190-apoyo';
import { simularCafe } from './cafeMock';
import { PLANO_INICIAL, cuenta } from '../src/features/edificio/cafe/cafeCatalogo';

const carpeta = 'qa-report/v1253-arranque';
async function foto(page, nombre) {
  mkdirSync(carpeta, { recursive: true });
  await page.screenshot({ path: carpeta + '/' + nombre + '-' + page.viewportSize().width + '.png' });
}

function observar(page) {
  const rutas = new Set();
  page.on('request', r => rutas.add(new URL(r.url()).pathname));
  return nombre => [...rutas].some(r => r.endsWith('/' + nombre + '.jsx'));
}

test('Biblioteca sin sesión y entrada al edificio bajo demanda', async ({page}) => {
  const pedido = observar(page);
  await page.goto('/');
  const abrir = page.getByRole('button', {name:'Abrir Mi biblioteca'});
  await expect(abrir).toBeVisible({timeout:20000});
  await page.waitForTimeout(3200);
  expect(pedido('EdificioPanel')).toBe(false);
  await foto(page,'entrada');
  await abrir.click();
  await expect(page.getByRole('button',{name:/El Principito/}).first()).toBeVisible();
  expect(pedido('EdificioPanel')).toBe(false);
  await foto(page,'biblioteca');
  await page.getByRole('button',{name:'A tu piso'}).click();
  await alEdificio(page);
  expect(pedido('EdificioPanel')).toBe(true);
});

for (const ahorro of [false,true]) {
  test(ahorro ? 'Ahorro de datos y entrada al hotel' : 'Precarga del portal y entrada al café', async ({page})=>{
    const pedido = observar(page);
    await page.addInitScript(ahorro => Object.defineProperty(navigator,'connection',{value:{saveData:ahorro, effectiveType:'4g'}}), ahorro);
    await abrirCasa(page);
    await page.waitForTimeout(3100);
    expect(pedido('EdificioPanel')).toBe(!ahorro);
    expect(pedido('GranHotel')).toBe(false);
    expect(pedido('Cafe')).toBe(false);
    await foto(page, ahorro?'ahorro':'piso');
    if (!ahorro) await simularCafe(page,{inaugurado:true,nombre:'La Última Página',nivel:1,granos:155,reputacion:60,plano:structuredClone(PLANO_INICIAL),inventario:cuenta(PLANO_INICIAL),libros:{bienvenida:true,libros:[]},cobrados:[1]});
    const portal = await alEdificio(page);
    const destino = portal.getByRole('button',{name:ahorro?'Coger la limusina al Gran Hotel':'Entrar en el café-librería del bajo'});
    await expect(destino).toBeVisible({timeout:20000});
    expect(pedido('GranHotel')).toBe(false);
    expect(pedido('Cafe')).toBe(false);
    await destino.click();
    await expect(page.locator(ahorro?'.gh-zone':'.cf3[data-ready="true"]').first()).toBeVisible({timeout:30000});
    expect(pedido('GranHotel')).toBe(ahorro);
    expect(pedido('Cafe')).toBe(!ahorro);
    await page.waitForTimeout(1700);
    await foto(page,ahorro?'hotel':'cafe');
  });
}
