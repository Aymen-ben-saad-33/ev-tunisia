import { useMemo } from 'react';
import { inventoryMetadata, useStations } from '../features/bornes/index.js';
import {
  countByGovernorate,
  countByOperator,
  getPossibleDuplicateDisclosure,
  highPowerCount,
  lowPowerCount,
  totalStations,
  uniqueSiteCountNote,
} from '../features/statistiques/index.js';
import { formatDate } from '../shared/utils/format.js';
import styles from './Stats.module.css';

const accessLabels = {
  public: 'Accès public',
  clients: 'Réservées aux clients',
  restricted: 'Adhésion ou autorisation',
  unknown: 'Accès non précisé',
};

const percentage = (value, total) => (total ? Math.round((value / total) * 100) : 0);

/** Statistiques du réseau calculées sur toutes les stations. */
export default function Stats() {
  const { stations } = useStations();

  const total = totalStations(stations);
  const fast = highPowerCount(stations, 50);
  const standard = lowPowerCount(stations, 50);
  const powerUnknown = Math.max(0, total - fast - standard);
  const duplicateDisclosure = getPossibleDuplicateDisclosure(stations);
  const topGovernorates = useMemo(
    () => countByGovernorate(stations).slice(0, 5),
    [stations]
  );
  const operatorRows = useMemo(() => countByOperator(stations), [stations]);
  const topOperators = operatorRows.slice(0, 5);
  const operatorCount = operatorRows.filter(({ operator }) => operator !== 'Non precise (OCM)').length;
  const connectorCounts = useMemo(
    () => stations.reduce((counts, station) => {
      station.connectors.forEach((connector) => {
        counts[connector] = (counts[connector] ?? 0) + 1;
      });
      return counts;
    }, {}),
    [stations]
  );
  const connectors = Object.entries(connectorCounts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr'));
  const largestOperator = topOperators[0];
  const updateDate = formatDate(inventoryMetadata.generated_on);
  const accessCounts = useMemo(
    () => stations.reduce((counts, station) => {
      const access = station.access ?? 'unknown';
      counts[access] = (counts[access] ?? 0) + 1;
      return counts;
    }, {}),
    [stations]
  );
  const publicAccess = (accessCounts.public ?? 0) + (accessCounts.public_operator_listed ?? 0);
  const clientAccess = accessCounts.customers_only ?? 0;
  const typeRestricted = (accessCounts.membership_required ?? 0) + (accessCounts.private_notice_required ?? 0);
  const accessBreakdown = [
    { key: 'public', value: publicAccess },
    { key: 'clients', value: clientAccess },
    { key: 'restricted', value: typeRestricted },
    { key: 'unknown', value: Math.max(0, total - publicAccess - clientAccess - typeRestricted) },
  ];
  const largestGovernorate = topGovernorates[0];
  const nextGovernorate = topGovernorates[1];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={`${styles.eyebrow} type-label-s`}>Mobilité électrique · Tunisie</p>
          <h1 className="type-h-l">L’inventaire en un coup d’œil</h1>
          <p className={`${styles.subtitle} type-body-m`}>Stations recensées, accès indiqué et puissances publiées.</p>
          <p className={`${styles.inventoryNote} type-body-s`} role="note">
            Inventaire non exhaustif : {duplicateDisclosure.text} {uniqueSiteCountNote}
          </p>
        </div>
        <div className={styles.totalBadge} aria-label={`${total} stations recensées en Tunisie; inventaire non exhaustif`}>
          <strong className="type-kpi">{total}</strong>
          <span className="type-body-s">Stations recensées<br />en Tunisie</span>
        </div>
      </header>

      <section className={styles.insights} aria-label="Comprendre le réseau de recharge">
        <article className={styles.card} aria-labelledby="geography-title">
          <div className={styles.cardHeading}>
            <p className={`${styles.eyebrow} type-label-s`}>Où recharger</p>
            <h2 id="geography-title" className="type-h-m">Répartition par gouvernorat</h2>
            <p className="type-body-s">Les cinq zones qui regroupent le plus de stations.</p>
          </div>
          <div className={styles.geographyChart} role="list" aria-label="Stations par gouvernorat">
            {topGovernorates.map(({ governorate, count }) => (
              <div className={styles.geoRow} role="listitem" key={governorate}>
                <div className={styles.geoLabel}>
                  <span className="type-body-s">{governorate}</span>
                  <strong className="type-label-s">{count} {count > 1 ? 'bornes' : 'borne'}</strong>
                </div>
                <div
                  className={styles.geoTrack}
                  role="img"
                  aria-label={`${governorate} : ${count} ${count > 1 ? 'bornes' : 'borne'}`}
                >
                  <span style={{ width: `${largestGovernorate ? (count / largestGovernorate.count) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
          <p className={`${styles.insight} type-body-s`}>
            {largestGovernorate && nextGovernorate
              ? `${largestGovernorate.governorate} arrive en tête. Avec ${nextGovernorate.governorate}, ces deux gouvernorats regroupent ${largestGovernorate.count + nextGovernorate.count} stations.`
              : 'La répartition territoriale évolue avec les stations recensées.'}
          </p>
        </article>

        <article className={styles.card} aria-labelledby="access-title">
          <div className={styles.cardHeading}>
            <p className={`${styles.eyebrow} type-label-s`}>Avant de partir</p>
            <h2 id="access-title" className="type-h-m">Disponibilité & accès</h2>
            <p className="type-body-s">Les conditions d’accès indiquées par les opérateurs.</p>
          </div>
          <div className={styles.accessContent}>
            <div className={styles.accessVisual}>
              <strong className={styles.accessTotal}>
                <span className="type-kpi">{total}</span>
                <small className="type-body-s">stations</small>
              </strong>
              <div
                className={styles.accessTrack}
                role="img"
                aria-label={accessBreakdown.map(({ key, value }) => `${accessLabels[key]} : ${value}`).join(', ')}
              >
                {accessBreakdown.filter(({ value }) => value > 0).map(({ key, value }) => (
                  <span
                    className={styles[`accessSegment${key}`]}
                    key={key}
                    style={{ width: `${total ? (value / total) * 100 : 0}%` }}
                  />
                ))}
              </div>
            </div>
            <div className={styles.legend}>
              {accessBreakdown.filter(({ value }) => value > 0).map(({ key, value }) => (
                <div className={`${styles.legendRow} type-body-s`} data-access={key} key={key}>
                  <i
                    className={styles[`accessKey${key}`]}
                  />
                  <span>{accessLabels[key]}</span>
                  <strong className="type-label-s">{percentage(value, total)}%</strong>
                  <small className="type-body-s">{value}</small>
                </div>
              ))}
            </div>
          </div>
          <p className={`${styles.insight} type-body-s`}>
            {percentage(publicAccess, total)}% des stations affichent un accès public; {percentage(clientAccess, total)}% sont réservées aux clients.
            {typeRestricted > 0 && ` ${percentage(typeRestricted, total)}% nécessitent une adhésion ou une autorisation.`}
          </p>
          <p className={`${styles.disclaimer} type-body-s`}>
            La disponibilité en temps réel n’est pas fournie par les opérateurs. Vérifiez l’état sur place.
          </p>
        </article>

        <article className={`${styles.card} ${styles.powerCard}`} aria-labelledby="power-title">
          <div className={styles.cardHeading}>
            <p className={`${styles.eyebrow} type-label-s`}>Quelle puissance</p>
            <h2 id="power-title" className="type-h-m">Recharge rapide ou standard</h2>
            <p className="type-body-s">{fast} bornes rapides (≥ 50 kW) sur {total} stations.</p>
          </div>
          <div
            className={styles.powerTrack}
            role="img"
            aria-label={`${fast} bornes rapides de 50 kW ou plus, ${standard} bornes de moins de 50 kW, ${powerUnknown} sans puissance précisée`}
          >
          <span className={styles.fastSegment} style={{ width: `${total ? (fast / total) * 100 : 0}%` }} />
          <span className={styles.standardSegment} style={{ width: `${total ? (standard / total) * 100 : 0}%` }} />
          <span className={styles.unknownPowerSegment} style={{ width: `${total ? (powerUnknown / total) * 100 : 0}%` }} />
          </div>
          <div className={styles.powerLegend}>
            <div className="type-body-s"><i className={styles.fastKey} /><span>Rapide ≥ 50 kW</span><strong className="type-label-m">{fast}</strong></div>
            <div className="type-body-s"><i className={styles.standardKey} /><span>Standard &lt; 50 kW</span><strong className="type-label-m">{standard}</strong></div>
          {powerUnknown > 0 && (
            <div className="type-body-s"><i className={styles.unknownPowerKey} /><span>Puissance non précisée</span><strong className="type-label-m">{powerUnknown}</strong></div>
          )}
          </div>
          <p className={`${styles.insight} type-body-s`}>
            Privilégiez les bornes DC pour les trajets longs et les bornes AC en ville ou lors d’un stationnement prolongé.
          </p>
        </article>
      </section>

      <section className={styles.secondaryInsights} aria-label="Opérateurs, prises et sources">
        <article className={styles.card} aria-labelledby="operators-title">
          <div className={styles.cardHeading}>
            <p className={`${styles.eyebrow} type-label-s`}>Qui gère le réseau</p>
            <h2 id="operators-title" className="type-h-m">Les opérateurs</h2>
            <p className="type-body-s">Les principaux noms associés aux stations répertoriées.</p>
          </div>
          <div className={styles.operatorChart} role="list" aria-label="Stations par opérateur">
            {topOperators.map(({ operator, count }) => (
              <div className={styles.operatorRow} role="listitem" key={operator}>
                <div className={styles.geoLabel}>
                  <span className="type-body-s">{operator === 'Non precise (OCM)' ? 'Opérateur non précisé' : operator}</span>
                  <strong className="type-label-s">{count}</strong>
                </div>
                <div
                  className={styles.geoTrack}
                  role="img"
                  aria-label={`${operator} : ${count} ${count > 1 ? 'stations' : 'station'}`}
                >
                  <span style={{ width: `${largestOperator ? (count / largestOperator.count) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
          <p className={`${styles.insight} type-body-s`}>
            {operatorCount} noms de gestionnaires ou de lieux d’accueil sont identifiés; une station reste attribuée à un opérateur non précisé. Les moyens d’accès et de paiement peuvent varier.
          </p>
        </article>

        <article className={styles.card} aria-labelledby="connectors-title">
          <div className={styles.cardHeading}>
            <p className={`${styles.eyebrow} type-label-s`}>Votre véhicule est-il compatible ?</p>
            <h2 id="connectors-title" className="type-h-m">Types de prises</h2>
            <p className="type-body-s">Connecteurs explicitement indiqués pour les stations.</p>
          </div>
          {connectors.length > 0 ? (
            <ul className={styles.connectorList} aria-label="Types de prises disponibles">
              {connectors.map(([connector, count]) => (
                <li className={styles.connectorBadge} key={connector}>
                  <span className="type-label-m">{connector}</span>
                  <strong className="type-kpi">{count}</strong>
                  <small className="type-body-s">{count > 1 ? 'stations' : 'station'}</small>
                </li>
              ))}
            </ul>
          ) : (
            <p className={`${styles.insight} type-body-s`}>Les connecteurs ne sont pas précisés dans l’inventaire. Type 2 est courant en AC; CCS en DC.</p>
          )}
          <p className={`${styles.insight} type-body-s`}>Vérifiez toujours la compatibilité de votre câble avant de vous déplacer.</p>
        </article>

        <article className={`${styles.card} ${styles.sourcesCard}`} aria-labelledby="sources-title">
          <div className={styles.sourceIntro}>
            <div className={styles.cardHeading}>
              <p className={`${styles.eyebrow} type-label-s`}>Clarté des sources</p>
              <h2 id="sources-title" className="type-h-m">Transparence & sources</h2>
              <p className="type-body-s">Données agrégées à partir de sources communautaires et officielles.</p>
            </div>
            <p className={`${styles.updateDate} type-body-s`}>Dernière mise à jour <strong className="type-label-s">{updateDate}</strong></p>
          </div>
          <ul className={styles.sourceList} aria-label="Sources de l’inventaire">
            <li className="type-body-s">Open Charge Map <span>CC BY 4.0</span></li>
            <li className="type-body-s">BYD / Helios</li>
            <li className="type-body-s">TotalEnergies</li>
            <li className="type-body-s">charge.tn</li>
          </ul>
        </article>
      </section>

      <aside className={styles.takeaway} aria-labelledby="takeaway-title">
        <span className={`${styles.takeawayMark} type-label-s`} aria-hidden="true">01</span>
        <div>
          <p className={`${styles.eyebrow} type-label-s`}>À retenir</p>
          <h2 id="takeaway-title" className="type-h-m">Un réseau cartographié, mais des trajets à préparer.</h2>
          <p className="type-body-m">
            {total} bornes de recharge sont répertoriées; {percentage(publicAccess, total)}% indiquent un accès public et {operatorCount} noms de gestionnaires ou de lieux d’accueil sont identifiés. {connectors.length} types de prises sont recensés, mais seules {fast} bornes atteignent au moins 50 kW. L’inventaire a été actualisé le {updateDate} depuis des sources communautaires et officielles. Vérifiez l’accès, le câble compatible et les modalités de paiement avant le départ.
          </p>
        </div>
      </aside>
    </div>
  );
}
