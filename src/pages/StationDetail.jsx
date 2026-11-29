import { useNavigate, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Icon from '../components/icons/Icon.jsx';
import StationChargingTools from '../components/StationChargingTools.jsx';
import TypeBadge from '../components/TypeBadge.jsx';
import { useStations } from '../context/StationsContext.jsx';
import { formatAccess, formatConnectors, formatDate, formatDistance, formatPower } from '../utils/format.js';
import { directionsUrl } from '../utils/geo.js';
import styles from './StationDetail.module.css';

export default function StationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { stationsWithDistance, focusStation } = useStations();
  const station = stationsWithDistance.find((item) => item.id === id);

  const goBack = () => (window.history.length > 1 ? navigate(-1) : navigate('/bornes'));

  if (!station) {
    return (
      <div className={styles.missing}>
        <EmptyState title="Station introuvable" message="Cette station n'existe pas dans l'inventaire." actionLabel="Voir toutes les stations" onAction={() => navigate('/bornes')} />
      </div>
    );
  }

  const tiles = [
    { icon: 'speed', label: 'Puissance', value: formatPower(station.powerKw) },
    { icon: 'power', label: 'Type', value: station.chargerType === 'DC' ? 'DC rapide' : station.chargerType === 'MIXED' ? 'Mixte' : station.chargerType === 'AC' ? 'AC' : 'Type inconnu' },
    { icon: 'power', label: 'Connecteurs', value: formatConnectors(station.connectors) },
    { icon: 'ev_station', label: 'Points de charge', value: station.chargingPoints == null ? 'Non précisé' : String(station.chargingPoints) },
  ];
  const sourceNotes = [station.notes, ...station.conflictsOrCaveats].filter(Boolean);
  const hasConflict = /conflict|discrep|diverg|écart|ecart|\bvs\b/i.test(sourceNotes.join(' '));
  const hasPossibleDuplicate = Boolean(station.possibleDuplicateOf);
  const showOnMap = () => { focusStation(station.id); navigate('/carte'); };

  return (
    <article className={styles.page}>
      <div className={styles.hero}>
        <button type="button" className={styles.back} onClick={goBack} aria-label="Retour">
          <Icon name="arrow_back" size={24} />
        </button>
        <span className={styles.ring}><Icon name="ev_station" size={72} /></span>
      </div>

      <div className={styles.body}>
        <header className={styles.titleRow}>
          <div className={styles.title}>
            <h1 className="type-h-l">{station.name}</h1>
            <p className={`${styles.address} type-body-s text-muted`}>
              {station.locality} · {station.governorate}
              {station.distanceKm != null ? ` · ${formatDistance(station.distanceKm)}` : ''}
            </p>
          </div>
          <TypeBadge chargerType={station.chargerType} hasLocation={station.mapReady} />
        </header>

        {!station.mapReady && (
          <p className={`${styles.positionNotice} type-body-s`} role="status">
            Position GPS non vérifiée, cette station n'est pas affichée sur la carte.
          </p>
        )}

        {hasConflict && (
          <aside className={`${styles.warning} type-body-s`} role="note">
            <Icon name="warning" size={20} />
            <span>Réserve ou divergence signalée par la source : vérifiez les notes ci-dessous.</span>
          </aside>
        )}

        {hasPossibleDuplicate && (
          <aside className={`${styles.warning} type-body-s`} role="note">
            <Icon name="warning" size={20} />
            <span>Doublon possible avec la ou les fiches {station.possibleDuplicateOf}.</span>
          </aside>
        )}

        <ul className={styles.tiles} aria-label="Caractéristiques techniques">
          {tiles.map((tile) => (
            <li key={tile.label} className={styles.tile}>
              <span className={styles.tileIcon}><Icon name={tile.icon} size={18} /></span>
              <span className={`${styles.tileName} type-body-s text-muted`}>{tile.label}</span>
              <span className={`${styles.tileValue} type-label-m`}>{tile.value}</span>
            </li>
          ))}
        </ul>

        <section className={styles.facts} aria-label="Informations sur la station">
          <p className="type-body-m"><strong>Opérateur :</strong> {station.operator}</p>
          <p className="type-body-m"><strong>Localité :</strong> {station.locality}</p>
          <p className="type-body-m"><strong>Gouvernorat :</strong> {station.governorate}</p>
          <p className="type-body-m"><strong>Accès :</strong> {formatAccess(station.access)}</p>
          {station.coordinatesSource && (
            <p className="type-body-m"><strong>Source des coordonnées :</strong> {station.coordinatesSource}</p>
          )}
          <p className="type-body-m">
            <strong>Source :</strong>{' '}
            <a href={station.source.url} target="_blank" rel="noopener noreferrer">{station.source.name}</a>
          </p>
          <p className="type-body-m"><strong>Dernière vérification :</strong> {formatDate(station.lastChecked)}</p>
        </section>

        <StationChargingTools key={station.id} station={station} />

        {sourceNotes.length > 0 && (
          <section className={styles.about}>
            <h2 className="type-h-m">Notes et réserves des sources</h2>
            <div>
              {sourceNotes.map((note) => <p key={note} className="type-body-m text-muted">{note}</p>)}
            </div>
          </section>
        )}

        <section className={styles.about}>
          <h2 className="type-h-m">À propos de cette station</h2>
          <p className="type-body-m text-muted">
            Cette fiche reprend les informations communiquées par sa source. Les détails non publiés n'ont pas été complétés.
          </p>
        </section>
      </div>

      {station.mapReady && (
        <div className={styles.cta}>
          <div className={styles.ctaInner}>
            {directionsUrl(station) && (
              <Button as="a" href={directionsUrl(station)} target="_blank" rel="noopener noreferrer" icon="directions" block>
                Itinéraire
              </Button>
            )}
            <Button variant="secondary" block onClick={showOnMap}>Sur la carte</Button>
          </div>
        </div>
      )}
    </article>
  );
}
