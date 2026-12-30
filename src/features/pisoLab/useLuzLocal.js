import { useSyncExternalStore } from 'react';
import { ambiente, escuchar, setHora, setClima } from '../edificio/ambiente';
export { franja } from '../edificio/ambiente';

export function useLuzLocal() {
  const estado = useSyncExternalStore(escuchar, ambiente, ambiente);
  return { ...estado, setHora, setClima };
}
