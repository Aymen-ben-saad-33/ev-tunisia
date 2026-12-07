import { Empty } from '@/components/ui/empty';
import { cn } from '@/lib/utils';
import Button from './Button.jsx';
import Icon from './icons/Icon.jsx';
import noResultsLight from '../assets/empty-states/no-results-light.svg';
import noResultsDark from '../assets/empty-states/no-results-dark.svg';
import offlineLight from '../assets/empty-states/offline-light.svg';
import offlineDark from '../assets/empty-states/offline-dark.svg';
import styles from './EmptyState.module.css';

const CONTENT = {
  'no-results': {
    title: 'Aucune station trouvée',
    message: 'Aucun résultat pour votre recherche. Essayez un autre nom, opérateur, localité ou gouvernorat.',
    action: 'Réinitialiser les filtres',
    icon: 'search',
    art: [noResultsLight, noResultsDark],
  },
  offline: {
    title: 'Connexion interrompue',
    message: 'Impossible de charger les bornes pour le moment. Vérifiez votre connexion Internet.',
    action: 'Réessayer',
    icon: 'power_off',
    art: [offlineLight, offlineDark],
  },
};

/** États vides — adaptateur sur shadcn/ui Empty (@/components/ui/empty). */
export default function EmptyState({ variant = 'no-results', onAction, compact = false, title, message, actionLabel }) {
  const c = CONTENT[variant];
  return (
    <Empty as="section" className={cn('border-solid', styles.state, compact && styles.compact)} aria-live="polite">
      {compact ? (
        <span className={`${styles.iconBox} ${variant === 'offline' ? styles.iconOffline : ''}`}><Icon name={c.icon} size={24} /></span>
      ) : (
        <picture>
          <img className={`${styles.art} ${styles.artLight}`} src={c.art[0]} alt="" width="320" height="210" loading="lazy" decoding="async" />
          <img className={`${styles.art} ${styles.artDark}`} src={c.art[1]} alt="" aria-hidden="true" width="320" height="210" loading="lazy" decoding="async" />
        </picture>
      )}
      <h2 className={compact ? 'type-label-m' : 'type-h-m'}>{title ?? c.title}</h2>
      <p className="type-body-m text-muted">{message ?? c.message}</p>
      {onAction && <Button variant={variant === 'offline' ? 'primary' : 'secondary'} onClick={onAction}>{actionLabel ?? c.action}</Button>}
    </Empty>
  );
}
