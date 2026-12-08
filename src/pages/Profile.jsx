import { useOutletContext } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from '@/components/ui/item';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Icon from '../components/icons/Icon.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import VehicleProfileCard from '../components/VehicleProfileCard.jsx';
import { inventoryMetadata, useStations } from '../features/bornes/index.js';
import { formatDate } from '../shared/utils/format.js';
import styles from './Profile.module.css';

const FORMATTED_UPDATE_DATE = formatDate(inventoryMetadata.generated_on);

/** Page Paramètres : Mon véhicule, Préférences et À propos (compacte, alignée à gauche). */
export default function Profile() {
  const { theme, themePreference, setThemePreference, onToggleTheme } = useOutletContext();
  const { vehicle, saveVehicle, removeVehicle } = useStations();

  const themeLabel = themePreference === 'system'
    ? `Automatique (${theme === 'dark' ? 'sombre' : 'clair'})`
    : `Thème ${theme === 'dark' ? 'sombre' : 'clair'}`;

  return (
    <div className={styles.page}>
      <header className={styles.titleHeader}>
        <h1 className="type-h-l">Paramètres</h1>
        <p className="type-body-s text-muted">
          Préférences enregistrées localement sur cet appareil
        </p>
      </header>

      <section className={styles.groupBlock} aria-labelledby="vehicle-section-title">
        <h2 id="vehicle-section-title" className={`${styles.groupHeading} type-label-s text-subtle`}>
          Mon véhicule
        </h2>
        <VehicleProfileCard
          vehicle={vehicle}
          onSave={saveVehicle}
          onRemove={removeVehicle}
        />
      </section>

      <section className={styles.groupBlock} aria-labelledby="preferences-title">
        <h2 id="preferences-title" className={`${styles.groupHeading} type-label-s text-subtle`}>
          Préférences
        </h2>
        <Card className={styles.groupCard}>
          <ItemGroup className={styles.groupList}>
            <Item className={`${styles.row} ${styles.controlRow}`} role="listitem">
              <div className={styles.rowLead}>
                <ItemMedia className={`${styles.rowIcon} ${styles.iconAccent} ${styles.themeIconStack}`} aria-hidden="true">
                  <span className={`${styles.themeGlyph} ${theme === 'light' ? styles.themeGlyphActive : ''}`}>
                    <Icon name="light_mode" size={18} />
                  </span>
                  <span className={`${styles.themeGlyph} ${theme === 'dark' ? styles.themeGlyphActive : ''}`}>
                    <Icon name="dark_mode" size={18} />
                  </span>
                </ItemMedia>
                <ItemContent className={styles.rowCopy}>
                  <ItemTitle className="type-label-m">Apparence</ItemTitle>
                  <ItemDescription className={`${styles.rowDesc} type-body-s text-muted`}>
                    {themeLabel}
                  </ItemDescription>
                </ItemContent>
              </div>
              <ItemActions className={styles.controlAction}>
                <ThemeToggle
                  theme={theme}
                  preference={themePreference}
                  onSelect={setThemePreference}
                  onToggle={onToggleTheme}
                  className={`${styles.themeToggle} type-label-s`}
                />
              </ItemActions>
            </Item>

            <ItemSeparator className={styles.rowSeparator} />

            <Item className={`${styles.row} ${styles.controlRow}`} role="listitem">
              <div className={styles.rowLead}>
                <ItemMedia className={`${styles.rowIcon} ${styles.iconNeutral}`} aria-hidden="true">
                  <Icon name="translate" size={18} />
                </ItemMedia>
                <ItemContent className={styles.rowCopy}>
                  <ItemTitle className="type-label-m">Langue</ItemTitle>
                  <ItemDescription className={`${styles.rowDesc} type-body-s text-muted`}>
                    Français
                  </ItemDescription>
                </ItemContent>
              </div>
              <ItemActions className={styles.controlAction}>
                <Select value="fr" onValueChange={() => {}}>
                  <SelectTrigger
                    className={styles.languageSelect}
                    aria-label="Langue de l’interface"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fr">Français</SelectItem>
                  </SelectContent>
                </Select>
              </ItemActions>
            </Item>
          </ItemGroup>
        </Card>
      </section>

      <section className={styles.groupBlock} aria-labelledby="about-title">
        <h2 id="about-title" className={`${styles.groupHeading} type-label-s text-subtle`}>
          À propos
        </h2>
        <Card className={styles.groupCard}>
          <ItemGroup className={styles.groupList}>
            <Item className={styles.row} role="listitem">
              <ItemMedia className={`${styles.rowIcon} ${styles.iconAccent}`} aria-hidden="true">
                <Icon name="ev_station" size={18} />
              </ItemMedia>
              <ItemContent className={styles.rowCopy}>
                <ItemTitle className="type-label-m">EV Tunisia</ItemTitle>
                <ItemDescription className={`${styles.aboutText} type-body-s text-muted`}>
                  Développé par EV Tunisia (Aymen Ben Saad)
                </ItemDescription>
              </ItemContent>
            </Item>

            <ItemSeparator className={styles.rowSeparator} />

            <Item className={styles.row} role="listitem">
              <ItemMedia className={`${styles.rowIcon} ${styles.iconNeutral}`} aria-hidden="true">
                <Icon name="info" size={18} />
              </ItemMedia>
              <ItemContent className={styles.rowCopy}>
                <ItemTitle className="type-label-m">Sources des données</ItemTitle>
                <ItemDescription className={`${styles.aboutText} type-body-s text-muted`}>
                  Open Charge Map (CC BY 4.0), BYD / Helios, TotalEnergies et charge.tn · Mise à jour du {FORMATTED_UPDATE_DATE}.
                </ItemDescription>
              </ItemContent>
            </Item>
          </ItemGroup>

          <div className={styles.disclaimerWrap}>
            <p className={`${styles.disclaimerText} type-caption text-muted`}>
              Données fournies à titre indicatif : la disponibilité en temps réel, les horaires et les tarifs ne sont pas garantis. Vérifiez auprès de l’opérateur avant un trajet critique.
            </p>
            <details className={styles.moreDetails}>
              <summary className={`${styles.moreSummary} type-caption`}>
                Précisions sur l’inventaire
              </summary>
              <p className={`${styles.moreBody} type-caption text-muted`}>
                Chaque station affiche sa source d’origine dans sa fiche détaillée. Certaines informations (connecteurs, puissance ou disponibilité) peuvent être incomplètes selon les données publiques disponibles.
              </p>
            </details>
          </div>
        </Card>
      </section>
    </div>
  );
}
