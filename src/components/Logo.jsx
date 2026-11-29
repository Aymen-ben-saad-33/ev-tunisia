import horizontalLight from '../assets/logo/ev-tunisia-horizontal-on-light.svg';
import horizontalDark from '../assets/logo/ev-tunisia-horizontal-on-dark.svg';
import markLight from '../assets/logo/ev-tunisia-mark-on-light.svg';
import markDark from '../assets/logo/ev-tunisia-mark-on-dark.svg';

/** Logo EV Tunisia. La variante « on-dark » est utilisée automatiquement en thème sombre. */
export default function Logo({ variant = 'horizontal', height = 24, className }) {
  const light = variant === 'mark' ? markLight : horizontalLight;
  const dark = variant === 'mark' ? markDark : horizontalDark;
  return (
    <picture>
      <source media="(prefers-color-scheme: dark)" srcSet={dark} />
      <img src={light} height={height} alt="EV Tunisia" className={className} style={{ height, width: 'auto' }} />
    </picture>
  );
}
