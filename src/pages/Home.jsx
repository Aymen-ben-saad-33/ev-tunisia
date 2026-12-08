import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Icon from '../components/icons/Icon.jsx';
import Logo from '../components/Logo.jsx';
import SearchBar from '../components/SearchBar.jsx';
import StationCard from '../components/StationCard.jsx';
import { useStations } from '../features/bornes/index.js';
import { countByType, highPowerCount as countHighPower } from '../features/statistiques/index.js';
import { formatPower } from '../shared/utils/format.js';
import styles from './Home.module.css';

const EVHero3D = lazy(() => import('../components/home/EVHero3D.jsx'));

function Hero3DFallback() {
  return <div className={styles.hero3dPlaceholder} aria-hidden="true" />;
}

/** Smooth viewport-triggered count-up for network KPI values (respects reduced motion). */
function AnimatedStatValue({ target }) {
  const [display, setDisplay] = useState(target);
  const elRef = useRef(null);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduced || hasAnimatedRef.current || target <= 0) {
      setDisplay(target);
      return undefined;
    }

    const node = elRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setDisplay(target);
      return undefined;
    }

    let rafId = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || hasAnimatedRef.current) return;
        hasAnimatedRef.current = true;
        io.disconnect();

        const duration = 650;
        const start = performance.now();
        const tick = (now) => {
          const progress = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          setDisplay(Math.round(target * eased));
          if (progress < 1) rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      },
      { threshold: 0.3 },
    );

    io.observe(node);
    return () => {
      io.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [target]);

  return <span ref={elRef} className={`${styles.statValue} type-kpi`}>{display}</span>;
}

