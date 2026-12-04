import { useCallback, useEffect, useRef } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import AccessBadge from '../components/AccessBadge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Icon from '../components/icons/Icon.jsx';
import StationChargingTools from '../components/StationChargingTools.jsx';
import TypeBadge from '../components/TypeBadge.jsx';
import { useStations } from '../features/bornes/index.js';
import { formatConnectors, formatDistance, formatPower } from '../shared/utils/format.js';
import styles from './StationDetail.module.css';

export default function StationDetail({ modal = false }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { stationsWithDistance, startRoute } = useStations();
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const station = stationsWithDistance.find((item) => item.id === id);

  const goBack = () => (window.history.length > 1 ? navigate(-1) : navigate('/bornes'));
  const closeModal = useCallback(() => {
    if (location.state?.backgroundLocation) navigate(-1);
    else navigate('/bornes', { replace: true });
  }, [location.state, navigate]);

  useEffect(() => {
    if (!modal) return undefined;

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const getFocusableElements = () => Array.from(
      dialogRef.current?.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? []
    ).filter((element) => element.getClientRects().length > 0);

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusableElements = getFocusableElements();
      if (focusableElements.length === 0) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialogRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.documentElement.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [closeModal, modal]);

  const closeOnBackdrop = (event) => {
    if (event.target === event.currentTarget) closeModal();
  };
  const modalProps = modal ? {
    ref: dialogRef,
    role: 'dialog',
    'aria-modal': true,
    tabIndex: -1,
  } : {};
  const topBar = (
    <div className={`${styles.topBar} ${modal ? styles.modalTopBar : ''}`}>
      {modal && station && (
        <h1 id="station-detail-title" className={`type-h-m ${styles.modalTitle}`}>
          {station.name}
        </h1>
      )}
      <button
        ref={modal ? closeButtonRef : undefined}
        type="button"
        className={modal ? styles.closeButton : `${styles.back} type-label-m`}
        onClick={modal ? closeModal : goBack}
        aria-label={modal ? 'Fermer les détails de la station' : undefined}
      >
        <Icon name={modal ? 'close' : 'arrow_back'} size={modal ? 18 : 20} />
        {!modal && 'Retour'}
      </button>
    </div>
  );

  if (!station) {
    const missing = (
      <article
        {...modalProps}
        className={`${styles.page} ${modal ? styles.modalPage : ''}`}
        aria-label={modal ? 'Détails de la station' : undefined}
      >
        {topBar}
        <div className={styles.missing}>
          <EmptyState
            title="Station introuvable"
            message="Cette station n'existe pas dans l'inventaire."
            actionLabel="Voir toutes les stations"
            onAction={modal ? closeModal : () => navigate('/bornes')}
          />
        </div>
      </article>
    );
    return (
      modal
        ? <div className={styles.overlay} onMouseDown={closeOnBackdrop}>{missing}</div>
        : missing
    );
  }

  const specs = [
    { icon: 'person', label: 'Opérateur', value: station.operator },
    { icon: 'location_on', label: 'Localité', value: station.locality },
    { icon: 'location_on', label: 'Gouvernorat', value: station.governorate },
    { icon: 'ev_station', label: 'Points de charge', value: station.chargingPoints == null ? 'Non précisé' : String(station.chargingPoints) },
    { icon: 'power', label: 'Connecteurs', value: formatConnectors(station.connectors) },
    { icon: 'speed', label: 'Puissance', value: formatPower(station.powerKw) },
  ];
  const hasPossibleDuplicate = Boolean(station.possibleDuplicateOf);
  const showDirections = () => { startRoute(station.id); navigate('/carte'); };

  const details = (
    <article
      {...modalProps}
      className={`${styles.page} ${modal ? styles.modalPage : ''}`}
      aria-labelledby={modal ? 'station-detail-title' : undefined}
    >
      {topBar}

      <div className={styles.layout}>
        <section className={styles.mainColumn} aria-label="Détails de la station">
          <header className={styles.titleRow}>
            <div className={styles.title}>
              {!modal && <h1 className="type-h-m">{station.name}</h1>}
              <p className={`${styles.address} type-body-s text-muted`}>
                {station.locality} · {station.governorate}
                {station.distanceKm != null ? ` · ${formatDistance(station.distanceKm)}` : ''}
              </p>
            </div>
            <div className={styles.badges}>
              <AccessBadge access={station.access} />
              <TypeBadge chargerType={station.chargerType} showLocationStatus={false} />
            </div>
          </header>

          {!station.mapReady && (
            <p className={`${styles.positionNotice} type-body-s`} role="status">
              Position GPS non vérifiée, cette station n'est pas affichée sur la carte.
            </p>
          )}

          {hasPossibleDuplicate && (
            <aside className={`${styles.warning} type-body-s`} role="note">
              <Icon name="warning" size={20} />
              <span>Doublon possible avec la ou les bornes {station.possibleDuplicateOf}.</span>
            </aside>
          )}

          <ul className={styles.tiles} aria-label="Caractéristiques de la station">
            {specs.map((spec) => (
              <li key={spec.label} className={styles.tile}>
                <Icon name={spec.icon} size={16} className={styles.tileIcon} />
                <span className={styles.specCopy}>
                  <span className={`${styles.specLabel} type-body-s`}>{spec.label}</span>
                  <strong className="type-label-m">{spec.value}</strong>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <aside className={styles.sideColumn} aria-label="Estimation de recharge">
          <StationChargingTools key={station.id} station={station} />
        </aside>

        <section className={styles.trust} aria-label="Actions sur la carte">
          <div className={styles.mapActions}>
            {station.mapReady && (
              <Button
                icon="directions"
                className={styles.directionsAction}
                onClick={showDirections}
              >
                Itinéraire
              </Button>
            )}
          </div>
        </section>
      </div>
    </article>
  );

  return modal
    ? <div className={styles.overlay} onMouseDown={closeOnBackdrop}>{details}</div>
    : details;
}
