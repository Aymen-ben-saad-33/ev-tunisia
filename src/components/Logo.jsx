import horizontalLight from '../assets/logo/ev-tunisia-horizontal-on-light.svg';
import horizontalDark from '../assets/logo/ev-tunisia-horizontal-on-dark.svg';
import markLight from '../assets/logo/ev-tunisia-mark-on-light.svg';
import markDark from '../assets/logo/ev-tunisia-mark-on-dark.svg';
import styles from './Logo.module.css';

const VARIANTS = {
  horizontal: { light: horizontalLight, dark: horizontalDark },
  mark: { light: markLight, dark: markDark },
};

/**
 * Logo officiel EV TUNISIA (01-logo/svg/).
 * La variante « on-dark » s'affiche automatiquement en mode sombre.
 * variant : "horizontal" | "mark"
 */
export default function Logo({ height = 28, variant = 'horizontal' }) {
  const assets = VARIANTS[variant] ?? VARIANTS.horizontal;
  return (
    <span className={styles.logo} style={{ height }}>
      <img src={assets.light} height={height} alt="EV Tunisia" className={styles.light} />
      <img src={assets.dark} height={height} alt="" aria-hidden="true" className={styles.dark} />
    </span>
  );
}
