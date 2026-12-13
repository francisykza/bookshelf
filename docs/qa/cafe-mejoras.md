# «Mejoras del local» (fase 2 del ritmo del café)

Encargo de Francisco del 13-12-2026, con maqueta (`docs/qa/cafe-ritmo/maqueta-mejoras.webp`). **Propuesta sin aprobar: no hay nada construido.**
Pidió ver antes los archivos, el guardado y qué se ve en el 3D.

## Lo que pide
- **Pulido de la fase 1, antes de empezar**: en «¡Al punto!», que el `+2` con el grano no se lea «+20»; en la racha, más aire y separador,
  «BUENA MANO · x1.5».
- **Botón** en el carril de la derecha (tetera o llave), con un puntito ámbar `#E5A93B` si llega para alguna mejora.
- **Hoja** como la maqueta: granos arriba a la derecha, cabecera burdeos con «La Última Página · Cafetería Niv. N» y X, reputación con el
  próximo desbloqueo, cuatro tarjetas con 3 remaches y botón «MEJORAR · coste» (apagado si no llega) o «COMPRADO», y «Volver a la barra».
  Caoba `#5C3A24`, pergamino `#F3E6CE`, burdeos `#6B1B2A`, ámbar `#E5A93B`, esmeralda `#135A39`, contorno `#2B1A12`; sin negro puro.
- **Al comprar**: los granos bajan con animación, destello en la tarjeta y efecto desde el siguiente cliente.

| Mejora | Efecto por nivel (3 niveles) | Granos |
| --- | --- | --- |
| Tetera de Cobre | −15 % de infusión y agitado | 60 / 120 / 220 |
| Espumador de Latón | +20 % de ancho de la Zona Dorada | 55 / 85 / 180 |
| Sello de Lacre Real | +2 granos al recomendar un libro leído por ti | 70 / 130 / 240 |
| Molinillo Artesanal | +2 granos por bebida servida | 60 / 110 / 200 |

## Propuesta
- **Guardado**: cuatro columnas (0 a 3) en `cafe_locales`, como las de Pilar, y una función `cafe_equipo_mejorar(mejora, nivel)` que cobra y
  sube en la misma operación; `nivel` es el que se espera alcanzar, para que un doble toque no compre dos. Sin `jsonb` ni `localStorage`.
  Sin la migración, el botón no sale.
- **Pago**: `cafe_despachar` suma el molinillo y el sello. Van aparte de la base: «Buena mano» no los multiplica. El sello, solo con los leídos.
- **Tetera**: acelera hasta la zona dorada y dentro va a la velocidad de siempre; si no, al mejorarla la zona duraría menos y sería más difícil.
- **Espumador**: las seis zonas crecen desde su centro (de 0,70–0,90 a 0,64–0,96 en el nivel 3).
- **Próximo desbloqueo**: lo de verdad de cada nivel (`ABRE` y `HITOS`); «Matcha» no existe. En el nivel 8, el siguiente hito.
- **Botón**: escondido con un cliente a medias, así lo comprado vale desde el siguiente.
- **3D**: las cuatro piezas cambian en la barra con cada nivel.
- **Extra sugerido**: que el molinillo también acorte la manivela (1,5 vueltas a 1 en el nivel 3), porque es el paso más lento (6 a 7 s).
