// 1.198 · La Lonja, cerrada por ahora (Francisco, 4-12-2026: «Prefiero quitarla por ahora, pero deja anotado por si en el futuro
// queremos rescatarla»). El mercadillo del muelle del almacén (los puestos, tu puesto, «La estiba» con su pared de premios, las
// placas de los talleres y el tablón «Se busca») no se ve: ni su cartel en el muelle 3D ni el botón «Mercadillo». No se borra
// nada: el código (Lonja.jsx, LonjaEstiba.jsx, LonjaPared.jsx, LonjaTablon.jsx, lonjaArt.js, estibaArt.js), sus pruebas y los
// datos de cada cuenta se quedan. En el servidor la cierra 20270113120000_lonja_cerrada.sql (devuelve los muebles de los puestos
// abiertos y quita los permisos). Para rescatarla: esto a `true` y los `grant` del final de esa migración.
export const LONJA_ABIERTA = false;
