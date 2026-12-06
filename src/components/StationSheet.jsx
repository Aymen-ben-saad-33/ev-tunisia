import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Button from './Button.jsx';
import Icon from './icons/Icon.jsx';
import TypeBadge from './TypeBadge.jsx';
import AccessBadge from './AccessBadge.jsx';
import { formatConnectors, formatDistance, formatPower } from '../shared/utils/format.js';
import styles from './StationSheet.module.css';

/** Bottom sheet de la borne sélectionnée sur la carte. */
export default function StationSheet({ station, onClose, onDirections }) {
  const location = useLocation();
  const { id, name, locality, governorate, powerKw, connectors, chargerType, distanceKm, access } = station;
  const typeLabel = { AC: 'AC', DC: 'DC', MIXED: 'Mixte' }[chargerType] ?? 'Type inconnu';
  const dragStartY = useRef(null);
  const dragOffset = useRef(0);
  const suppressHandleClick = useRef(false);
  const closeButtonRef = useRef(null);
  const [offsetY, setOffsetY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  const startDrag = (event) => {
    if (event.button !== 0) return;
    dragStartY.current = event.clientY;
    dragOffset.current = 0;
    suppressHandleClick.current = false;
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDrag = (event) => {
    if (dragStartY.current == null) return;
    const delta = event.clientY - dragStartY.current;
    if (Math.abs(delta) > 4) suppressHandleClick.current = true;
    dragOffset.current = delta;
    setOffsetY(delta);
  };
  const endDrag = () => {
    if (dragStartY.current == null) return;
    const shouldExpand = dragOffset.current < -80;
    const shouldMoveDown = dragOffset.current > 80;
    dragStartY.current = null;
    dragOffset.current = 0;
    setOffsetY(0);
    setDragging(false);
    if (shouldExpand) setExpanded(true);
    else if (shouldMoveDown && expanded) setExpanded(false);
    else if (shouldMoveDown) onClose();
  };
  const handleClick = () => {
    if (suppressHandleClick.current) {
      suppressHandleClick.current = false;
      return;
    }
    setExpanded((current) => !current);
  };

  return (
    <section
      className={`${styles.sheet} ${expanded ? styles.expanded : ''} ${dragging ? styles.dragging : ''}`}
      style={{ '--sheet-drag-offset': `${offsetY}px` }}
      aria-label={`Borne sélectionnée : ${name}`}
    >
      <button
        type="button"
        className={styles.handle}
        onClick={handleClick}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        aria-label={expanded ? 'Réduire les détails de la borne' : 'Afficher les détails de la borne'}
        aria-expanded={expanded}
        aria-controls={`station-details-${id}`}
      />
      <button ref={closeButtonRef} type="button" className={styles.close} onClick={onClose} aria-label="Fermer les détails de la borne">
        <Icon name="close" size={20} />
      </button>
      <div className={styles.mobileSummary}>
        <h2 className={`${styles.mobileTitle} type-card-title`}>{name}</h2>
        <p className={`${styles.mobilePower} type-body-s`}>{formatPower(powerKw)} · {typeLabel}</p>
        <div className={styles.actions}>
          {station.mapReady && onDirections && (
            <Button icon="directions" block onClick={() => onDirections(id)}>Itinéraire</Button>
          )}
          <Button as={Link} to={`/bornes/${id}`} state={{ backgroundLocation: location }} variant="secondary" block>Détails</Button>
        </div>
      </div>
      <div className={styles.desktopDetails} id={`station-details-${id}`}>
        <div className={styles.titleRow}>
          <div className={styles.title}>
            <h2 className="type-h-s">{name}</h2>
            <p className="type-body-s text-muted">{locality} · {governorate}{distanceKm != null ? ` · ${formatDistance(distanceKm)}` : ''}</p>
          </div>
          <TypeBadge chargerType={chargerType} hasLocation={station.mapReady} />
        </div>
        <ul className={`${styles.meta} type-body-m text-muted`}>
          <li><Icon name="bolt" size={16} />{formatPower(powerKw)}</li>
          <li><Icon name="power" size={16} />{formatConnectors(connectors)}</li>
          <li><AccessBadge access={access} /></li>
        </ul>
        <div className={styles.actions}>
          {station.mapReady && onDirections && (
            <Button icon="directions" block onClick={() => onDirections(id)}>Itinéraire</Button>
          )}
          <Button as={Link} to={`/bornes/${id}`} state={{ backgroundLocation: location }} variant="secondary" block>Détails</Button>
        </div>
      </div>
    </section>
  );
}
