import { iconPaths } from "./iconPaths";
import barChart from '../../assets/brand/icons/bar_chart.svg';
import bolt from '../../assets/brand/icons/bolt.svg';
import electricCar from '../../assets/brand/icons/electric_car.svg';
import evStation from '../../assets/brand/icons/ev_station.svg';
import home from '../../assets/brand/icons/home.svg';
import info from '../../assets/brand/icons/info.svg';
import locationOn from '../../assets/brand/icons/location_on.svg';
import map from '../../assets/brand/icons/map.svg';
import myLocation from '../../assets/brand/icons/my_location.svg';
import person from '../../assets/brand/icons/person.svg';
import power from '../../assets/brand/icons/power.svg';
import powerOff from '../../assets/brand/icons/power_off.svg';
import schedule from '../../assets/brand/icons/schedule.svg';
import search from '../../assets/brand/icons/search.svg';
import settings from '../../assets/brand/icons/settings.svg';
import speed from '../../assets/brand/icons/speed.svg';
import translate from '../../assets/brand/icons/translate.svg';
import tune from '../../assets/brand/icons/tune.svg';
import warning from '../../assets/brand/icons/warning.svg';

import barChartFilled from '../../assets/brand/icons-filled/bar_chart.svg';
import boltFilled from '../../assets/brand/icons-filled/bolt.svg';
import electricCarFilled from '../../assets/brand/icons-filled/electric_car.svg';
import evStationFilled from '../../assets/brand/icons-filled/ev_station.svg';
import homeFilled from '../../assets/brand/icons-filled/home.svg';
import infoFilled from '../../assets/brand/icons-filled/info.svg';
import locationOnFilled from '../../assets/brand/icons-filled/location_on.svg';
import mapFilled from '../../assets/brand/icons-filled/map.svg';
import myLocationFilled from '../../assets/brand/icons-filled/my_location.svg';
import personFilled from '../../assets/brand/icons-filled/person.svg';
import powerFilled from '../../assets/brand/icons-filled/power.svg';
import powerOffFilled from '../../assets/brand/icons-filled/power_off.svg';
import scheduleFilled from '../../assets/brand/icons-filled/schedule.svg';
import searchFilled from '../../assets/brand/icons-filled/search.svg';
import settingsFilled from '../../assets/brand/icons-filled/settings.svg';
import speedFilled from '../../assets/brand/icons-filled/speed.svg';
import translateFilled from '../../assets/brand/icons-filled/translate.svg';
import tuneFilled from '../../assets/brand/icons-filled/tune.svg';
import warningFilled from '../../assets/brand/icons-filled/warning.svg';

const brandIcons = {
  bar_chart: barChart,
  bolt,
  electric_car: electricCar,
  ev_station: evStation,
  home,
  info,
  location_on: locationOn,
  map,
  my_location: myLocation,
  person,
  power,
  schedule,
  search,
  settings,
  speed,
  translate,
  tune,
  warning,
  power_off: powerOff,
};

const brandIconsFilled = {
  bar_chart: barChartFilled,
  bolt: boltFilled,
  electric_car: electricCarFilled,
  ev_station: evStationFilled,
  home: homeFilled,
  info: infoFilled,
  location_on: locationOnFilled,
  map: mapFilled,
  my_location: myLocationFilled,
  person: personFilled,
  power: powerFilled,
  schedule: scheduleFilled,
  search: searchFilled,
  settings: settingsFilled,
  speed: speedFilled,
  translate: translateFilled,
  tune: tuneFilled,
  warning: warningFilled,
  power_off: powerOffFilled,
};

/**
 * <Icon name="ev_station" size={24} filled={isActive} />
 * Suit currentColor ; outlined par défaut, variante filled pour les états actifs (Brand Pack v1.0).
 */
export default function Icon({ name, size = 24, filled = false, className, ...rest }) {
  const icon = (filled && brandIconsFilled[name]) || brandIcons[name];
  if (icon) {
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
          WebkitMask: `url("${icon}") center / contain no-repeat`,
        }}
        aria-hidden="true"
        focusable="false"
        {...rest}
      />
    );
  }
  const shape = iconPaths[name];
  if (!shape) return null;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {shape.circles?.map((circle) => (
        <circle
          key={`${circle.cx}-${circle.cy}-${circle.r}`}
          cx={circle.cx}
          cy={circle.cy}
          r={circle.r}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {shape.paths?.map((d) => <path key={d} d={d} vectorEffect="non-scaling-stroke" />)}
    </svg>
  );
}
