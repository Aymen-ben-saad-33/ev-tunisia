import { useOutletContext } from 'react-router-dom';
import Icon from '../components/icons/Icon.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import styles from './Profile.module.css';

/** Profil et informations sur le projet. */
export default function Profile() {
  const { theme, onToggleTheme } = useOutletContext();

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
        <h2 className="type-h-m">À propos de l’application</h2>
        <p className="type-body-m text-muted">
          EV Tunisia présente un inventaire initial de 40 fiches. Seules les stations avec coordonnées GPS vérifiées sont affichées sur la carte.
        </p>
        <p className="type-body-m text-muted">
          Les informations opérationnelles en temps réel ne sont pas fournies par cette source.
        </p>
      </section>
      <section className={styles.card}>
        <h2 className="type-h-m">Auteur</h2>
        <p className="type-body-m text-muted">Aymen Ben Saad</p>
      </section>
      <section className={styles.card}>
        <h2 className="type-h-m">Apparence</h2>
        <ThemeToggle
          theme={theme}
          onToggle={onToggleTheme}
          className={`${styles.themeToggle} type-label-m`}
        />
      </section>
    </div>
  );
}
