import { useOutletContext } from 'react-router-dom';
import Icon from '../components/icons/Icon.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { useStations } from '../context/StationsContext.jsx';
import { locatedCount, totalStations } from '../utils/stats.js';
import styles from './Profile.module.css';

/** Profil et informations sur le projet. */
export default function Profile() {
  const { theme, onToggleTheme } = useOutletContext();
  const { stations } = useStations();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <span className={styles.avatar}><Icon name="person" size={32} /></span>
        <div>
          <h1 className="type-h-l">Profil</h1>
          <p className="type-body-s text-muted">Langue : Français</p>
        </div>
      </header>
      <section className={styles.card}>
        <h2 className="type-h-m">Apparence</h2>
        <ThemeToggle
          theme={theme}
          onToggle={onToggleTheme}
          className={`${styles.themeToggle} type-label-m`}
        />
      </section>
      <section className={styles.card}>
        <h2 className="type-h-m">À propos de l’application</h2>
        <p className="type-body-m text-muted">
          EV Tunisia aide à consulter les bornes de recharge recensées en Tunisie et à repérer celles dont la position est disponible. L’inventaire contient {totalStations(stations)} fiches, dont {locatedCount(stations)} affichables sur la carte.
        </p>
        <p className="type-body-m text-muted">
          Les informations proviennent des sources indiquées sur chaque fiche. La disponibilité en temps réel, les horaires et les tarifs ne sont pas renseignés dans cet inventaire; vérifiez ces détails auprès de l’opérateur avant votre déplacement.
        </p>
      </section>
      <section className={styles.card}>
        <h2 className="type-h-m">Auteur</h2>
        <p className="type-body-m text-muted">Aymen Ben Saad</p>
      </section>
    </div>
  );
}
