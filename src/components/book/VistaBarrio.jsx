import { useLuzBarrio } from './useLuzBarrio';

export function VistaBarrio() {
  return (
    <div className="barrio-vista" aria-hidden="true">
      <span className="barrio-ventanas" />
      <span className="barrio-ventanas" />
      <span className="barrio-ventanas" />
      <span className="barrio-reflejo" />
      <span className="barrio-velero" />
    </div>
  );
}
export function BarrioEntrada() {
  const luz = useLuzBarrio();
  return (
    <div className="barrio-entrada" data-luz={luz} aria-hidden="true">
      <VistaBarrio />
    </div>
  );
}