const HOW_IT_WORKS_STEPS = [
  {
    num: '01',
    icon: 'search',
    title: 'Recherchez',
    body: 'Recherchez par ville, localité, gouvernorat ou opérateur.',
  },
  {
    num: '02',
    icon: 'speed',
    title: 'Comparez',
    body: 'Comparez la puissance, les connecteurs, les accès et les caractéristiques des stations.',
  },
  {
    num: '03',
    icon: 'info',
    title: 'Vérifiez',
    body: 'Consultez les informations disponibles et vérifiez auprès de l’opérateur les données susceptibles d’évoluer.',
  },
];

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const outletContext = useOutletContext();
  const theme = outletContext?.theme ?? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const onToggleTheme = outletContext?.onToggleTheme;

  const { stations, query, setQuery, openSheet, activeFilterCount } = useStations();
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const searchWrapRef = useRef(null);
  const pageRef = useRef(null);

  const typeCounts = useMemo(
    () => Object.fromEntries(countByType(stations).map(({ type, count }) => [type, count])),
    [stations],
  );
  const fastCount = useMemo(() => countHighPower(stations, 50), [stations]);

  const kpis = useMemo(() => [
    { icon: 'power', value: typeCounts.AC ?? 0, label: 'Bornes AC' },
    { icon: 'bolt', value: typeCounts.DC ?? 0, label: 'Bornes DC' },
    { icon: 'ev_station', value: typeCounts.MIXED ?? 0, label: (typeCounts.MIXED ?? 0) > 1 ? 'Bornes mixtes' : 'Borne mixte' },
    { icon: 'speed', value: fastCount, label: 'Puissance ≥ 50 kW' },
  ], [typeCounts, fastCount]);

  const previewStations = useMemo(
    () => stations.filter((s) => s.mapReady).slice(0, 4),
    [stations],
  );

  // Smooth top-to-bottom page-load & scroll reveal for all sections (respects reduced motion)
  useEffect(() => {
    const root = pageRef.current;
    if (!root) return undefined;
    const nodes = Array.from(root.querySelectorAll('[data-reveal]'));
    if (nodes.length === 0) return undefined;

    const revealAll = () => {
      nodes.forEach((el) => el.setAttribute('data-visible', 'true'));
    };

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduced || typeof IntersectionObserver === 'undefined') {
      revealAll();
      return undefined;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.setAttribute('data-visible', 'true');
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.01, rootMargin: '0px 0px 80px 0px' },
    );

    nodes.forEach((el) => io.observe(el));

    // Guarantee smooth top-to-bottom cascade completes even without scrolling
    const fallbackTimer = window.setTimeout(revealAll, 900);

    return () => {
      window.clearTimeout(fallbackTimer);
      io.disconnect();
    };
  }, [previewStations.length]);

  const trimmedQuery = query.trim().toLowerCase();
  const suggestions = useMemo(() => {
    if (!trimmedQuery) return [];
    return stations
      .filter((s) => {
        const haystack = [
          s.name,
          s.locality,
          s.governorate,
          s.operator,
          ...(s.connectors ?? []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(trimmedQuery);
      })
      .slice(0, 5);
  }, [stations, trimmedQuery]);

  const showSuggestions = searchFocused && trimmedQuery.length > 0;

  useEffect(() => {
    setActiveSuggestion(-1);
  }, [trimmedQuery]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(event.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('pointerdown', handleOutsideClick);
    return () => document.removeEventListener('pointerdown', handleOutsideClick);
  }, []);

  const handleSearchKeyDown = (event) => {
    if (!showSuggestions) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveSuggestion((prev) => (suggestions.length ? (prev + 1) % suggestions.length : -1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveSuggestion((prev) => (suggestions.length ? (prev <= 0 ? suggestions.length - 1 : prev - 1) : -1));
    } else if (event.key === 'Escape') {
      setSearchFocused(false);
    } else if (event.key === 'Enter' && activeSuggestion >= 0 && suggestions[activeSuggestion]) {
      event.preventDefault();
      const target = suggestions[activeSuggestion];
      setSearchFocused(false);
      navigate(`/bornes/${target.id}`, { state: { backgroundLocation: location } });
    }
  };

  return (
    <div ref={pageRef} className={styles.page}>
      {/* App logo header first at the very top of the page */}
      <header className={`${styles.heroTopBar} ${styles.enter}`} style={{ '--enter-delay': '0ms' }}>
        <div className={styles.brandMark}>
          <Logo height={32} />
        </div>
        {onToggleTheme && (
          <button
            type="button"
            className={`${styles.themeBtn} type-label-s`}
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'}
          >
            <Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} size={16} />
            <span>{theme === 'dark' ? 'Clair' : 'Sombre'}</span>
          </button>
        )}
      </header>

      {/* Side-by-side desktop hero (left text column + right 3D scene) / stacked mobile hero (3D scene first, then text) */}
      <section className={styles.hero} aria-labelledby="home-title">
        <div className={styles.hero3dStage} aria-hidden="true">
          <Suspense fallback={<Hero3DFallback />}>
            <EVHero3D theme={theme} />
          </Suspense>
        </div>

        <div className={styles.heroCopy}>
          <div className={styles.heroText}>
            <p className={`${styles.eyebrow} ${styles.enter} type-label-s`} style={{ '--enter-delay': '70ms' }}>
              Réseau de recharge · Tunisie
            </p>
            <h1 id="home-title" className={`${styles.heroTitle} ${styles.enter} type-h-xl`} style={{ '--enter-delay': '140ms' }}>
              La recharge électrique,{' '}
              <span className={styles.heroAccent}>partout en Tunisie.</span>
            </h1>
            <p className={`${styles.heroSubtitle} ${styles.enter} type-body-l text-muted`} style={{ '--enter-delay': '210ms' }}>
              Trouvez une borne, comparez les puissances et préparez vos trajets en véhicule électrique en toute simplicité.
            </p>
            <p className={`${styles.trustNote} ${styles.enter} type-caption text-subtle`} style={{ '--enter-delay': '270ms' }}>
              Un inventaire indépendant et transparent pour préparer vos trajets.
            </p>
          </div>
          <div className={`${styles.heroActions} ${styles.enter}`} style={{ '--enter-delay': '330ms' }}>
            <Button as={Link} to="/carte" icon="map">
              Explorer la carte
            </Button>
            <Button as={Link} to="/bornes" variant="secondary">
              Voir les bornes
            </Button>
          </div>
        </div>
      </section>

      <div className={styles.bodyFlow}>

        {/* SECTION 04 — SMART CHARGING STATION SEARCH */}
        <section
          className={styles.searchSection}
          aria-labelledby="home-search-title"
          data-reveal=""
          style={{ '--reveal-delay': '60ms' }}
        >
          <div className={styles.sectionIntro}>
            <h2 id="home-search-title" className="type-h-m">Trouvez votre borne de recharge</h2>
            <p className="type-body-m text-muted">
              Recherchez une station par ville, gouvernorat, localité ou opérateur.
            </p>
          </div>

          <div
            ref={searchWrapRef}
            className={styles.searchBoxWrap}
            onFocusCapture={() => setSearchFocused(true)}
            onKeyDown={handleSearchKeyDown}
          >
            <SearchBar
              value={query}
              onChange={setQuery}
              placeholder="Ville, station ou opérateur..."
              onSubmit={() => {
                setSearchFocused(false);
                navigate('/bornes');
              }}
              onOpenFilters={openSheet}
              filterCount={activeFilterCount}
            />

            {showSuggestions && (
              <div className={styles.suggestionsPanel} role="listbox" aria-label="Suggestions de bornes">
                {suggestions.length > 0 ? (
                  <>
                    <ul className={styles.suggestionsList}>
                      {suggestions.map((station, idx) => (
                        <li key={station.id}>
                          <Link
                            to={`/bornes/${station.id}`}
                            state={{ backgroundLocation: location }}
                            className={`${styles.suggestionItem} ${idx === activeSuggestion ? styles.suggestionActive : ''}`}
                            role="option"
                            aria-selected={idx === activeSuggestion}
                            onClick={() => setSearchFocused(false)}
                          >
                            <span className={styles.suggestionIcon} aria-hidden="true">
                              <Icon name="ev_station" size={18} />
                            </span>
                            <span className={styles.suggestionCopy}>
                              <strong className="type-label-m">{station.name}</strong>
                              <span className="type-caption text-muted">
                                {station.locality} · {station.governorate} · {formatPower(station.powerKw)}
                              </span>
                            </span>
                            <Icon name="chevron_right" size={16} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <div className={styles.suggestionsFooter}>
                      <button
                        type="button"
                        className={`${styles.suggestionsAllBtn} type-label-s`}
                        onClick={() => {
                          setSearchFocused(false);
                          navigate('/bornes');
                        }}
                      >
                        Voir tous les résultats pour « {query.trim()} »
                      </button>
                    </div>
                  </>
                ) : (
                  <div className={styles.suggestionsEmpty} role="status">
                    <p className="type-body-s text-muted">
                      Aucune station ne correspond à « {query.trim()} ». Essayez une autre ville ou réinitialisez la recherche.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* SECTION 05 — CHARGING NETWORK STATISTICS */}
        <section aria-label="Statistiques du réseau de recharge" className={styles.statsSection} data-reveal="">
          <div className={styles.kpis}>
            {kpis.map((item, idx) => (
              <article
                key={item.label}
                className={styles.statCard}
                data-reveal=""
                style={{ '--reveal-delay': `${idx * 65}ms` }}
              >
                <div className={styles.statHeader}>
                  <span className={styles.statIcon} aria-hidden="true">
                    <Icon name={item.icon} size={20} />
                  </span>
                  <AnimatedStatValue target={item.value} />
                </div>
                <p className={`${styles.statLabel} type-body-s text-muted`}>{item.label}</p>
              </article>
            ))}
          </div>
        </section>

        {/* SECTION 06 — CHARGING STATIONS HIGHLIGHTS */}
        {previewStations.length > 0 && (
          <section aria-labelledby="preview-title" className={styles.sectionBlock} data-reveal="">
            <div className={styles.sectionHeader}>
              <div className={styles.sectionHeadingGroup}>
                <h2 id="preview-title" className="type-h-m">Bornes géolocalisées</h2>
                <p className="type-body-s text-muted">
                  Découvrez quelques stations référencées dans notre réseau.
                </p>
              </div>
              <Button as={Link} to="/bornes" variant="tertiary">
                Voir toutes les bornes
              </Button>
            </div>
            <ul className={styles.previewList}>
              {previewStations.map((station, idx) => (
                <li key={station.id} data-reveal="" style={{ '--reveal-delay': `${idx * 65}ms` }}>
                  <StationCard station={station} to={`/bornes/${station.id}`} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* SECTION 07 — HOW IT WORKS */}
        <section aria-labelledby="steps-title" className={styles.contentSection} data-reveal="">
          <div className={styles.sectionHeadingGroup}>
            <h2 id="steps-title" className="type-h-m">Comment trouver une borne ?</h2>
          </div>
          <ol className={styles.steps}>
            {HOW_IT_WORKS_STEPS.map((step, idx) => (
              <li
                key={step.num}
                className={styles.stepCard}
                data-reveal=""
                style={{ '--reveal-delay': `${idx * 75}ms` }}
              >
                <div className={styles.stepTop}>
                  <span className={styles.stepIcon} aria-hidden="true">
                    <Icon name={step.icon} size={24} />
                  </span>
                  <span className={styles.stepNum}>{step.num}</span>
                </div>
                <strong className="type-card-title">{step.title}</strong>
                <p className="type-body-s text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* SECTION 08 — FINAL CONVERSION SECTION */}
        <section aria-labelledby="final-cta-title" className={styles.finalCta} data-reveal="">
          <div className={styles.finalCtaCopy}>
            <h2 id="final-cta-title" className="type-h-l">Prêt à prendre la route électrique ?</h2>
            <p className="type-body-m text-muted">
              Explorez le réseau de recharge et préparez votre prochain trajet en Tunisie.
            </p>
          </div>
          <div className={styles.finalCtaActions}>
            <Button as={Link} to="/carte" icon="map">
              Explorer la carte
            </Button>
            <Button as={Link} to="/bornes" variant="secondary">
              Découvrir les bornes
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
