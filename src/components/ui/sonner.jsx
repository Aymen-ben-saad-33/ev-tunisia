import { Toaster as Sonner } from 'sonner';
import Icon from '@/components/icons/Icon.jsx';

const Toaster = ({ theme = 'light', ...props }) => (
  <Sonner
    theme={theme}
    className="toaster group"
    icons={{
      success: <Icon name="check" size={16} />,
      info: <Icon name="info" size={16} />,
      warning: <Icon name="warning" size={16} />,
      error: <Icon name="warning" size={16} />,
      loading: <Icon name="loader" size={16} className="animate-spin" />,
    }}
    style={{
      '--normal-bg': 'var(--popover)',
      '--normal-text': 'var(--popover-foreground)',
      '--normal-border': 'var(--border)',
      '--border-radius': 'var(--radius)',
    }}
    toastOptions={{
      classNames: {
        toast: 'cn-toast',
      },
    }}
    {...props}
  />
);

export { Toaster };
