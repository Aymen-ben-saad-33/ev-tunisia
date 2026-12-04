import { useOutletContext } from 'react-router-dom';
import Icon from '../components/icons/Icon.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { useStations } from '../features/bornes/index.js';
import { getPossibleDuplicateDisclosure, locatedCount, totalStations } from '../features/statistiques/index.js';
import styles from './Profile.module.css';

/** Profil et informations sur le projet. */
export default function Profile() {
  const { theme, onToggleTheme } = useOutletContext();
  const { stations } = useStations();
  const duplicateDisclosure = getPossibleDuplicateDisclosure(stations);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <span className={styles.avatar}><Icon name="person" size={32} /></span>
        <div>
          <h1 className="type-h-l">Profil</h1>
          <p className="type-body-s text-muted">Langue : Français</p>
        </div>
      </header>
      <section className={styles.section} aria-labelledby="appearance-title">
        <div className={styles.settingRow}>
          <div className={styles.settingCopy}>
            <h2 id="appearance-title" className="type-h-m">Apparence</h2>
            <p className="type-body-s text-muted">
              Thème actif : {theme === 'dark' ? 'Sombre' : 'Clair'}
            </p>
          </div>
          <ThemeToggle
            theme={theme}
            onToggle={onToggleTheme}
            className={`${styles.themeToggle} type-label-m`}
          />
        </div>
      </section>
      <section className={styles.section} aria-labelledby="about-title">
        <h2 id="about-title" className="type-h-m">À propos de l’application</h2>
        <p className={`${styles.copy} type-body-m text-muted`}>
          EV Tunisia aide à consulter les bornes de recharge recensées en Tunisie et à repérer celles dont la position est disponible. L’inventaire non exhaustif contient {totalStations(stations)} bornes, dont {locatedCount(stations)} affichables sur la carte. {duplicateDisclosure.text}
        </p>
        <p className={`${styles.copy} type-body-m text-muted`}>
          Les informations proviennent des sources indiquées sur chaque borne. La disponibilité en temps réel, les horaires et les tarifs ne sont pas renseignés dans cet inventaire; vérifiez ces détails auprès de l’opérateur avant votre déplacement.
        </p>
        <p className={`${styles.copy} type-body-m text-muted`}><strong>Développeur :</strong> Aymen Ben Saad</p>
      </section>
    </div>
  );
}
