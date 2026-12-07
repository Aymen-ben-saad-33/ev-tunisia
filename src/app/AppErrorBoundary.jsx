import { Component } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import Logo from '../components/Logo.jsx';
import styles from './AppErrorBoundary.module.css';

export default class AppErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Erreur inattendue dans EV Tunisia.', error, errorInfo);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className={styles.page} aria-labelledby="application-error-title">
        <Alert variant="destructive" className={styles.panel}>
          <Logo variant="mark" height={36} />
          <AlertTitle id="application-error-title" className="type-h-m">Une erreur inattendue est survenue.</AlertTitle>
          <AlertDescription className="type-body-m text-muted">
            L’application n’a pas pu afficher cette page. Rechargez-la pour réessayer.
          </AlertDescription>
          <button type="button" className={`${styles.reload} type-label-m`} onClick={() => window.location.reload()}>
            Recharger l’application
          </button>
        </Alert>
      </main>
    );
  }
}
