import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';

const boton = (page, name) => page.getByRole('button', {name}).first();
async function foto(page, nombre) {
  await page.waitForTimeout(700);
  await page.screenshot({path:'qa-report/v1254-mar/'+nombre+'-'+page.viewportSize().width+'.png'});
}
test.beforeEach(async ({page})=>{
  await page.route('https://**', route=>route.abort());
});
test('Bienvenida, alta manual y vuelta con una biblioteca propia',async({page})=>{
  await page.goto('/');
  await expect(boton(page,/Añadir mi primer libro/)).toBeVisible();
  await foto(page,'bienvenida');
  await boton(page,/Añadir mi primer libro/).click();
  await foto(page,'anadir');
  await boton(page,/Añadir a mano/).click();
  await page.getByLabel('Título',{exact:true}).fill('El faro de abril');
  await page.getByLabel('Autoría',{exact:true}).fill('Alba Lago');
  await page.getByLabel('Páginas',{exact:true}).fill('182');
  await boton(page,'Colocar en la balda').click();
  await expect(page.locator('.library')).toHaveAttribute('data-open','true');
  await page.getByRole('searchbox',{name:'Buscar en mi biblioteca'}).fill('El faro de abril');
  const tela=page.locator('.lib-shelf .mar-tela').filter({hasText:'El faro de abril'}).first();
  await expect(tela).toBeVisible();
  const textura=await tela.evaluate(e=>e.style.backgroundImage);
  await expect(page.getByText('No encontramos ese libro en tu biblioteca')).toHaveCount(0);
  await foto(page,'primer-libro');
  await page.reload();
  await expect(page.locator('.library')).toHaveAttribute('data-open','true');
  await page.getByRole('searchbox',{name:'Buscar en mi biblioteca'}).fill('El faro de abril');
  await expect(tela).toBeVisible();
  expect(await tela.evaluate(e=>e.style.backgroundImage)).toBe(textura);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('bookshelf:v1')).books.filter(b=>b.title==='El faro de abril').map(b=>b.cover))).toEqual(['']);
  await boton(page,'A tu piso').click();
  await expect(boton(page,'Abrir Mi biblioteca')).toBeVisible();
  await foto(page,'regreso');
});
test('Ejemplos, filtros, búsqueda por catálogo y acceso a Goodreads',async({page})=>{
  await page.route('https://www.googleapis.com/books/**',route=>route.fulfill({json:{items:[{id:'prueba',volumeInfo:{title:'Mar de tinta',authors:['Luz'],pageCount:230}}]}}));
  await page.goto('/');
  await boton(page,/Ver libros de ejemplo/).click();
  await expect(boton(page,/El Principito/)).toBeVisible();
  await foto(page,'biblioteca');
  await page.getByRole('radio',{name:'Pendientes'}).click();
  await page.getByRole('radio',{name:'Todos'}).click();
  await boton(page,/^Añadir libro$/).click();
  await foto(page,'alta');
  await boton(page,'Importar de Goodreads').click();
  await expect(page.getByRole('heading',{name:'Traer mis libros de Goodreads'})).toBeVisible();
  await page.goBack();
  await page.getByRole('searchbox',{name:/Buscar libros por/}).fill('Mar de tinta');
  await boton(page,/^Buscar$/).click();
  await boton(page,/Mar de tinta/).click();
  await expect(boton(page,'Colocar en la balda')).toBeVisible();
});
test('Con sesión, portada original, cubierta especial, lista y alta',async({page})=>{
  await abrirCasa(page,{init:()=>localStorage.setItem('bookshelf:v1',JSON.stringify({version:6,books:['El puerto','El olivo','Estrellas','Azahar','El verano','Luna de sal','La bahía','Abril'].map((title,i)=>({id:String(i),title,author:'Alba',status:'reading',pageCount:100,cover:i===0?'/assets/library/mar-254/tela-5.webp':''})),settings:{onboardingDone:true},progress:{readingLog:[],pomodoros:[],claimed:{}}}))});
  await boton(page,'Menú de accesos').click();
  await boton(page,/^Mi biblioteca$/).click();
  await expect(page.locator('.lit-libro[data-book="0"] img')).toBeVisible();
  await expect(page.locator('.lit-libro[data-book="1"] .mar-tela')).toBeVisible();
  await foto(page,'piso-biblioteca');
  await boton(page,'Ver lista').click();
  await expect(page.locator('.plab-row').first()).toBeVisible();
  await boton(page,/^Añadir libro$/).click();
  await expect(boton(page,'Importar de Goodreads')).toBeVisible();
  await foto(page,'alta-piso');
});

test('Seis cubiertas estables y recuperación de una imagen tardía', async ({page})=>{
  await page.addInitScript(()=>{
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1',JSON.stringify({
      version:6,settings:{onboardingDone:true},progress:{readingLog:[],pomodoros:[],claimed:{}},
      books:['Estrellas','El limonero','Azahar','La orilla','Luna de sal','El puerto'].map((title,i)=>({
        id:'libro-'+i,title,author:'Alba Lago',pageCount:100,status:i<3?'reading':'want',cover:i===0?'/lenta.webp':i===1?'/rota.webp':''
      }))
    }));
  });
  let liberar;
  const pausa = new Promise(ok=>{liberar=ok;});
  await page.route('**/lenta.webp',async route=>{
    await pausa;
    await route.fulfill({path:'public/assets/library/mar-254/tela-3.webp',contentType:'image/webp'});
  });
  await page.route('**/rota.webp',route=>route.abort());
  await page.goto('/');
  await boton(page,'Abrir Mi biblioteca').click();
  const baldas=page.locator('.lib-shelf .mar-tela');
  await expect(baldas).toHaveCount(6,{timeout:15000});
  expect(new Set(await baldas.evaluateAll(els=>els.map(el=>el.style.backgroundImage))).size).toBe(6);
  await foto(page,'cubiertas');
  liberar();
  await expect(boton(page,/Estrellas/).locator('img.cover-img')).toBeVisible();
  await expect(baldas).toHaveCount(5);
  await expect(boton(page,/El limonero/).locator('.mar-tela')).toBeVisible();
});

test('Desde el puerto se puede abrir a Libo, la cuenta y la importación', async ({page})=>{
  await page.goto('/');
  await boton(page,/Libo, el gato/).click();
  await expect(boton(page,/Ajustes de Libo/)).toBeVisible();
  await boton(page,/Libo, el gato/).click();
  await boton(page,/Iniciar sesión/).click();
  await expect(page.getByRole('heading',{name:'Tu cuenta'})).toBeVisible();
  await page.goBack();
  await boton(page,/Importar biblioteca/).click();
  await expect(page.getByRole('heading',{name:'Traer mis libros de Goodreads'})).toBeVisible();
});
