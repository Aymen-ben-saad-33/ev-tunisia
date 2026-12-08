import { memo, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { prefetchRoute } from '../app/routePrefetch.js';
import Button from './Button.jsx';
import Icon from './icons/Icon.jsx';
import StationMetaLine from './StationMetaLine.jsx';
import { formatDistance } from '../shared/utils/format.js';
import styles from './StationSheet.module.css';

/** Aperçu compact non-modal de la borne sélectionnée sur la carte. */
function StationSheet({ station, onClose, onDirections, onHeightChange }) {
  const location = useLocation();
  const { id, name, locality, governorate, powerKw, connectors, chargerType, distanceKm, access } = station;
  const sheetRef = useRef(null);
  const dragStartY = useRef(null);
  const dragOffset = useRef(0);
  const closeButtonRef = useRef(null);
  const [offsetY, setOffsetY] = useState(0);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, [id]);

  useEffect(() => {
    const node = sheetRef.current;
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

  const startDrag = (event) => {
    if (event.button !== 0) return;
    dragStartY.current = event.clientY;
    dragOffset.current = 0;
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveDrag = (event) => {
    if (dragStartY.current == null) return;
    const delta = Math.max(0, event.clientY - dragStartY.current);
    dragOffset.current = delta;
    setOffsetY(delta);
  };

  const endDrag = () => {
    if (dragStartY.current == null) return;
    const shouldClose = dragOffset.current > 64;
    dragStartY.current = null;
    dragOffset.current = 0;
    setOffsetY(0);
    setDragging(false);
    if (shouldClose) onClose();
  };

  const showDirections = Boolean(station.mapReady && onDirections);
  const placeText = `${locality} · ${governorate}${distanceKm != null ? ` · ${formatDistance(distanceKm)}` : ''}`;

  return (
    <section
      ref={sheetRef}
      className={`${styles.sheet} ${dragging ? styles.dragging : ''}`}
      style={{ '--sheet-drag-offset': `${offsetY}px` }}
      aria-label={`Borne sélectionnée : ${name}`}
    >
      <div
        className={styles.handle}
        data-sheet-drag="true"
        aria-hidden="true"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      />

      <div className={styles.headerRow}>
        <div className={styles.titleBlock}>
          <h2 className={`${styles.title} type-card-title`}>{name}</h2>
          <p className={`${styles.place} type-body-s text-muted`}>{placeText}</p>
        </div>
        <button
          ref={closeButtonRef}
          type="button"
          className={styles.close}
          onClick={onClose}
          aria-label="Fermer les détails de la borne"
        >
          <Icon name="close" size={18} />
        </button>
      </div>

      <StationMetaLine
        chargerType={chargerType}
        powerKw={powerKw}
        connectors={connectors}
        access={access}
        showAccess
        className={styles.metaLine}
      />

      <div className={`${styles.actions} ${!showDirections ? styles.actionsSingle : ''}`}>
        {showDirections && (
          <Button icon="directions" block onClick={() => onDirections(id)}>
            Itinéraire
          </Button>
        )}
        <Button
          as={Link}
          to={`/bornes/${id}`}
          state={{ backgroundLocation: location }}
          variant="secondary"
          block
          onPointerEnter={() => prefetchRoute(`/bornes/${id}`)}
          onFocus={() => prefetchRoute(`/bornes/${id}`)}
        >
          Détails
        </Button>
      </div>
    </section>
  );
}

export default memo(StationSheet);
