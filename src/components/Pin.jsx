import Icon from './icons/Icon.jsx';
import styles from './Pin.module.css';

/** Marqueur différencié par type de borne; la sélection est plus grande. */
export const PIN_SIZES = { ac: 36, fast: 36, unknown: 36, selected: 52 };

export default function Pin({ type = 'unknown' }) {
  const size = PIN_SIZES[type];
  return (
    <span className={`${styles.pin} ${styles[type]}`} style={{ width: size, height: size }}>
      <Icon name="bolt" size={Math.round(size * 0.5)} />
    </span>
  );
}
