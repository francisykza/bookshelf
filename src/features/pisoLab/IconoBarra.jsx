import { PixelIcon } from '../../ui/PixelIcon';

export function IconoBarra({ nombre }) {
  return (
    <i aria-hidden="true" className="plab-tool__dibujo" data-icono={nombre}>
      {nombre !== 'menu' && <PixelIcon name={nombre === 'estanteria' ? 'biblioteca' : 'decorar'} />}
    </i>
  );
}
