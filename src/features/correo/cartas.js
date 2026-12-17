import { estacionDelMes } from '../../domain/calendario';
import { parseDay } from '../../domain/dates';

const mensajes = [
  'El primer barco del año ha dejado una estela blanca en el puerto. Me acordé de la primera línea de un libro, cuando todavía cabe todo.',
  'He puesto dos tazas junto al radiador del café. Una es para ti. ¿Qué personaje invitarías a sentarse con nosotros?',
  'El viento me ha pasado tres páginas de golpe. He tenido que volver atrás y, en la segunda lectura, he encontrado mi frase favorita.',
  'Entre las páginas del libro que me prestaron ha aparecido una flor prensada. La he dejado ahí para quien llegue después.',
  'Lúa ha hecho un nido de marcapáginas en el balcón. Si echas de menos alguno, mira primero entre los geranios.',
  'Hoy hemos sacado las sillas al muelle. Cuando ha llegado la última barca, todavía nos quedaba luz para un capítulo más.',
  'La biblioteca está fresquita a la hora de la siesta. Te he reservado el sillón junto a la ventana que da al mar.',
  'Esta mañana Lúa volvió del puerto con un poco de sal en las alas. Dice que desde el faro se ve tu rincón de lectura.',
  'El primer día de lluvia entré en el café para secarme. Me quedé hasta que cerraron, con un libro y una taza ya fría.',
  'En la plaza encontré una hoja de arce tan roja como el lacre de esta carta. Te la guardo para que marques la página por donde vas.',
  'Anoche, mientras apagaba las luces del puerto, vi que en tu ventana aún quedaba una encendida.',
  'Desde la azotea del Gran Hotel he visto las ventanas del barrio encenderse una a una. ¿Qué historia te llevarías al año que viene?',
];

export function cartaDelMes(month) {
  const i = Number(month.slice(5)) - 1;
  const nombre = parseDay(month + '-01').toLocaleDateString('es-ES', { month: 'long' });
  const titulo = nombre[0].toUpperCase() + nombre.slice(1);
  const luz = i % 2 ? 'dia' : 'noche';
  return {
    nombre,
    titulo,
    etiqueta: titulo + ' ' + month.slice(0, 4),
    mensaje: mensajes[i],
    imagen: '/assets/library/calendario-266/' + estacionDelMes(i) + '-' + luz + '.webp',
    posicion: [4, 97, 52][(10 - i + 12) % 3] + '% center',
  };
}
