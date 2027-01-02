// La cinta cuelga del libro y se orienta hacia el lector. El texto se dibuja una vez por registro.
export function bordarPosicion(tela, texto) {
  const g = tela.getContext('2d');
  g.clearRect(0, 0, 256, 256);
  const fondo = g.createLinearGradient(0, 0, 0, 235);
  fondo.addColorStop(0, '#08172c');
  fondo.addColorStop(0.26, '#204675');
  fondo.addColorStop(1, '#0c2543');
  g.fillStyle = fondo;
  g.strokeStyle = '#eab156';
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(39, 4);
  g.lineTo(217, 4);
  g.lineTo(217, 239);
  g.lineTo(128, 197);
  g.lineTo(39, 239);
  g.closePath();
  g.fill();
  g.stroke();
  g.lineWidth = 2;
  g.setLineDash([6, 5]);
  for (const x of [49, 207]) {
    g.beginPath();
    g.moveTo(x, 10);
    g.lineTo(x, 216);
    g.stroke();
  }
  g.setLineDash([]);
  g.fillStyle = '#ffdc86';
  g.textAlign = 'center';
  g.font = 'bold 76px Georgia';
  g.fillText(texto.replace(/\s/g, ''), 128, 139, 145);
  g.font = '32px Georgia';
  g.fillText('✦', 128, 186);
}
