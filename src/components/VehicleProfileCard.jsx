import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item';
import Button from './Button.jsx';
import Icon from './icons/Icon.jsx';
import { VEHICLE_CONNECTOR_GROUPS, VEHICLE_CONNECTORS } from '../features/bornes/domain/vehicle.js';
import styles from './VehicleProfileCard.module.css';

const EMPTY_FORM = {
  brand: '',
  model: '',
  year: '',
  connectors: [],
  maxAcKw: '',
  maxDcKw: '',
};

const CONNECTOR_BY_ID = Object.fromEntries(
  VEHICLE_CONNECTORS.map((c) => [c.id, c])
);

function toFormValues(vehicle) {
  if (!vehicle) return { ...EMPTY_FORM };
  return {
    brand: vehicle.brand ?? '',
    model: vehicle.model ?? '',
    year: vehicle.year != null ? String(vehicle.year) : '',
    connectors: Array.isArray(vehicle.connectors) ? [...vehicle.connectors] : [],
    maxAcKw: vehicle.maxAcKw != null ? String(vehicle.maxAcKw) : '',
    maxDcKw: vehicle.maxDcKw != null ? String(vehicle.maxDcKw) : '',
  };
}

/**
 * Section « Mon véhicule » :
 * - État vide : une ligne compacte Item (≤ 88 px)
 * - État enregistré : une ligne compacte Item (≤ 80 px), une seule action « Modifier »
 * - Formulaire : compact (≤ 360 px) avec suppression directe + toast Annuler (~6 s)
 */
