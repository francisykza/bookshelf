// El escaparate del Libotown Design System (Fase 1): las seis piezas en todos sus estados, en una página que solo existe con
// /?piloto=ui y nunca en producción (src/main.jsx). De aquí salen las capturas de cada fase y las pruebas
// (e2e-community/ds-fase1.spec.js). No guarda nada ni pide nada al servidor.
import { useEffect, useState } from 'react';
import { Button, CurrencyPill, DIVISAS, FilterBar, ModalShell, Pixeles, SceneBackButton, ToastNotification } from '../index.js';
import './escaparate.css';

const COLORES = [
  ['Crema', '--bg-cream'],
  ['Papel', '--bg-paper'],
  ['Madera', '--bg-wood-dark'],
  ['Tinta', '--ink-primary'],
  ['Tinta suave', '--ink-secondary'],
  ['Bosque', '--accent-forest'],
  ['Bosque, al pasar', '--accent-forest-hover'],
  ['Ámbar', '--accent-amber'],
  ['Terracota', '--accent-terracotta'],
  ['Café', '--accent-coffee'],
];

const CAPAS = [
  ['Escena 3D', '--z-canvas'],
  ['Etiquetas del mundo', '--z-world-tags'],
  ['HUD: volver, divisas, Libo', '--z-hud'],
  ['Velo de un diálogo', '--z-modal-backdrop'],
  ['Diálogo', '--z-modal'],
  ['Aviso', '--z-toast'],
  ['Transición entre escenas', '--z-transition'],
];

const ESTANTES = [
  { id: 'todos', etiqueta: 'Todos', cuenta: 128 },
  { id: 'leyendo', etiqueta: 'Leyendo', cuenta: 3 },
  { id: 'por-leer', etiqueta: 'Por leer', cuenta: 41 },
  { id: 'leidos', etiqueta: 'Leídos', cuenta: 80 },
  { id: 'abandonados', etiqueta: 'Abandonados', cuenta: 4 },
];

const ZONAS = [
  { id: 'todo', etiqueta: 'Todo' },
  { id: 'rincon', etiqueta: 'Rincón de lectura' },
  { id: 'salon', etiqueta: 'Salón' },
  { id: 'dormitorio', etiqueta: 'Dormitorio' },
  { id: 'estudio', etiqueta: 'Estudio' },
  { id: 'paredes', etiqueta: 'Paredes y suelo' },
];

const CIFRAS = { libocoins: 6313, granos: 140, reputacion: 2886, fichas: 30, garbanzos: 120, sellos: 12, plumas: 60 };

const valorDe = (token) => (typeof document === 'undefined' ? '' : getComputedStyle(document.documentElement).getPropertyValue(token).trim());

function Seccion({ titulo, children, ancha = false }) {
  return (
    <section className={`esc-seccion${ancha ? ' esc-seccion--ancha' : ''}`}>
      <h2 className="esc-seccion__titulo">{titulo}</h2>
      {children}
    </section>
  );
}

