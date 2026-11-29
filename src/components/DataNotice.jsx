import styles from './DataNotice.module.css';

export default function DataNotice() {
  return (
    <aside className={`${styles.notice} type-body-s`}>
      <p>Inventaire initial du 12 novembre 2026 : 40 stations recensées, 10 localisées. Cet inventaire n'est pas exhaustif.</p>
      <p className={styles.sources}>
        Sources :{' '}
        <a href="https://services.totalenergies.tn/reseau-de-bornes-de-recharges-electriques" target="_blank" rel="noopener noreferrer">TotalEnergies</a>
        {' · '}
        <a href="https://byd.tn/byd-borne-recharge" target="_blank" rel="noopener noreferrer">BYD / Helios</a>
        {' · '}
        <a href="https://charge.tn/reseaux" target="_blank" rel="noopener noreferrer">charge.tn</a>
      </p>
    </aside>
  );
}
