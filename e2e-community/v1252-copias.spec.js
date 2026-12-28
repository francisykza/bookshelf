import { test, expect } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { createMockSupabase } from './mockSupabase';
import { ANA, SALA } from './v190-apoyo';

const carpeta = 'qa-report/v1252-copias';
const boton = (page, name) => page.getByRole('button', { name, exact:true }).first();
const biblioteca = pagina => ({version:6,books:[{id:'uno', title:'El jardín secreto', pageCount:300, currentPage:pagina, status:'reading',quotes:[],review:''}],settings:{onboardingDone:true,sound:false,sfx:false},progress:{readingLog:[],pomodoros:[],claimed:{}}});
async function foto(page,nombre) {
  mkdirSync(carpeta,{recursive:true});
  await page.screenshot({path:carpeta+'/'+nombre+'-'+page.viewportSize().width+'.png'});
}
async function abrir(page) {
  const mock = createMockSupabase({edificio_vecinos:[]});
  mock.db.profiles.push({user_id:ANA.id,alias:'Ana lectora',avatar_id:'gato-lector',community_enabled:true});
  mock.db.edificio_vecinos.push({user_id:ANA.id,edificio:'edificio-1',puerta:'2B'});
  mock.db.pisos.push({user_id:ANA.id,layout:SALA});
  const fila = {user_id:ANA.id,data:biblioteca(74),updated_at:'2026-12-14T10:00:00.000Z'};
  mock.db.libraries.push(fila);
  await page.addInitScript(datos=>{
    localStorage.setItem('bookshelf:signs-hint-done','true');
    if(!localStorage.getItem('bookshelf:v1'))localStorage.setItem('bookshelf:v1',JSON.stringify(datos));
  },biblioteca(84));
  await mock.attach(page,ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({timeout:30000});
  await boton(page,'Menú de accesos').click();
  await boton(page,'Ajustes').click();
  await expect(page.locator('.bn-data')).toContainText('Pág. 74');
  await expect(page.locator('.bn-data')).toContainText('Pág. 84');
  return mock;
}
async function confirmar(page,nube){
  const pane=page.locator('.bn-pane');
  if(await pane.locator('.bn-pick').count()===0)await boton(page,'Revisar las opciones ›').click();
  await pane.locator('.bn-pick').nth(nube?1:0).click();
  await boton(page,nube?'Usar la versión de mi cuenta':'Usar la versión local').click();
}
const local = page => page.evaluate(()=>JSON.parse(localStorage.getItem('bookshelf:v1')).books[0].currentPage);
test('Recuperar la lectura local tras elegir la nube',async ({page})=>{
  const mock = await abrir(page);
  await foto(page,'comparar');
  await confirmar(page,true);
  await expect.poll(()=>local(page)).toBe(74);
  await page.getByText('Historial de copias (1)').click();
  await boton(page,'Restaurar').scrollIntoViewIfNeeded();
  await foto(page,'historial');
  const descarga = page.waitForEvent('download');
  await boton(page,'Descargar').click();
  expect(JSON.parse(readFileSync(await (await descarga).path(),'utf8')).books[0].currentPage).toBe(84);
  await boton(page,'Restaurar').click();
  await boton(page,'Confirmar restauración').scrollIntoViewIfNeeded();
  await foto(page,'confirmar');
  await boton(page,'Confirmar restauración').click();
  await expect.poll(()=>local(page)).toBe(84);
  await expect(page.getByText('Historial de copias (2)')).toBeVisible();
  await expect.poll(()=>mock.db.libraries[0].data.books[0].currentPage,{timeout:12000}).toBe(84);
  await boton(page,'Crear copia').click();
  await expect(page.getByText('Historial de copias (3)')).toBeVisible();
  await page.getByText('Historial de copias (3)').click();
  await page.getByText(/Manual ·/).scrollIntoViewIfNeeded();
  await foto(page,'copias');
});
test('Si otro dispositivo guarda, se actualiza la comparación antes de subir',async ({page})=>{
  const mock = await abrir(page);
  Object.assign(mock.db.libraries[0],{data:biblioteca(95),updated_at:'2026-12-15T11:00:00.000Z'});
  await confirmar(page,false);
  await expect(page.locator('.bn-data')).toContainText('Pág. 95');
  await expect(page.locator('.bn-data')).toContainText('Pág. 84');
  await page.getByText(/La cuenta ha cambiado/).scrollIntoViewIfNeeded();
  await foto(page,'cambio');
  expect(mock.db.libraries[0].data.books[0].currentPage).toBe(95);
  await confirmar(page,false);
  await expect.poll(()=>mock.db.libraries[0].data.books[0].currentPage).toBe(84);
  await page.getByText('Historial de copias (1)').click();
  const descarga = page.waitForEvent('download');
  await boton(page,'Descargar').click();
  expect(JSON.parse(readFileSync(await (await descarga).path(),'utf8')).books[0].currentPage).toBe(95);
});
test('Sin copia verificable no se sustituye ninguna versión', async ({page})=>{
  const mock=await abrir(page);
  await page.evaluate(()=>{
    const abrir=IDBFactory.prototype.open;
    IDBFactory.prototype.open=function(nombre,...args){
      if(nombre==='libotown-copias')throw new Error('Bloqueado');
      return abrir.call(this,nombre,...args);
    };
  });
  for (const nube of [true,false]){
    await confirmar(page,nube);
    await expect(page.getByText(/No pudimos verificar/)).toBeVisible();
    await expect(page.locator('.bn-go')).toBeEnabled();
    expect(await local(page)).toBe(84);
    expect(mock.db.libraries[0].data.books[0].currentPage).toBe(74);
  }
  await page.getByText(/No pudimos verificar/).scrollIntoViewIfNeeded();
  await foto(page,'bloqueo');
});

test('Importar exige confirmar, conserva la anterior y separa el historial por cuenta',async ({page})=>{
  await abrir(page);
  await confirmar(page,true);
  await expect.poll(()=>local(page)).toBe(74);
  const importar = texto => page.locator('.account input[type=file]').setInputFiles({name:'copia.json',mimeType:'application/json',buffer:Buffer.from(texto)});
  await importar('{"books":[]}');
  await expect(page.getByText(/No se pudo leer la copia de Libotown/)).toBeVisible();
  await importar(JSON.stringify(biblioteca(121)));
  await boton(page,'Cancelar').click();
  expect(await local(page)).toBe(74);
  await importar(JSON.stringify(biblioteca(121)));
  await boton(page,'Confirmar restauración').click();
  await expect.poll(()=>local(page)).toBe(121);
  await expect(page.getByText('Historial de copias (2)')).toBeVisible();
  const ajeno = await page.evaluate(async ()=>{
    const {listarCopias,textoCopia}=await import('/src/state/copias.js');
    return [(await listarCopias('otra')).length,Boolean(await textoCopia('otra',1))];
  });
  expect(ajeno).toEqual([0,false]);
});
