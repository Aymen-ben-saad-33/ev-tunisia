import { useEffect, useRef } from 'react';
import Icon from './icons/Icon.jsx';
import { formatStepDistance } from '../features/bornes/domain/navigation.js';
import styles from './DrivingTopPanel.module.css';

export default function DrivingTopPanel({
  destination,
  route,
  progress,
  paused = false,
  gpsStatus = 'idle',
  gpsMessage = '',
  rerouteStatus = 'idle',
  rerouteMessage = '',
  onRetryLocation,
  onRetryReroute,
  onHeightChange,
  isDesktop = false,
}) {
  const panelRef = useRef(null);
  const activeStep = progress?.activeStep ?? null;
  const distToNext = progress?.distanceToNextManeuverMeters;
  const formattedNextDist = distToNext != null ? formatStepDistance(distToNext) : null;
  const isReroutingNow = !paused && (rerouteStatus === 'off_route' || rerouteStatus === 'rerouting');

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

  const hasRerouteNotice = !paused && rerouteStatus !== 'idle' && Boolean(rerouteMessage);
  const showStatusStrip = paused
    || hasRerouteNotice
    || gpsStatus === 'denied'
    || gpsStatus === 'unavailable'
    || gpsStatus === 'signal_lost'
    || gpsStatus === 'low_accuracy'
    || gpsStatus === 'acquiring';

  let statusCopy = gpsMessage;
  let statusIcon = gpsStatus === 'acquiring' ? 'my_location' : 'warning';
  let statusIsAlert = gpsStatus === 'denied' || gpsStatus === 'unavailable';
  let retryAction = null;

  if (paused) {
    statusCopy = 'Guidage en pause — appuyez sur Reprendre pour réactiver le suivi.';
    statusIcon = 'pause';
    statusIsAlert = false;
  } else if (hasRerouteNotice) {
    statusCopy = rerouteMessage;
    statusIcon = rerouteStatus === 'rerouting' ? 'directions' : 'warning';
    statusIsAlert = rerouteStatus === 'reroute_failed';
    if (rerouteStatus === 'reroute_failed' && onRetryReroute) {
      retryAction = onRetryReroute;
    }
  } else {
    if (gpsStatus === 'acquiring' && !statusCopy) {
      statusCopy = 'Recherche de votre position GPS…';
    }
    if ((gpsStatus === 'denied' || gpsStatus === 'signal_lost' || gpsStatus === 'unavailable') && onRetryLocation) {
      retryAction = onRetryLocation;
    }
  }

  return (
    <section
      ref={panelRef}
      className={`${styles.panel} ${isDesktop ? styles.panelDesktop : ''}`}
      aria-label="Instructions de conduite"
      aria-live="polite"
    >
      <div className={styles.maneuverRow}>
        <div className={styles.iconBadge} aria-hidden="true">
          <Icon
            name={isReroutingNow ? 'directions' : (activeStep ? activeStep.icon : 'navigation')}
            size={24}
          />
        </div>

        <div className={styles.copy}>
          {isReroutingNow ? (
            <>
              <p className={styles.instruction}>
                {rerouteStatus === 'rerouting'
                  ? 'Recalcul de l’itinéraire…'
                  : 'Hors itinéraire'}
              </p>
              <p className={styles.roadName}>
                Direction {destination.name}
              </p>
            </>
          ) : activeStep ? (
            <>
              <div className={styles.headline}>
                {formattedNextDist && (
                  <span className={styles.stepDist}>{formattedNextDist}</span>
                )}
                <p className={styles.instruction}>{activeStep.instruction}</p>
              </div>
              {activeStep.roadName && (
                <p className={styles.roadName}>{activeStep.roadName}</p>
              )}
            </>
          ) : (
            <>
              <p className={styles.instruction}>
                Direction {destination.name}
              </p>
              <p className={styles.roadName}>
                {route?.fallback
                  ? 'Trajet direct estimé — instructions détaillées indisponibles'
                  : 'Suivez le tracé routier affiché sur la carte'}
              </p>
            </>
          )}
        </div>
      </div>

      {showStatusStrip && statusCopy && (
        <div
          className={`${styles.statusBar} ${statusIsAlert ? styles.statusAlert : ''}`}
          role="status"
        >
          <span className={styles.statusText}>
            <Icon
              name={statusIcon}
              size={15}
              className={styles.statusIcon}
            />
            <span>{statusCopy}</span>
          </span>
          {retryAction && (
            <button
              type="button"
              className={styles.retryBtn}
              onClick={retryAction}
            >
              Réessayer
            </button>
          )}
        </div>
      )}
    </section>
  );
}
