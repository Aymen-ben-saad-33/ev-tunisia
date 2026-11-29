import { iconPaths, iconPathsFilled, iconLabelsFr } from "./iconPaths";
import barChart from '../../assets/brand/icons/bar_chart.svg';
import bolt from '../../assets/brand/icons/bolt.svg';
import electricCar from '../../assets/brand/icons/electric_car.svg';
import evStation from '../../assets/brand/icons/ev_station.svg';
import info from '../../assets/brand/icons/info.svg';
import locationOn from '../../assets/brand/icons/location_on.svg';
import map from '../../assets/brand/icons/map.svg';
import myLocation from '../../assets/brand/icons/my_location.svg';
import person from '../../assets/brand/icons/person.svg';
import power from '../../assets/brand/icons/power.svg';
import search from '../../assets/brand/icons/search.svg';
import speed from '../../assets/brand/icons/speed.svg';
import tune from '../../assets/brand/icons/tune.svg';
import warning from '../../assets/brand/icons/warning.svg';
import wifiOff from '../../assets/brand/icons/wifi_off.svg';

const brandIcons = {
  bar_chart: barChart,
  bolt,
  electric_car: electricCar,
  ev_station: evStation,
  info,
  location_on: locationOn,
  map,
  my_location: myLocation,
  person,
  power,
  search,
  speed,
  tune,
  warning,
  power_off: wifiOff,
};

/**
 * <Icon name="ev_station" size={24} />
 * Colour follows the text colour (currentColor). Pass `label` for a standalone,
 * meaningful icon; omit it when the icon sits next to a visible text label.
 */
export default function Icon({ name, size = 24, filled = false, label, className, ...rest }) {
  const icon = brandIcons[name];
  if (icon) {
    const a11y = label
      ? { role: "img", "aria-label": label }
      : { "aria-hidden": true, focusable: "false" };
    return (
      <span
        className={className}
        style={{
          display: 'inline-block',
          flex: 'none',
          width: size,
          height: size,
          backgroundColor: 'currentColor',
          mask: `url("${icon}") center / contain no-repeat`,
          maskMode: 'alpha',
          WebkitMask: `url("${icon}") center / contain no-repeat`,
          WebkitMaskMode: 'alpha',
        }}
        {...a11y}
        {...rest}
      />
    );
  }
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
