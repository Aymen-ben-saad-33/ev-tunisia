import { forwardRef } from 'react';
import { Button as ShadcnButton } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import styles from './Button.module.css';
import Icon from './icons/Icon.jsx';

const VARIANT_MAP = {
  primary: 'default',
  secondary: 'secondary',
  tertiary: 'ghost',
  destructive: 'destructive',
  iconOnly: 'ghost',
};

/**
 * Adaptateur mince au-dessus de shadcn/ui Button (@/components/ui/button).
 * Conserve l'API existante : <Button>, <Button as="a" href=...>, <Button as={Link} to=...>
 * variant : "primary" | "secondary" | "tertiary" | "destructive" | "iconOnly"
 */
const Button = forwardRef(function Button({
  as: Tag = 'button',
  variant = 'primary',
  icon,
  block = false,
  static: isStatic = false,
  className = '',
  children,
  ...rest
}, ref) {
  const hasLabel = children != null;
  const shadcnVariant = VARIANT_MAP[variant] ?? 'default';
  const shadcnSize = variant === 'iconOnly' ? 'icon' : variant === 'tertiary' ? 'tertiary' : 'default';

  const cls = cn(
    styles.btn,
    styles[variant] || styles.primary,
    block && styles.block,
    icon && hasLabel && styles.withIcon,
    isStatic && styles.static,
    'type-label-m',
    className
  );

  const content = (
    <>
      {icon && <Icon name={icon} size={20} />}
      {hasLabel && <span>{children}</span>}
    </>
  );

  if (Tag !== 'button') {
    return (
      <ShadcnButton asChild ref={ref} variant={shadcnVariant} size={shadcnSize} className={cls}>
        <Tag {...rest}>{content}</Tag>
      </ShadcnButton>
    );
  }

  return (
    <ShadcnButton
      ref={ref}
      type="button"
      variant={shadcnVariant}
      size={shadcnSize}
      className={cls}
      {...rest}
    >
      {content}
    </ShadcnButton>
  );
});

export default Button;
