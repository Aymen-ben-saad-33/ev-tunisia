import { Link, useLocation } from 'react-router-dom';
import { Alert, AlertDescription } from '@/components/ui/alert';
import Button from './Button.jsx';
import Icon from './icons/Icon.jsx';
import { formatDistance, formatDuration } from '../shared/utils/format.js';
import styles from './RouteBanner.module.css';

export default function RouteBanner({
  destination,
  origin,
  route,
  loading,
  locatingOrigin,
  originError,
  pickingOrigin,
  onRequestLocation,
  onUseTunis,
  onStartPicking,
  onClose,
}) {
  const location = useLocation();

  return (
    <section
      className={styles.banner}
      aria-label={`Itinéraire vers ${destination.name}`}
      aria-live="polite"
    >
      <div className={styles.head}>
        <div className={styles.titleWrap}>
          <span className={`${styles.eyebrow} type-label-s`}>
            <Icon name="directions" size={16} />
            Itinéraire dans la carte
          </span>
          <h2 className={`${styles.title} type-card-title`}>{destination.name}</h2>
          <p className="type-body-s text-muted">
            {destination.locality} · {destination.governorate}
          </p>
        </div>
        <button
          type="button"
          className={styles.close}
          onClick={onClose}
          aria-label="Fermer l’itinéraire"
        >
          <Icon name="close" size={20} />
        </button>
      </div>

      {loading && (
        <p className={`${styles.status} type-body-s text-muted`} role="status">
          {locatingOrigin ? 'Recherche de votre position…' : 'Calcul de l’itinéraire routier…'}
        </p>
      )}

      {!loading && route && (
        <>
          <div className={styles.metrics}>
            <div className={styles.metric}>
              <span className="type-body-s text-muted">Distance</span>
              <strong className="type-h-m">{formatDistance(route.distanceKm)}</strong>
            </div>
            <div className={styles.metric}>
              <span className="type-body-s text-muted">Durée estimée</span>
              <strong className="type-h-m">
                {route.durationMinutes != null ? formatDuration(route.durationMinutes) : 'Direct'}
              </strong>
            </div>
            {origin && (
              <div className={styles.metric}>
                <span className="type-body-s text-muted">Départ</span>
                <strong className="type-label-m">{origin.label}</strong>
              </div>
            )}
          </div>

          {route.fallback && (
            <p className={`${styles.fallbackNote} type-body-s`}>
              Trajet direct affiché (le service d’itinéraire routier est momentanément indisponible).
            </p>
          )}

          {pickingOrigin && (
            <Alert className={styles.pickHint} role="status">
              <AlertDescription className="type-body-s text-foreground">
                Cliquez n’importe où sur la carte pour définir le point de départ.
              </AlertDescription>
            </Alert>
          )}

          <div className={styles.actions}>
            <Button variant="secondary" onClick={onStartPicking}>
              {pickingOrigin ? 'Cliquez sur la carte…' : 'Changer le départ'}
            </Button>
            {origin?.label !== 'Votre position' && (
              <Button variant="secondary" icon="my_location" onClick={onRequestLocation}>
                Ma position
              </Button>
            )}
            <Button
              as={Link}
              to={`/bornes/${destination.id}`}
              state={{ backgroundLocation: location }}
              variant="secondary"
            >
              Détails
            </Button>
          </div>
        </>
      )}

      {!loading && !route && originError && (
        <>
          <Alert className={styles.notice} role="status">
            <AlertDescription className="type-body-s text-foreground">
              {originError}
            </AlertDescription>
          </Alert>
          <div className={styles.actions}>
            <Button onClick={onUseTunis}>Partir de Tunis</Button>
            <Button variant="secondary" icon="my_location" onClick={onRequestLocation}>
              Réessayer ma position
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