export default function Escaparate() {
  const [tema, setTema] = useState('dia');
  const [estante, setEstante] = useState('todos');
  const [zona, setZona] = useState('todo');
  const [modal, setModal] = useState(null); // 'escritorio' | 'nota'
  const [aviso, setAviso] = useState(false);
  const [nota, setNota] = useState('');

  useEffect(() => {
    document.title = 'Libotown · Design System';
    return () => document.documentElement.removeAttribute('data-ui-theme');
  }, []);

  // El tema se pone en el html antes de pintar: así los valores de los colores (`valorDe`) ya son los del tema nuevo
  const cambiarTema = (t) => {
    if (t === 'noche') document.documentElement.setAttribute('data-ui-theme', 'noche');
    else document.documentElement.removeAttribute('data-ui-theme');
    setTema(t);
  };

  const avisoConDialogo = () => {
    setModal('escritorio');
    setTimeout(() => setAviso(true), 300);
  };

  return (
    <div className="esc" data-tema={tema}>
      <header className="esc-cabecera">
        <h1 className="esc-cabecera__titulo">Libotown Design System</h1>
        <p className="esc-cabecera__texto">Fase 1: los tokens y las seis piezas. Esta página solo existe con ?piloto=ui y no cambia ninguna pantalla de la app.</p>
        <FilterBar
          etiqueta="Tema"
          opciones={[
            { id: 'dia', etiqueta: 'Día' },
            { id: 'noche', etiqueta: 'Noche' },
          ]}
          valor={tema}
          onCambiar={cambiarTema}
        />
      </header>

      <main className="esc-rejilla">
        <Seccion titulo="Colores">
          <ul className="esc-colores">
            {COLORES.map(([nombre, token]) => (
              <li key={token}>
                <span className="esc-colores__muestra" style={{ background: `var(${token})` }} />
                <span className="esc-colores__nombre">{nombre}</span>
                <code>{valorDe(token).toUpperCase()}</code>
              </li>
            ))}
          </ul>
        </Seccion>

        <Seccion titulo="Letra">
          <p className="esc-letra__display">Mi Escritorio · 2.886</p>
          <p className="esc-nota">Títulos, cabeceras y cifras: PuertoPixel, la de la app. Lo que no tiene (¿ ¡ « » ·) lo pone Lora.</p>
          <p className="esc-letra__cuerpo">El texto, las listas y los botones: Lora a 14 px.</p>
          <p className="esc-letra__minimo">Y así se ven 12 px, lo más pequeño que se permite, en tinta suave.</p>
        </Seccion>

        <Seccion titulo="Botones">
          <div className="esc-fila">
            <Button>Registrar lectura</Button>
            <Button variant="secondary">Ahora no</Button>
            <Button variant="accent">Comprar · 40</Button>
            <Button variant="ghost">Saltar</Button>
          </div>
          <div className="esc-fila">
            <Button size="sm">Pequeño</Button>
            <Button size="md">Mediano</Button>
            <Button size="lg">Grande</Button>
          </div>
          <div className="esc-fila">
            <Button data-pulsado="">Pulsado</Button>
            <Button variant="secondary" disabled>
              Sin Libocoins
            </Button>
            <Button variant="secondary" icono={<Pixeles icono={DIVISAS.libocoins.icono} size={20} />}>
              Con dibujo
            </Button>
          </div>
          <p className="esc-nota">Al pulsar, el botón baja 2 px y pierde la sombra. El pequeño se dibuja en 36 px y se toca en 44.</p>
        </Seccion>

        <Seccion titulo="Volver y divisas en la escena">
          <div className="esc-escena" aria-label="Una escena de ejemplo">
            <SceneBackButton onClick={() => {}}>A la calle</SceneBackButton>
            <CurrencyPill divisa="libocoins" cantidad={CIFRAS.libocoins} />
            <span className="esc-escena__letrero lt-etiqueta-mundo">Salón y estudio</span>
            <span className="esc-escena__suelo" aria-hidden="true">la escena 3D</span>
          </div>
          <p className="esc-nota">Volver, arriba a la izquierda; la divisa del sitio, arriba a la derecha. Las dos, a 12 px de la zona segura.</p>
        </Seccion>

        <Seccion titulo="Las siete divisas">
          <div className="esc-fila esc-fila--divisas">
            {Object.keys(DIVISAS).map((id) => (
              <CurrencyPill key={id} divisa={id} cantidad={CIFRAS[id]} enEsquina={false} />
            ))}
          </div>
          <p className="esc-nota">Al tocar una cápsula, una línea: cómo se gana y dónde se gasta.</p>
        </Seccion>

        <Seccion titulo="Filtros">
          <FilterBar etiqueta="Estantes" opciones={ESTANTES} valor={estante} onCambiar={setEstante} />
          <FilterBar etiqueta="Zonas de la casa" opciones={ZONAS} valor={zona} onCambiar={setZona} />
          <p className="esc-nota">Una sola fila que se desliza: ningún nombre cortado ni dos filas.</p>
        </Seccion>

        <Seccion titulo="Diálogo">
          <div className="esc-fila">
            <Button onClick={() => setModal('escritorio')}>Abrir Mi Escritorio</Button>
            <Button variant="secondary" onClick={() => setModal('nota')}>
              Una nota con teclado
            </Button>
          </div>
          <p className="esc-nota">Cabecera verde, «×» cuadrada, 90dvh como mucho. Mientras está abierto, el letrero de la escena se esconde.</p>
        </Seccion>

        <Seccion titulo="Aviso">
          <div className="esc-fila">
            <Button variant="secondary" onClick={() => setAviso(true)}>
              Enseñar un aviso
            </Button>
            <Button variant="secondary" onClick={avisoConDialogo}>
              Aviso con un diálogo abierto
            </Button>
          </div>
          <p className="esc-nota">Arriba y se cierra solo. Si hay un diálogo abierto, espera a que se cierre para no taparlo.</p>
        </Seccion>

        <Seccion titulo="Capas">
          <ol className="esc-capas">
            {CAPAS.map(([nombre, token]) => (
              <li key={token}>
                <span className="esc-capas__z">{valorDe(token)}</span> {nombre}
              </li>
            ))}
          </ol>
        </Seccion>
      </main>

      <ModalShell
        abierto={modal === 'escritorio'}
        titulo="Mi Escritorio"
        onCerrar={() => setModal(null)}
        pie={
          <Button ancho onClick={() => setModal(null)}>
            Registrar lectura
          </Button>
        }
      >
        <h3 className="esc-modal__sub">Leyendo ahora</h3>
        <p className="esc-modal__linea">Circe · página 184 de 420</p>
        <FilterBar etiqueta="Estantes" opciones={ESTANTES} valor={estante} onCambiar={setEstante} />
        <ul className="esc-modal__lista">
          {Array.from({ length: 14 }, (_, i) => (
            <li key={i}>Sesión del día {i + 1}: {12 + ((i * 7) % 30)} páginas</li>
          ))}
        </ul>
      </ModalShell>

      <ModalShell
        abierto={modal === 'nota'}
        titulo="Una nota para tu vecina"
        onCerrar={() => setModal(null)}
        pie={
          <Button ancho disabled={!nota.trim()} onClick={() => setModal(null)}>
            Dejar la nota
          </Button>
        }
      >
        <label className="esc-campo">
          <span>Tu nota (hasta 200 letras)</span>
          <textarea value={nota} maxLength={200} rows={4} onChange={(e) => setNota(e.target.value)} />
        </label>
        <p className="esc-nota">Con el teclado del móvil abierto, el botón de abajo sigue a la vista.</p>
      </ModalShell>

      <ToastNotification abierto={aviso} onCerrar={() => setAviso(false)} icono={<Pixeles icono={DIVISAS.plumas.icono} size={28} />}>
        Don Celestino tiene un encargo nuevo para ti.
      </ToastNotification>
    </div>
  );
}
