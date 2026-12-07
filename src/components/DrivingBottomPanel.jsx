import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icon from './icons/Icon.jsx';
import { formatStepDistance, haversineMeters } from '../features/bornes/domain/navigation.js';
import { formatArrivalTime, formatDistance, formatDuration } from '../shared/utils/format.js';
import styles from './DrivingBottomPanel.module.css';

export default function DrivingBottomPanel({
  destination,
  route,
  progress,
  vehiclePosition = null,
  rerouteStatus = 'idle',
  paused = false,
  following = true,
  onRecenter,
  onTogglePause,
  onEndTrip,
  onHeightChange,
}) {
  const location = useLocation();
  const panelRef = useRef(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const isOffRoute = !paused && (rerouteStatus === 'off_route' || rerouteStatus === 'rerouting');
  const directDistanceKm = vehiclePosition && Number.isFinite(vehiclePosition.lat)
    ? haversineMeters(vehiclePosition, destination) / 1000
    : null;
  const remainingKm = isOffRoute && directDistanceKm != null
    ? directDistanceKm
    : (progress?.remainingKm ?? route?.distanceKm ?? 0);
  const remainingMinutes = isOffRoute
    ? null
    : (progress?.remainingMinutes ?? (route?.fallback ? null : route?.durationMinutes ?? null));
  const hasReliableEta = remainingMinutes != null && !route?.fallback;
  const arrivalTime = hasReliableEta ? formatArrivalTime(remainingMinutes) : null;
  const upcomingSteps = progress?.upcomingSteps ?? [];

  useEffect(() => {
    const node = panelRef.current;
    if (!node || !onHeightChange) return undefined;

    const report = () => onHeightChange(Math.round(node.getBoundingClientRect().height));
    report();

    if (typeof ResizeObserver === 'undefined') return () => onHeightChange(0);
    const observer = new ResizeObserver(report);
    observer.observe(node);
    return () => {
      observer.disconnect();
      onHeightChange(0);
    };
  }, [onHeightChange]);

  return (
    <section
      ref={panelRef}
      className={styles.panel}
      aria-label={`Navigation en cours vers ${destination.name}`}
      aria-live="polite"
    >
      <div className={styles.summary}>
        <div className={styles.metricsRow}>
          <strong className={styles.duration}>
            {isOffRoute
              ? 'Recalcul…'
              : (hasReliableEta ? formatDuration(Math.max(1, remainingMinutes)) : 'Direct')}
          </strong>
          <span className={styles.sep} aria-hidden="true">·</span>
          <span className={styles.distance}>{formatDistance(remainingKm)}</span>
          {arrivalTime && (
            <>
              <span className={styles.sep} aria-hidden="true">·</span>
              <span className={styles.arrival}>Arrivée {arrivalTime}</span>
            </>
          )}
        </div>

        <p className={styles.destLine}>
          <strong className={styles.destName}>{destination.name}</strong>
          <span className={styles.destCity}> · {destination.locality}</span>
        </p>
      </div>

      {detailsOpen && (
        <div className={styles.stepsDrawer} id="driving-steps-drawer">
          <div className={styles.drawerHead}>
            <span className={`${styles.drawerTitle} type-label-s`}>
              Étapes du trajet
            </span>
            <Link
              to={`/bornes/${destination.id}`}
              state={{ backgroundLocation: location }}
              className={`${styles.stationLink} type-label-s`}
            >
              Fiche de la borne
            </Link>
          </div>

          {upcomingSteps.length > 0 ? (
            <ol className={styles.stepsList}>
              {upcomingSteps.map((step) => (
                <li key={`${step.index}-${step.startMeters}`} className={styles.stepItem}>
                  <span className={styles.stepIconWrap} aria-hidden="true">
                    <Icon name={step.icon} size={16} />
                  </span>
                  <div className={styles.stepBody}>
                    <span className={styles.stepText}>{step.instruction}</span>
                    {step.roadName && (
                      <span className={styles.stepRoad}>{step.roadName}</span>
                    )}
                  </div>
                  {step.distanceMeters > 0 && (
                    <span className={styles.stepDist}>
                      {formatStepDistance(step.distanceMeters)}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p className={`${styles.noSteps} type-caption text-muted`}>
              Les étapes détaillées ne sont pas disponibles pour cet itinéraire.
            </p>
          )}
        </div>
      )}

      <div className={styles.controls} role="group" aria-label="Commandes de navigation">
        <button
          type="button"
          className={`${styles.ctrlBtn} ${!following ? styles.ctrlAccent : ''}`}
          onClick={onRecenter}
          aria-label="Recentrer sur votre position"
        >
          <Icon name="my_location" size={18} />
          <span>Recentrer</span>
        </button>

        <button
          type="button"
          className={`${styles.ctrlBtn} ${detailsOpen ? styles.ctrlActive : ''}`}
          onClick={() => setDetailsOpen((open) => !open)}
          aria-expanded={detailsOpen}
          aria-controls="driving-steps-drawer"
        >
          <Icon name="list_steps" size={18} />
          <span>Détails</span>
        </button>

        <button
          type="button"
          className={`${styles.ctrlBtn} ${paused ? styles.ctrlPrimary : ''}`}
          onClick={onTogglePause}
          aria-pressed={paused}
        >
          <Icon name={paused ? 'play' : 'pause'} size={18} />
          <span>{paused ? 'Reprendre' : 'Pause'}</span>
        </button>

        <button
          type="button"
          className={`${styles.ctrlBtn} ${styles.ctrlDanger}`}
          onClick={onEndTrip}
        >
          <Icon name="close" size={18} />
          <span>Terminer</span>
        </button>
      </div>
    </section>
  );
}
