import { useOutletContext } from 'react-router-dom';
import Icon from '../components/icons/Icon.jsx';
import Logo from '../components/Logo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { useStations } from '../features/bornes/index.js';
import { getPossibleDuplicateDisclosure, highPowerCount, locatedCount, totalStations } from '../features/statistiques/index.js';
import styles from './Profile.module.css';

/** Paramètres, profil et informations sur l'application (style iOS Grouped Inset Settings). */
export default function Profile() {
  const { theme, onToggleTheme } = useOutletContext();
  const { stations } = useStations();
  const duplicateDisclosure = getPossibleDuplicateDisclosure(stations);
  const total = totalStations(stations);
  const located = locatedCount(stations);
  const fastCount = highPowerCount(stations, 50);

  return (
    <div className={styles.page}>
      <header className={styles.titleHeader}>
        <h1 className="type-h-l">Réglages</h1>
      </header>

      <section className={styles.identityCard} aria-label="Identité de l’application">
        <span className={styles.avatar} aria-hidden="true">
          <Icon name="person" size={26} />
        </span>
        <div className={styles.identityCopy}>
          <Logo height={44} />
          <p className="type-body-s text-muted">
            Profil local · Préférences enregistrées sur cet appareil
          </p>
        </div>
      </section>

      <section className={styles.groupBlock} aria-labelledby="preferences-title">
        <h2 id="preferences-title" className={`${styles.groupHeading} type-label-s text-subtle`}>
          Préférences
        </h2>
        <div className={styles.groupCard}>
          <div className={styles.row}>
            <span className={`${styles.rowIcon} ${styles.iconAccent} ${styles.themeIconStack}`} aria-hidden="true">
              <span className={`${styles.themeGlyph} ${theme === 'light' ? styles.themeGlyphActive : ''}`}>
                <Icon name="light_mode" size={18} />
              </span>
              <span className={`${styles.themeGlyph} ${theme === 'dark' ? styles.themeGlyphActive : ''}`}>
                <Icon name="dark_mode" size={18} />
              </span>
            </span>
            <div className={styles.rowBody}>
              <div className={styles.rowCopy}>
                <span className="type-label-m">Apparence</span>
                <span className="type-body-s text-muted">
                  Thème actif : {theme === 'dark' ? 'Sombre' : 'Clair'}
                </span>
              </div>
              <ThemeToggle
                theme={theme}
                onToggle={onToggleTheme}
                className={`${styles.themeToggle} type-label-s`}
              />
            </div>
          </div>

          <div className={styles.row}>
            <span className={`${styles.rowIcon} ${styles.iconNeutral}`} aria-hidden="true">
              <Icon name="info" size={18} />
            </span>
            <div className={styles.rowBody}>
              <span className="type-label-m">Langue</span>
              <span className={`${styles.rowValue} type-body-m text-muted`}>Français</span>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.groupBlock} aria-labelledby="inventory-title">
        <h2 id="inventory-title" className={`${styles.groupHeading} type-label-s text-subtle`}>
          Inventaire & réseau
        </h2>
        <div className={styles.groupCard}>
          <div className={styles.row}>
            <span className={`${styles.rowIcon} ${styles.iconAccent}`} aria-hidden="true">
              <Icon name="ev_station" size={18} />
            </span>
            <div className={styles.rowBody}>
              <span className="type-label-m">Bornes recensées</span>
              <span className={`${styles.rowValue} type-label-m`}>{total}</span>
            </div>
          </div>

          <div className={styles.row}>
            <span className={`${styles.rowIcon} ${styles.iconAccent}`} aria-hidden="true">
              <Icon name="map" size={18} />
            </span>
            <div className={styles.rowBody}>
              <span className="type-label-m">Affichables sur la carte</span>
              <span className={`${styles.rowValue} type-label-m`}>{located}</span>
            </div>
          </div>

          <div className={styles.row}>
            <span className={`${styles.rowIcon} ${styles.iconNeutral}`} aria-hidden="true">
              <Icon name="speed" size={18} />
            </span>
            <div className={styles.rowBody}>
              <span className="type-label-m">Recharge rapide (≥ 50 kW)</span>
              <span className={`${styles.rowValue} type-label-m`}>{fastCount}</span>
            </div>
          </div>
        </div>
        <p className={`${styles.groupFooter} type-body-s text-subtle`}>
          Inventaire non exhaustif contenant {total} bornes, dont {located} affichables sur la carte. {duplicateDisclosure.text}
        </p>
      </section>

      <section className={styles.groupBlock} aria-labelledby="about-title">
        <h2 id="about-title" className={`${styles.groupHeading} type-label-s text-subtle`}>
          À propos
        </h2>
        <div className={styles.groupCard}>
          <div className={styles.row}>
            <span className={`${styles.rowIcon} ${styles.iconNeutral}`} aria-hidden="true">
              <Icon name="person" size={18} />
            </span>
            <div className={styles.rowBody}>
              <span className="type-label-m">Développeur</span>
              <span className={`${styles.rowValue} type-body-m text-muted`}>Aymen Ben Saad</span>
            </div>
          </div>
        </div>
        <p className={`${styles.groupFooter} type-body-s text-subtle`}>
          Les informations proviennent des sources indiquées sur chaque borne. La disponibilité en temps réel, les horaires et les tarifs ne sont pas renseignés dans cet inventaire ; vérifiez ces détails auprès de l’opérateur avant votre déplacement.
        </p>
      </section>
    </div>
  );
}
