import { test, expect } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';

const carpeta = 'qa-report/v1251-rescate';
const clave = 'bookshelf:v1';
const roto = '{"books":[{"title":"El mar"';
const boton = (page, name) => page.getByRole('button', { name }).first();
async function foto(page, nombre) {
  mkdirSync(carpeta, {recursive:true});
  await page.screenshot({path: carpeta + '/' + nombre + '-' + page.viewportSize().width + '.png'});
}
async function descargar(page, name) {
  const pendiente = page.waitForEvent('download');
  await boton(page, name).click();
  return readFileSync(await (await pendiente).path(), 'utf8');
}
async function abrir(page) {
  await page.route('**/*', route => ['localhost','127.0.0.1'].includes(new URL(route.request().url()).hostname) ? route.continue() : route.abort());
  await page.goto('/?inicio=habitacion');
}
test('Guardado local, copia de emergencia, reintento y recuperación sin pisar el original', async ({page}) => {
  await abrir(page);
  await boton(page,/Abrir Mi biblioteca/).click();
  await boton(page,/El Principito/).click();
  // La ficha se vuelve a abrir tras la recarga, con el ajuste plegado.
  const abrirPosicion = () => page.getByText('Ajustar posición', { exact: true }).click({timeout:15000});
  await abrirPosicion();
  const pagina = page.getByLabel('Página actual', { exact: true }).first();
  await expect(pagina).toHaveValue('74');
  await page.evaluate(() => {
    const escribir = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k,v) {
      if (k === 'bookshelf:v1' && !window.conEspacio) throw new DOMException('Sin espacio','QuotaExceededError');
      return escribir.call(this,k,v);
    };
  });
  await boton(page,/Avanzar 10/).click();
  await expect(pagina).toHaveValue('84');
  const aviso = page.getByText('Cambios sin guardar en este dispositivo');
  await expect(aviso).toBeVisible();
  await foto(page,'guardado');
  await boton(page,'Minimizar aviso').click();
  await boton(page,/Ver opciones/).click();
  await boton(page,/Reintentar/).click();
  await expect(aviso).toBeVisible();
  const copia = await descargar(page,'Descargar copia');
  expect(JSON.parse(copia).books.find(b=>b.title==='El Principito').currentPage).toBe(84);
  await page.evaluate(()=>window.conEspacio=true);
  await boton(page,/Reintentar/).click();
  await expect(aviso).toHaveCount(0);
  await page.reload();
  await abrirPosicion();
  await expect(pagina).toHaveValue('84');
  await page.waitForTimeout(1000);
  await page.addInitScript(({clave,roto})=>{
    if (!sessionStorage.getItem('ensayo')){
      sessionStorage.setItem('ensayo','1');
      localStorage.setItem(clave,roto);
    }
  },{clave,roto});
  await page.reload();
  await expect(page.getByText('No se pudo abrir tu biblioteca')).toBeVisible();
  await page.waitForTimeout(1200);
  expect(await page.evaluate(k=>localStorage.getItem(k),clave)).toBe(roto);
  await foto(page,'rescate');
  expect(await descargar(page,'Descargar original')).toBe(roto);
  const importar = texto => page.locator('input[type=file]').setInputFiles({name:'mi-copia.json',mimeType:'application/json',buffer:Buffer.from(texto)});
  await importar('{}');
  await expect(page.getByText(/No se pudo leer esa copia/)).toBeVisible();
  await importar(copia);
  await expect(boton(page,'Restaurar esta copia')).toBeVisible();
  await foto(page,'confirmar');
  await boton(page,'Restaurar esta copia').click();
  await abrirPosicion();
  await expect(pagina).toHaveValue('84');
  expect(await page.evaluate(()=>Object.entries(localStorage).some(([k,v])=>k.startsWith('bookshelf:rescate:') && v==='{"books":[{"title":"El mar"'))).toBe(true);
  await page.waitForTimeout(800);
  await foto(page,'recuperada');
});

test('El bloqueo de lectura no inicia una biblioteca de ejemplo', async ({page})=>{
  await page.addInitScript(()=>{
    const leer = Storage.prototype.getItem;
    Storage.prototype.getItem = function(k) {
      if(k==='bookshelf:v1') throw new DOMException('Bloqueado','SecurityError');
      return leer.call(this,k);
    };
  });
  await abrir(page);
  await expect(page.getByText(/No podemos acceder al almacenamiento/)).toBeVisible();
  await expect(boton(page,'Descargar original')).toHaveCount(0);
  expect(await page.evaluate(k=>Object.keys(localStorage).includes(k),clave)).toBe(false);
});

test('Sin espacio para proteger el original, se rechaza la restauración', async ({page})=>{
  await page.addInitScript(({clave,roto})=>{
    localStorage.setItem(clave,roto);
    const escribir = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k,v) {
      if(k.startsWith('bookshelf:rescate:')) throw new DOMException('Sin espacio','QuotaExceededError');
      return escribir.call(this,k,v);
    };
  },{clave,roto});
  await abrir(page);
  await page.locator('input[type=file]').setInputFiles({name:'copia.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:6,books:[],settings:{},progress:{readingLog:[]}}))});
  await boton(page,'Restaurar esta copia').click();
  await expect(page.getByText(/No se pudo completar/)).toBeVisible();
  expect(await page.evaluate(k=>localStorage.getItem(k),clave)).toBe(roto);
});
