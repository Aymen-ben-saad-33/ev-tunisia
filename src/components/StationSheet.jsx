import { Link } from 'react-router-dom';
import Button from './Button.jsx';
import Icon from './icons/Icon.jsx';
import TypeBadge from './TypeBadge.jsx';
import { directionsUrl } from '../utils/geo.js';
import { formatAccess, formatConnectors, formatDistance, formatPower } from '../utils/format.js';
import styles from './StationSheet.module.css';

/** Bottom sheet de la borne sélectionnée sur la carte. */
export default function StationSheet({ station, onClose }) {
  const { id, name, locality, governorate, powerKw, connectors, chargerType, distanceKm, access } = station;
  return (
    <section className={styles.sheet} aria-label={`Borne sélectionnée : ${name}`}>
      <span className={styles.handle} aria-hidden="true" />
      <button type="button" className={styles.close} onClick={onClose} aria-label="Fermer la fiche de la borne">
        <Icon name="close" size={20} />
      </button>
      <div className={styles.titleRow}>
        <div className={styles.title}>
          <h2 className="type-h-m">{name}</h2>
          <p className="type-body-s text-muted">{locality} · {governorate}{distanceKm != null ? ` · ${formatDistance(distanceKm)}` : ''}</p>
        </div>
        <TypeBadge chargerType={chargerType} hasLocation={station.mapReady} />
      </div>
      <ul className={`${styles.meta} type-body-m text-muted`}>
        <li><Icon name="bolt" size={18} />{formatPower(powerKw)}</li>
        <li><Icon name="power" size={18} />{formatConnectors(connectors)}</li>
        <li><Icon name="info" size={18} />{formatAccess(access)}</li>
      </ul>
      <div className={styles.actions}>
        {directionsUrl(station) && (
          <Button as="a" href={directionsUrl(station)} target="_blank" rel="noopener noreferrer" icon="directions" block>Itinéraire</Button>
        )}
        <Button as={Link} to={`/bornes/${id}`} variant="secondary" block>Détails</Button>
      </div>
    </section>
  );
}
