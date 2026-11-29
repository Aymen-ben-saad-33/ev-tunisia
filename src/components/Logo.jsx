import horizontalLight from '../assets/logo/ev-tunisia-horizontal-on-light.svg';
import horizontalDark from '../assets/logo/ev-tunisia-horizontal-on-dark.svg';
import styles from './Logo.module.css';

/** Logo EV Tunisia. La variante « on-dark » est utilisée automatiquement en thème sombre. */
export default function Logo({ height = 24 }) {
  return (
    <span className={styles.logo} style={{ height }}>
      <img src={horizontalLight} height={height} alt="EV Tunisia" className={styles.light} />
      <img src={horizontalDark} height={height} alt="" aria-hidden="true" className={styles.dark} />
    </span>
  );
}
