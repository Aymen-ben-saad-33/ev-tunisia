import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Button from '../components/Button.jsx';
import AccessBadge from '../components/AccessBadge.jsx';
import AvailabilityBadge from '../components/AvailabilityBadge.jsx';
import CompatibilityBadge from '../components/CompatibilityBadge.jsx';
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
  const detailsPanelRef = useRef(null);
  const chargePanelRef = useRef(null);
  const [activeTab, setActiveTab] = useState('details');
  const [canAnimate, setCanAnimate] = useState(false);
  const station = stationsWithDistance.find((item) => item.id === id);

  useEffect(() => {
    setActiveTab('details');
  }, [id]);

  // Pas d'animation de la pilule au premier rendu
  useEffect(() => {
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => setCanAnimate(true));
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, []);

  // React 18 : synchronisation impérative de la propriété DOM `inert` sur le panneau inactif
  useLayoutEffect(() => {
    if (detailsPanelRef.current) {
      detailsPanelRef.current.inert = activeTab !== 'details';
    }
    if (chargePanelRef.current) {
      chargePanelRef.current.inert = activeTab !== 'charge';
    }
  }, [activeTab, station?.id]);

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
      dialogRef.current?.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      ) ?? []
    ).filter((element) => {
      if (element.tabIndex < 0) return false;
      if (element.getClientRects().length === 0) return false;
      if (element.closest('[inert]')) return false;
      if (window.getComputedStyle(element).visibility === 'hidden') return false;
      return true;
    });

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
        <h1 id="station-detail-title" className={`type-h-s ${styles.modalTitle}`}>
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
        <div className={styles.header}>{topBar}</div>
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
  const tabIndex = activeTab === 'charge' ? 1 : 0;

  const details = (
    <article
      {...modalProps}
      className={`${styles.page} ${modal ? styles.modalPage : ''}`}
      aria-labelledby={modal ? 'station-detail-title' : undefined}
    >
      <div className={styles.header}>
        {topBar}

        <div className={styles.identityWrap}>
          <div className={styles.identity}>
            <header className={styles.titleRow}>
              {!modal && <h1 className={`type-h-m ${styles.routeTitle}`}>{station.name}</h1>}
              <div className={styles.metaRow}>
                <div className={styles.metaTop}>
                  <p className={`${styles.address} type-body-s text-muted`}>
                    {station.locality} · {station.governorate}
                    {station.distanceKm != null ? ` · ${formatDistance(station.distanceKm)}` : ''}
                  </p>
                  <span className={styles.typeRight}>
                    <TypeBadge chargerType={station.chargerType} showLocationStatus={false} />
                  </span>
                </div>
                <div className={styles.badges}>
                  <AccessBadge access={station.access} />
                  <AvailabilityBadge availability={station.availability} />
                  {station.compatibility && <CompatibilityBadge compatibility={station.compatibility} />}
                </div>
              </div>
            </header>

            {!station.mapReady && (
              <p className={`${styles.positionNotice} type-caption`} role="status">
                Position GPS non vérifiée, cette station n'est pas affichée sur la carte.
              </p>
            )}

            {hasPossibleDuplicate && (
              <aside className={`${styles.warning} type-caption`} role="note">
                <Icon name="warning" size={16} />
                <span>Doublon possible avec la ou les bornes {station.possibleDuplicateOf}.</span>
              </aside>
            )}
          </div>
        </div>
      </div>

      <div className={styles.body} data-station-body="true">
        <div className={styles.bodyInner}>
          <Tabs value={activeTab} onValueChange={setActiveTab} className={styles.tabs}>
            <TabsList
              className={styles.tabsList}
              aria-label="Sections de la station"
              style={{ '--tab-index': tabIndex }}
            >
              <span
                aria-hidden="true"
                className={`${styles.tabIndicator} ${canAnimate ? styles.tabIndicatorAnimated : ''}`}
              />
              <TabsTrigger value="details" className={`${styles.tabTrigger} type-label-m`}>
                <Icon name="info" size={18} filled={activeTab === 'details'} />
                <span>Détails</span>
              </TabsTrigger>
              <TabsTrigger value="charge" className={`${styles.tabTrigger} type-label-m`}>
                <Icon name="bolt" size={18} filled={activeTab === 'charge'} />
                <span>Recharge</span>
              </TabsTrigger>
            </TabsList>

            <div className={styles.panelStack}>
              <TabsContent
                ref={detailsPanelRef}
                value="details"
                forceMount
                inert={activeTab !== 'details' ? '' : undefined}
                tabIndex={activeTab === 'details' ? 0 : -1}
                className={styles.panel}
              >
                <section className={styles.detailsPanel} aria-labelledby="station-specs-title">
                  <h2 id="station-specs-title" className="sr-only">Caractéristiques</h2>
                  <ul className={styles.tiles} aria-label="Caractéristiques de la station">
                    {specs.map((spec) => (
                      <li key={spec.label} className={styles.tile}>
                        <Icon name={spec.icon} size={16} className={styles.tileIcon} />
                        <span className={styles.specCopy}>
                          <span className={`${styles.specLabel} type-label-s`}>{spec.label}</span>
                          <strong className="type-body-m">{spec.value}</strong>
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              </TabsContent>

              <TabsContent
                ref={chargePanelRef}
                value="charge"
                forceMount
                inert={activeTab !== 'charge' ? '' : undefined}
                tabIndex={activeTab === 'charge' ? 0 : -1}
                className={styles.panel}
              >
                <StationChargingTools key={station.id} station={station} embedded />
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>

      {station.mapReady && (
        <div className={styles.actionDock} data-station-dock="true">
          <Button
            icon="directions"
            className={styles.directionsFab}
            onClick={showDirections}
          >
            Itinéraire
          </Button>
        </div>
      )}
    </article>
  );

  return modal
    ? <div className={styles.overlay} onMouseDown={closeOnBackdrop}>{details}</div>
    : details;
}
