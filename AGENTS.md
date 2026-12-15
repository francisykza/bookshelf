# Libotown (BookShelf) · guía para ChatGPT (Codex)

Este archivo lo lee Codex al empezar. El proyecto es de **Francisco** y lo trabajan **por turnos** tres cuentas, en este mismo
ordenador y en esta misma carpeta: dos de Claude y tú (ChatGPT). Ninguna ve la conversación de las otras. Lo que una sabe llega a las
demás solo por tres sitios:

- `CLAUDE.md`: las reglas y decisiones de Francisco, **también para ti**, aunque lleve ese nombre. Si algo de aquí no cuadra con él,
  manda `CLAUDE.md`.
- `docs/ESTADO.md`: el estado, lo pendiente y la bitácora.
- git.

`SPEC.md` es la especificación, con una sección por versión. **Responde siempre en español**, también en comentarios y commits.

## 1. Al empezar cada sesión, antes de cambiar nada

Los tres documentos son enormes: léelos por partes (unas 200 líneas cada vez) y busca con `rg -n`, porque una salida larga se corta.

1. Comprueba la carpeta: `BookShelf-piso-lab`, rama `1.90-escritorio-puerto`. Trabaja **aquí mismo (modo local)**, nunca en un worktree
   ni en una rama nuevos: no tendrían los cambios sin commit, `node_modules` ni los recursos que no están en git.
   No toques `../bookshelf/` (checkout antiguo).
2. `CLAUDE.md`: los apartados 0, 2, 3 y 4 enteros. Del 1 (el largo), el principio hasta «Supabase», «No manejar contraseñas» y «No borrar
   datos», y **todo lo que hable de lo que vas a tocar** (`rg -n -i "tema" CLAUDE.md`).
3. `docs/ESTADO.md`: las primeras entradas de «Estado actual», las de «Pendiente» y las diez últimas de la «Bitácora» (la más
   reciente, arriba). Después, busca tu tema.
4. `git log --oneline -15` y `git status --short`. Los commits posteriores a la bitácora y los cambios sin commit son de otra cuenta:
   míralos y no los deshagas. Si hay cambios sin commit que la bitácora no explica, **para y pregunta a Francisco**: otra cuenta puede
   estar trabajando. Las sondas `e2e-community/_probe-*` y `.claude/` sin seguimiento son normales.
5. Di en dos o tres frases qué versión hay, qué está a medias y qué vas a hacer.

## 2. Reglas que no se saltan

- **Commit, push y publicar, solo cuando Francisco lo pida o apruebe esa entrega.** Subir `main` publica en https://libotown.es. Nunca
  fuerces un push ni reescribas historia. Sin `Co-Authored-By` ni firmas de IA.
- `git add` **con rutas explícitas**, nunca `git add .` ni `-A`. Nunca subas `.claude/`, `_probe-*` ni `.env*`. Nada de `git stash`,
  `git reset --hard`, `git clean` ni `git checkout -- …` sobre cambios de otra cuenta.
- **Cada entrega se enseña con evidencias**: vídeo solo si Francisco lo pide expresamente y capturas a 360 y 390 en `qa-report/vNNNN-tema/`, con las pruebas
  pasadas, los fallos y lo que no se ha verificado. Si no puedes adjuntarlas en el chat, da la ruta completa de cada archivo. Nunca
  digas que algo está probado en un iPhone o un móvil real si no lo está.
- **Un cambio visual grande o de economía se propone antes** (maqueta o cifras) y se espera su visto bueno.
- **Supabase**: no abras ni muestres `.env.local`, no uses claves de servicio y no desactives RLS. Las migraciones van en
  `supabase/migrations/`, **las aplica Francisco** en el SQL Editor y una ya aplicada no se edita: se hace otra.
- No escribas contraseñas ni inicies sesión por él. Los correos nunca van a git. No borres datos de usuarios.
- Su arte (`../libotown-marca/`) se recorta con scripts; no se redibuja. De otras obras, solo el género: nunca personajes, nombres ni logos.

## 3. Trabajar en este ordenador

- Es Windows y muchos archivos usan **CRLF**: conserva los finales de línea y, tras editar, mira que `git diff --stat` solo cuente lo tuyo.
- Los comandos están en `CLAUDE.md` §2. Para el build y Playwright hace falta esto antes, en PowerShell:
  `$env:NODE_OPTIONS = "--require ./scripts/onedrive-dirent.cjs"`
- e2e de lo que has tocado, con Supabase simulado:
  `npx playwright test -c playwright.community.config.js e2e-community/ARCHIVO.spec.js --project=chromium-390x844 --project=chromium-360x800 --workers=1 --reporter=line`
- Nunca `npm run qa:full` ni dos tandas de Playwright a la vez, y no cambies ningún archivo mientras corre una.
- Prettier, solo en archivos nuevos: `npx prettier --single-quote --print-width 160 --write ARCHIVO`.
- Para al terminar los servidores que hayas abierto.
- **Permisos**: este `.git` es un puntero a `../bookshelf/.git/worktrees/BookShelf-piso-lab`, y Codex protege esa carpeta y corta la red
  por defecto. Si un commit, un push o una descarga falla por eso, pide permiso para esa orden. No muevas `.git`, no hagas `git init` ni
  clones el repositorio en otro sitio.

## 4. Al terminar (o si se acaba el uso)

1. Añade arriba de la «Bitácora» de `docs/ESTADO.md`, **haya o no commit**:

   ```
   ### DD-MM-AAAA · versión o tema (ChatGPT; sin commit | esperando aprobación | aprobada y publicada)

   - Pedido: lo que dijo Francisco, con sus palabras, y lo que decidió.
   - Hecho: archivos y sección del SPEC.
   - Pruebas: cuáles, con su resultado. Sin verificar: lo que falte.
   - Sigue: el próximo paso exacto, migraciones sin aplicar (con su SHA-256) y lo que queda sin commit.
   ```

2. Actualiza «Estado actual» y «Pendiente» si cambian.
3. Una regla o preferencia nueva de Francisco se escribe en `CLAUDE.md`, en su apartado, en ese momento. No dupliques reglas aquí.
4. Si hay commit, `docs/ESTADO.md` (y `CLAUDE.md`, si cambió) van dentro.

Anota también a mitad de un trabajo largo: si el uso se corta, la siguiente cuenta solo tendrá lo escrito.

## 5. Publicar, cuando Francisco lo apruebe

1. Versión en `package.json`, `public/sw.js`, `src/diag.js` y la línea 3 de `SPEC.md`, con su sección nueva del SPEC. Pruebas y build en verde.
2. Commit con rutas explícitas y `git push origin HEAD:refs/heads/1.90-escritorio-puerto`.
3. Si hay migraciones, **antes de publicar**: dale a Francisco el archivo y su SHA-256, que lo pegue en el SQL Editor y pulse «Run». Después
   comprueba con la clave pública que las tablas y funciones nuevas dan `42501` al anónimo.
4. `git fetch origin`; solo si `git merge-base --is-ancestor origin/main HEAD` sale bien, `git push origin HEAD:refs/heads/main`.
5. Comprueba que https://libotown.es/sw.js trae la versión nueva y anótalo en `docs/ESTADO.md` con otro commit, a las dos ramas.
