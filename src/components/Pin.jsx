import Icon from './icons/Icon.jsx';
import styles from './Pin.module.css';

/** Le marqueur visuel garde sa taille; Leaflet fournit une cible tactile de 44px. */
export const PIN_TARGET_SIZE = 44;

export default function Pin({ type = 'restricted' }) {
  return (
    <span className={`${styles.pin} ${styles[type]}`}>
      <Icon name="bolt" size={18} />
    </span>
  );
}
