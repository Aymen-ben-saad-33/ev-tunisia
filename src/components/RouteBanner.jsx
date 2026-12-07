import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Alert, AlertDescription } from '@/components/ui/alert';
import Button from './Button.jsx';
import Icon from './icons/Icon.jsx';
import { formatArrivalTime, formatDistance, formatDuration } from '../shared/utils/format.js';
import styles from './RouteBanner.module.css';

export default function RouteBanner({
  destination,
  origin,
  route,
  loading,
  locatingOrigin,
  originError,
  pickingOrigin,
  onStartDriving,
  onRequestLocation,
  onUseTunis,
  onStartPicking,
  onClose,
  onHeightChange,
}) {
  const location = useLocation();
  const bannerRef = useRef(null);
  const isUserGpsOrigin = origin?.label === 'Votre position';
  const showMyLocation = !isUserGpsOrigin;

  const hasDuration = route?.durationMinutes != null && !route?.fallback;
  const arrivalTime = hasDuration ? formatArrivalTime(route.durationMinutes) : null;

  useEffect(() => {
    const node = bannerRef.current;
    if (!node || !onHeightChange) return undefined;

    const reportHeight = () => {
      const { height } = node.getBoundingClientRect();
      onHeightChange(Math.round(height));
    };

    reportHeight();

    if (typeof ResizeObserver === 'undefined') {
      return () => onHeightChange(0);
    }

    const observer = new ResizeObserver(reportHeight);
    observer.observe(node);
    return () => {
      observer.disconnect();
      onHeightChange(0);
    };
  }, [onHeightChange]);

  return (
    <section
      ref={bannerRef}
      className={styles.banner}
      aria-label={`Itinéraire vers ${destination.name}`}
      aria-live="polite"
    >
      <div className={styles.head}>
        <div className={styles.titleWrap}>
          <span className={`${styles.eyebrow} type-label-s`}>
            <Icon name="directions" size={14} />
            <span>Votre itinéraire</span>
          </span>
          <h2 className={`${styles.title} type-card-title`}>{destination.name}</h2>
          <p className={`${styles.location} type-body-s text-muted`}>
            {destination.locality} · {destination.governorate}
          </p>
        </div>
        <button
          type="button"
          className={styles.close}
          onClick={onClose}
          aria-label="Fermer l’itinéraire"
          title="Fermer"
        >
          <Icon name="close" size={18} />
        </button>
      </div>

      {loading && (
        <p className={`${styles.status} type-body-s text-muted`} role="status">
          {locatingOrigin ? 'Recherche de votre position…' : 'Calcul de l’itinéraire routier…'}
        </p>
      )}

      {!loading && route && (
        <>
          <div className={`${styles.metrics} ${arrivalTime ? styles.metricsThree : ''}`}>
            <div className={styles.metric}>
              <span className="type-caption text-muted">Distance</span>
              <strong className={styles.metricValue}>
                {formatDistance(route.distanceKm)}
              </strong>
            </div>
            <div className={styles.metric}>
              <span className="type-caption text-muted">Durée</span>
              <strong className={styles.metricValue}>
                {hasDuration ? formatDuration(route.durationMinutes) : 'Direct'}
              </strong>
            </div>
            {arrivalTime && (
              <div className={styles.metric}>
                <span className="type-caption text-muted">Arrivée</span>
                <strong className={styles.metricValue}>{arrivalTime}</strong>
              </div>
            )}
          </div>

          {origin && (
            <div className={styles.departure}>
              <span className={`${styles.departureInfo} type-body-s text-muted`}>
                <Icon
                  name={isUserGpsOrigin ? 'my_location' : 'location_on'}
                  size={15}
                  className={isUserGpsOrigin ? styles.departureIconGps : styles.departureIcon}
                />
                <span className={styles.departureText}>
                  Départ : <strong className={styles.departureLabel}>{origin.label}</strong>
                </span>
              </span>
              <button
                type="button"
                className={`${styles.changeOrigin} type-label-s`}
                onClick={onStartPicking}
              >
                {pickingOrigin ? 'Cliquez sur la carte…' : 'Changer le départ'}
              </button>
            </div>
          )}

          {route.fallback && (
            <p className={`${styles.fallbackNote} type-caption`}>
              Itinéraire estimé en ligne droite (service routier indisponible).
            </p>
          )}

          {pickingOrigin && (
            <Alert className={styles.pickHint} role="status">
              <AlertDescription className="type-caption text-foreground">
                Cliquez n’importe où sur la carte pour définir le point de départ.
              </AlertDescription>
            </Alert>
          )}

          <div className={`${styles.actions} ${showMyLocation ? styles.actionsThree : styles.actionsTwo}`}>
            <Button
              variant="primary"
              icon="navigation"
              className={`${styles.actionBtn} ${styles.primaryAction}`}
              onClick={onStartDriving}
              disabled={!route?.coordinates?.length || !onStartDriving}
            >
              Démarrer
            </Button>

            {showMyLocation && (
              <Button
                variant="secondary"
                icon="my_location"
                className={`${styles.actionBtn} ${styles.secondaryAction}`}
                onClick={onRequestLocation}
              >
                Ma position
              </Button>
            )}

            <Button
              as={Link}
              to={`/bornes/${destination.id}`}
              state={{ backgroundLocation: location }}
              variant="secondary"
              className={`${styles.actionBtn} ${styles.detailsAction}`}
            >
              Détails
            </Button>
          </div>
        </>
      )}

      {!loading && !route && originError && (
        <>
          <Alert className={styles.notice} role="status">
            <AlertDescription className="type-caption text-foreground">
              {originError}
            </AlertDescription>
          </Alert>
          <div className={`${styles.actions} ${styles.actionsTwo}`}>
            <Button className={styles.actionBtn} onClick={onUseTunis}>
              Partir de Tunis
            </Button>
            <Button
              variant="secondary"
              icon="my_location"
              className={styles.actionBtn}
              onClick={onRequestLocation}
            >
              Réessayer
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
