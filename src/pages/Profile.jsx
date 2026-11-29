import Icon from '../components/icons/Icon.jsx';
import styles from './Profile.module.css';

/** Profil : simple placeholder. */
export default function Profile() {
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
        <h2 className="type-h-m">Bientôt disponible</h2>
        <p className="type-body-m text-muted">
          Le compte utilisateur, les bornes favorites et l'historique de recharge arrivent dans une prochaine version.
        </p>
      </section>
      <section className={styles.card}>
        <h2 className="type-h-m">Auteur</h2>
        <p className="type-body-m text-muted">Aymen Ben Saad</p>
      </section>
    </div>
  );
}