export default function VehicleProfileCard({ vehicle, onSave, onRemove }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(() => toFormValues(vehicle));
  const [errors, setErrors] = useState({});
  const [liveNotice, setLiveNotice] = useState('');

  const addBtnRef = useRef(null);
  const editBtnRef = useRef(null);
  const formRef = useRef(null);
  const pendingFocusRef = useRef(null);

  useEffect(() => {
    const target = pendingFocusRef.current;
    if (!target) return;
    pendingFocusRef.current = null;

    if (target === 'edit') editBtnRef.current?.focus();
    else if (target === 'add') addBtnRef.current?.focus();
    else if (target === 'brand') formRef.current?.querySelector('#vehicle-brand')?.focus();
  }, [editing, vehicle]);

  const openCreate = () => {
    setForm({ ...EMPTY_FORM });
    setErrors({});
    pendingFocusRef.current = 'brand';
    setEditing(true);
  };

  const openEdit = () => {
    setForm(toFormValues(vehicle));
    setErrors({});
    pendingFocusRef.current = 'brand';
    setEditing(true);
  };

  const cancelEdit = () => {
    pendingFocusRef.current = vehicle ? 'edit' : 'add';
    setEditing(false);
    setErrors({});
  };

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[field];
        return next;
      });
    }
  };

  const toggleConnector = (connectorId) => {
    setForm((current) => {
      const exists = current.connectors.includes(connectorId);
      const nextConnectors = exists
        ? current.connectors.filter((id) => id !== connectorId)
        : [...current.connectors, connectorId];
      return { ...current, connectors: nextConnectors };
    });
    if (errors.connectors) {
      setErrors((current) => {
        const next = { ...current };
        delete next.connectors;
        return next;
      });
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = onSave(form);
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setLiveNotice('Véhicule enregistré.');
    pendingFocusRef.current = 'edit';
    setEditing(false);
  };

  const handleDelete = () => {
    if (!vehicle) return;
    const previousVehicle = {
      ...vehicle,
      connectors: Array.isArray(vehicle.connectors) ? [...vehicle.connectors] : [],
    };
    onRemove();
    setEditing(false);
    setErrors({});
    setLiveNotice('Véhicule supprimé.');
    pendingFocusRef.current = 'add';

    toast('Véhicule supprimé', {
      duration: 6000,
      action: {
        label: 'Annuler',
        onClick: () => {
          onSave(previousVehicle);
          setLiveNotice('Suppression annulée. Véhicule restauré.');
          pendingFocusRef.current = 'edit';
        },
      },
    });
  };

  const liveRegion = (
    <p className="sr-only" role="status" aria-live="polite">
      {liveNotice}
    </p>
  );

  if (editing) {
    return (
      <Card className={`${styles.card} ${styles.fadeSwap}`}>
        {liveRegion}
        <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate aria-label={vehicle ? 'Modifier mon véhicule' : 'Ajouter un véhicule'}>
          <div className={styles.rowTwo}>
            <Field className={styles.field} data-invalid={Boolean(errors.brand) || undefined}>
              <FieldLabel htmlFor="vehicle-brand" className={`${styles.label} type-label-s`}>
                Marque
              </FieldLabel>
              <Input
                id="vehicle-brand"
                type="text"
                className={`${styles.input} ${errors.brand ? styles.inputError : ''}`}
                value={form.brand}
                onChange={(e) => updateField('brand', e.target.value)}
                placeholder="Ex. BYD, Tesla…"
                autoComplete="off"
                aria-invalid={Boolean(errors.brand)}
                aria-describedby={errors.brand ? 'vehicle-brand-error' : undefined}
              />
              {errors.brand && (
                <FieldError id="vehicle-brand-error" className={`${styles.errorText} type-caption`}>
                  {errors.brand}
                </FieldError>
              )}
            </Field>

            <Field className={styles.field} data-invalid={Boolean(errors.model) || undefined}>
              <FieldLabel htmlFor="vehicle-model" className={`${styles.label} type-label-s`}>
                Modèle
              </FieldLabel>
              <Input
                id="vehicle-model"
                type="text"
                className={`${styles.input} ${errors.model ? styles.inputError : ''}`}
                value={form.model}
                onChange={(e) => updateField('model', e.target.value)}
                placeholder="Ex. Atto 3, Model 3…"
                autoComplete="off"
                aria-invalid={Boolean(errors.model)}
                aria-describedby={errors.model ? 'vehicle-model-error' : undefined}
              />
              {errors.model && (
                <FieldError id="vehicle-model-error" className={`${styles.errorText} type-caption`}>
                  {errors.model}
                </FieldError>
              )}
            </Field>
          </div>

          <div className={styles.rowThree}>
            <Field className={styles.field} data-invalid={Boolean(errors.year) || undefined}>
              <FieldLabel htmlFor="vehicle-year" className={`${styles.label} type-label-s`}>
                Année
              </FieldLabel>
              <Input
                id="vehicle-year"
                type="text"
                inputMode="numeric"
                maxLength={4}
                className={`${styles.input} ${errors.year ? styles.inputError : ''}`}
                value={form.year}
                onChange={(e) => updateField('year', e.target.value.replace(/[^\d]/g, '').slice(0, 4))}
                placeholder="2024"
                aria-invalid={Boolean(errors.year)}
                aria-describedby={errors.year ? 'vehicle-year-error' : undefined}
              />
              {errors.year && (
                <FieldError id="vehicle-year-error" className={`${styles.errorText} type-caption`}>
                  {errors.year}
                </FieldError>
              )}
            </Field>

            <Field className={styles.field} data-invalid={Boolean(errors.maxAcKw) || undefined}>
              <FieldLabel htmlFor="vehicle-max-ac" className={`${styles.label} type-label-s`}>
                AC max (kW)
              </FieldLabel>
              <Input
                id="vehicle-max-ac"
                type="text"
                inputMode="decimal"
                className={`${styles.input} ${errors.maxAcKw ? styles.inputError : ''}`}
                value={form.maxAcKw}
                onChange={(e) => updateField('maxAcKw', e.target.value)}
                placeholder="11"
                aria-invalid={Boolean(errors.maxAcKw)}
                aria-describedby={errors.maxAcKw ? 'vehicle-ac-error' : undefined}
              />
              {errors.maxAcKw && (
                <FieldError id="vehicle-ac-error" className={`${styles.errorText} type-caption`}>
                  {errors.maxAcKw}
                </FieldError>
              )}
            </Field>

            <Field className={styles.field} data-invalid={Boolean(errors.maxDcKw) || undefined}>
              <FieldLabel htmlFor="vehicle-max-dc" className={`${styles.label} type-label-s`}>
                DC max (kW)
              </FieldLabel>
              <Input
                id="vehicle-max-dc"
                type="text"
                inputMode="decimal"
                className={`${styles.input} ${errors.maxDcKw ? styles.inputError : ''}`}
                value={form.maxDcKw}
                onChange={(e) => updateField('maxDcKw', e.target.value)}
                placeholder="100"
                aria-invalid={Boolean(errors.maxDcKw)}
                aria-describedby={errors.maxDcKw ? 'vehicle-dc-error' : undefined}
              />
              {errors.maxDcKw && (
                <FieldError id="vehicle-dc-error" className={`${styles.errorText} type-caption`}>
                  {errors.maxDcKw}
                </FieldError>
              )}
            </Field>
          </div>

          <FieldSet className={styles.connectorsFieldSet}>
            <FieldLegend variant="label" className={`${styles.label} ${styles.legend} type-label-s`}>
              Connecteurs
            </FieldLegend>

            {vehicle?.legacyAmbiguousGbt && (
              <div className={`${styles.legacyNotice} type-caption`} role="note">
                <Icon name="info" size={16} className={styles.legacyNoticeIcon} />
                <span>
                  Ancien connecteur GB/T enregistré : sélectionnez GB/T AC et/ou GB/T DC pour mettre à jour votre profil.
                </span>
              </div>
            )}

            <div className={styles.connectorCategories}>
              {VEHICLE_CONNECTOR_GROUPS.map((group) => {
                const headingId = `vehicle-connectors-group-${group.id.toLowerCase()}`;
                return (
                  <div
                    key={group.id}
                    className={styles.connectorCategory}
                    role="group"
                    aria-labelledby={headingId}
                    data-connector-category={group.id}
                  >
                    <div className={styles.categoryHeader}>
                      <span id={headingId} className={`${styles.categoryTitle} type-label-s`}>
                        {group.title}
                      </span>
                      <span className={`${styles.categorySubtitle} type-caption`}>
                        {group.subtitle}
                      </span>
                    </div>

                    <div className={styles.connectorGrid}>
                      {group.connectors.map((connector) => {
                        const selected = form.connectors.includes(connector.id);
                        return (
                          <button
                            key={connector.id}
                            type="button"
                            className={`${styles.connectorCard} ${selected ? styles.connectorCardSelected : ''}`}
                            onClick={() => toggleConnector(connector.id)}
                            aria-pressed={selected}
                            aria-label={`${connector.label}, ${group.id === 'AC' ? 'courant alternatif AC' : 'courant continu DC'}, ${connector.description}`}
                            aria-describedby={errors.connectors ? 'vehicle-connectors-error' : undefined}
                            data-connector={connector.id}
                            data-category={connector.category}
                            data-selected={selected ? 'true' : 'false'}
                          >
                            <span className={styles.connectorCardTop}>
                              <span className={styles.connectorCardIdentity}>
                                <span className={styles.connectorIconWrap} aria-hidden="true">
                                  <Icon name={group.icon} size={15} />
                                </span>
                                <span className={`${styles.connectorName} type-label-s`}>
                                  {connector.label}
                                </span>
                                <span
                                  className={`${styles.connectorBadge} ${group.id === 'DC' ? styles.connectorBadgeDc : styles.connectorBadgeAc}`}
                                  aria-hidden="true"
                                >
                                  {connector.category}
                                </span>
                              </span>
                              <span
                                className={`${styles.connectorCheck} ${selected ? styles.connectorCheckOn : ''}`}
                                aria-hidden="true"
                              >
                                {selected && <Icon name="check" size={13} />}
                              </span>
                            </span>
                            <span className={`${styles.connectorDesc} type-caption`}>
                              {connector.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {errors.connectors && (
              <FieldError id="vehicle-connectors-error" className={`${styles.errorText} type-caption`}>
                {errors.connectors}
              </FieldError>
            )}
          </FieldSet>

          <div className={`${styles.formActions} ${vehicle ? styles.formActionsWithDelete : ''}`}>
            {vehicle && (
              <button
                type="button"
                className={`${styles.deleteBtn} type-label-m`}
                onClick={handleDelete}
              >
                Supprimer
              </button>
            )}
            <div className={styles.formRightActions}>
              <Button
                type="button"
                variant="tertiary"
                className={styles.cancelBtn}
                onClick={cancelEdit}
              >
                Annuler
              </Button>
              <Button
                type="submit"
                variant="primary"
                className={styles.saveBtn}
              >
                Enregistrer
              </Button>
            </div>
          </div>
        </form>
      </Card>
    );
  }

  if (!vehicle) {
    return (
      <Card className={`${styles.card} ${styles.rowCard} ${styles.fadeSwap}`} data-vehicle-empty="true">
        {liveRegion}
        <Item className={styles.compactItem}>
          <ItemMedia className={styles.iconBadge} aria-hidden="true">
            <Icon name="electric_car" size={22} />
          </ItemMedia>
          <ItemContent className={styles.itemContent}>
            <ItemTitle className={`${styles.itemTitle} type-label-m`}>
              Ajoutez votre véhicule
            </ItemTitle>
            <ItemDescription className={`${styles.emptyDesc} type-body-s text-muted`}>
              Pour repérer les bornes compatibles avec votre connecteur.
            </ItemDescription>
          </ItemContent>
          <ItemActions className={styles.itemActions}>
            <Button
              ref={addBtnRef}
              variant="primary"
              className={styles.addBtn}
              onClick={openCreate}
              aria-label="Ajouter mon véhicule"
            >
              Ajouter
            </Button>
          </ItemActions>
        </Item>
      </Card>
    );
  }

  const vehicleName = [vehicle.brand, vehicle.model].filter(Boolean).join(' ').trim();
  const connectors = Array.isArray(vehicle.connectors) ? vehicle.connectors.filter(Boolean) : [];
  const hasYear = Number.isFinite(vehicle.year);
  const showLegacyGbtPill = Boolean(vehicle.legacyAmbiguousGbt) && connectors.length === 0;
  const hasConnectors = connectors.length > 0 || showLegacyGbtPill;
  const hasMeta = hasYear || hasConnectors;

  return (
    <Card className={`${styles.card} ${styles.rowCard} ${styles.fadeSwap}`} data-vehicle-saved="true">
      {liveRegion}
      <Item className={styles.compactItem}>
        <ItemMedia className={styles.iconBadge} aria-hidden="true">
          <Icon name="electric_car" size={22} />
        </ItemMedia>

        <ItemContent className={styles.itemContent}>
          <ItemTitle className={`${styles.savedTitle} type-card-title`}>
            {vehicleName}
          </ItemTitle>

          {hasMeta && (
            <div className={`${styles.metaRow} ${connectors.length > 2 ? styles.metaRowWrap : ''} type-body-s`}>
              {hasYear && <span className={styles.yearText}>{vehicle.year}</span>}
              {hasYear && hasConnectors && <span className={styles.dot} aria-hidden="true">·</span>}
              {hasConnectors && (
                <ul
                  className={`${styles.savedConnectors} ${connectors.length > 2 ? styles.savedConnectorsWrap : ''}`}
                  aria-label="Connecteurs enregistrés"
                >
                  {connectors.map((id) => {
                    const meta = CONNECTOR_BY_ID[id];
                    const iconName = meta?.category === 'DC' ? 'bolt' : 'power';
                    return (
                      <li key={id} className={`${styles.savedPill} type-caption`}>
                        <Icon name={iconName} size={14} className={styles.savedPillIcon} />
                        <span>{meta?.shortLabel ?? id}</span>
                      </li>
                    );
                  })}
                  {showLegacyGbtPill && (
                    <li className={`${styles.savedPillWarn} type-caption`}>
                      <Icon name="info" size={14} className={styles.savedPillIcon} />
                      <span>GB/T (à préciser)</span>
                    </li>
                  )}
                </ul>
              )}
            </div>
          )}
        </ItemContent>

        <ItemActions className={styles.itemActions}>
          <Button
            ref={editBtnRef}
            variant="tertiary"
            className={styles.editBtn}
            onClick={openEdit}
            aria-label={`Modifier le véhicule ${vehicleName}`}
          >
            Modifier
          </Button>
        </ItemActions>
      </Item>
    </Card>
  );
}
