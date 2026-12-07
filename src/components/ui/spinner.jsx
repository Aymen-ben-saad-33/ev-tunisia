import { cn } from '@/lib/utils';
import Icon from '@/components/icons/Icon.jsx';

function Spinner({ className, size = 16, ...props }) {
  return (
    <Icon
      name="loader"
      size={size}
      data-slot="spinner"
      role="status"
      aria-label="Chargement"
      className={cn('animate-spin', className)}
      {...props}
    />
  );
}

export { Spinner };
