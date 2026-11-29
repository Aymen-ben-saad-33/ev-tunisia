import { iconPaths, iconPathsFilled, iconLabelsFr } from "./iconPaths";

/**
 * <Icon name="ev_station" size={24} />
 * <Icon name="home" filled />            // filled variant, e.g. the active navigation tab
 * Colour follows the text colour (currentColor). Pass `label` for a standalone,
 * meaningful icon; omit it when the icon sits next to a visible text label.
 */
export default function Icon({ name, size = 24, filled = false, label, className, ...rest }) {
  const d = (filled ? iconPathsFilled : iconPaths)[name];
  if (!d) return null;
  const a11y = label
    ? { role: "img", "aria-label": label }
    : { "aria-hidden": true, focusable: "false" };
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 -960 960 960"
      width={size}
      height={size}
      fill="currentColor"
      className={className}
      {...a11y}
      {...rest}
    >
      <path d={d} />
    </svg>
  );
}

export { iconLabelsFr };
