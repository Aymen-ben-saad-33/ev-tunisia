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
import Logo from '../components/Logo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { inventoryMetadata, useStations } from '../features/bornes/index.js';
import {
  getPossibleDuplicateDisclosure,
  highPowerCount,
  locatedCount,
  totalStations,
  uniqueSiteCountNote,
} from '../features/statistiques/index.js';
import { formatDate } from '../shared/utils/format.js';
import styles from './Profile.module.css';

/** Page Paramètres : préférences locales, indicateurs de l’inventaire et informations sur l’application. */
export default function Profile() {
  const { theme, onToggleTheme } = useOutletContext();
  const { stations } = useStations();
  const duplicateDisclosure = getPossibleDuplicateDisclosure(stations);
  const total = totalStations(stations);
  const located = locatedCount(stations);
  const fastCount = highPowerCount(stations, 50);
  const updateDate = formatDate(inventoryMetadata.generated_on);

  const inventoryMetrics = [
    {
      id: 'records',
      icon: 'ev_station',
      label: 'Fiches recensées',
      value: total,
      accent: true,
    },
    {
      id: 'mapped',
      icon: 'map',
      label: 'Fiches affichables sur la carte',
      value: located,
      accent: true,
    },
    {
      id: 'fast',
      icon: 'speed',
      label: 'Recharge rapide (≥ 50 kW)',
      value: fastCount,
      accent: false,
    },
  ];

  return (
    <div className={styles.page}>
      <header className={styles.titleHeader}>
        <h1 className="type-h-l">Paramètres</h1>
      </header>

      <section aria-label="Identité de l’application">
        <Card className={styles.identityCard}>
          <span className={styles.avatar} aria-hidden="true">
            <Logo variant="mark" height={30} />
          </span>
          <div className={styles.identityCopy}>
            <Logo height={28} />
            <p className="type-body-s text-muted">
              Préférences locales · Enregistrées sur cet appareil
            </p>
          </div>
        </Card>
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
                    Thème actif : {theme === 'dark' ? 'Sombre' : 'Clair'}
                  </ItemDescription>
                </ItemContent>
              </div>
              <ItemActions className={styles.controlAction}>
                <ThemeToggle
                  theme={theme}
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
                    Interface disponible uniquement en français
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

      <section className={styles.groupBlock} aria-labelledby="inventory-title">
        <h2 id="inventory-title" className={`${styles.groupHeading} type-label-s text-subtle`}>
          Inventaire & réseau
        </h2>

        <div className={styles.kpiGrid} role="list" aria-label="Indicateurs de l’inventaire">
          {inventoryMetrics.map((metric) => (
            <Card
              key={metric.id}
              data-settings-kpi={metric.id}
              className={styles.kpiCard}
              role="listitem"
            >
              <span
                className={`${styles.kpiIcon} ${metric.accent ? styles.iconAccent : styles.iconNeutral}`}
                aria-hidden="true"
              >
                <Icon name={metric.icon} size={20} />
              </span>
              <strong className={`${styles.kpiValue} type-kpi ${metric.accent ? styles.kpiValueAccent : ''}`}>
                {metric.value}
              </strong>
              <span className={`${styles.kpiLabel} type-body-s`}>
                {metric.label}
              </span>
            </Card>
          ))}
        </div>

        <Card className={styles.infoCard} role="note" aria-labelledby="inventory-note-title">
          <div className={styles.infoHead}>
            <span className={`${styles.rowIcon} ${styles.iconNeutral}`} aria-hidden="true">
              <Icon name="info" size={18} />
            </span>
            <h3 id="inventory-note-title" className={`${styles.infoTitle} type-label-m`}>
              Périmètre de l’inventaire
            </h3>
          </div>
          <p className={`${styles.infoText} type-body-s`}>
            Cet inventaire non exhaustif recense {total} fiches, dont {located} disposent de coordonnées affichables sur la carte.{' '}
            {duplicateDisclosure.text}{' '}
            {uniqueSiteCountNote}
          </p>
          <p className={`${styles.infoMeta} type-caption text-subtle`}>
            Les fiches recensées et les coordonnées cartographiées ne valent pas vérification terrain d’une borne en service.
          </p>
        </Card>
      </section>

      <section className={styles.groupBlock} aria-labelledby="about-title">
        <h2 id="about-title" className={`${styles.groupHeading} type-label-s text-subtle`}>
          À propos
        </h2>
        <Card className={styles.groupCard}>
          <ItemGroup className={styles.groupList}>
            <Item className={styles.row} role="listitem">
              <ItemMedia className={`${styles.rowIcon} ${styles.iconNeutral}`} aria-hidden="true">
                <Icon name="person" size={18} />
              </ItemMedia>
              <ItemContent className={styles.rowCopy}>
                <ItemTitle className="type-label-m">Développeur</ItemTitle>
                <ItemDescription className={`${styles.aboutText} type-body-s text-muted`}>
                  Aymen Ben Saad
                </ItemDescription>
              </ItemContent>
            </Item>

            <ItemSeparator className={styles.rowSeparator} />

            <Item className={styles.row} role="listitem">
              <ItemMedia className={`${styles.rowIcon} ${styles.iconAccent}`} aria-hidden="true">
                <Icon name="info" size={18} />
              </ItemMedia>
              <ItemContent className={styles.rowCopy}>
                <ItemTitle className="type-label-m">Sources des données</ItemTitle>
                <ItemDescription className={`${styles.aboutText} type-body-s text-muted`}>
                  Données agrégées depuis Open Charge Map (CC BY 4.0), BYD / Helios, TotalEnergies et charge.tn (mise à jour du {updateDate}). Chaque fiche indique sa source d’origine.
                </ItemDescription>
              </ItemContent>
            </Item>

            <ItemSeparator className={styles.rowSeparator} />

            <Item className={styles.row} role="listitem">
              <ItemMedia className={`${styles.rowIcon} ${styles.iconWarning}`} aria-hidden="true">
                <Icon name="warning" size={18} />
              </ItemMedia>
              <ItemContent className={styles.rowCopy}>
                <ItemTitle className="type-label-m">Disponibilité en temps réel</ItemTitle>
                <ItemDescription className={`${styles.aboutText} type-body-s text-muted`}>
                  La disponibilité en temps réel n’est pas transmise par les opérateurs. Vérifiez l’état de la borne sur place avant de compter dessus pour un trajet critique.
                </ItemDescription>
              </ItemContent>
            </Item>

            <ItemSeparator className={styles.rowSeparator} />

            <Item className={styles.row} role="listitem">
              <ItemMedia className={`${styles.rowIcon} ${styles.iconNeutral}`} aria-hidden="true">
                <Icon name="schedule" size={18} />
              </ItemMedia>
              <ItemContent className={styles.rowCopy}>
                <ItemTitle className="type-label-m">Horaires et tarifs</ItemTitle>
                <ItemDescription className={`${styles.aboutText} type-body-s text-muted`}>
                  Les horaires d’ouverture, conditions d’accès et tarifs ne sont pas renseignés dans cet inventaire et peuvent évoluer. Confirmez ces détails auprès de l’opérateur avant votre déplacement.
                </ItemDescription>
              </ItemContent>
            </Item>
          </ItemGroup>
        </Card>
      </section>
    </div>
  );
}
