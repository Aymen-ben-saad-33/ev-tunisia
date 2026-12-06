import styles from './Button.module.css';
import Icon from './icons/Icon.jsx';

/**
 * <Button>, <Button as="a" href=...>, <Button as={Link} to=...>
 * variant : "primary" | "secondary" | "tertiary" | "destructive" | "iconOnly"
 */
export default function Button({
  as: Tag = 'button',
  variant = 'primary',
  icon,
  block = false,
  static: isStatic = false,
  className = '',
  children,
  ...rest
}) {
  const hasLabel = children != null;
  const cls = [
    styles.btn,
    styles[variant] || styles.primary,
    block ? styles.block : '',
    icon && hasLabel ? styles.withIcon : '',
    isStatic ? styles.static : '',
    'type-label-m',
    className,
  ].filter(Boolean).join(' ');
  const typeProp = Tag === 'button' ? { type: 'button' } : {};
  return (
    <Tag className={cls} {...typeProp} {...rest}>
      {icon && <Icon name={icon} size={20} />}
      {hasLabel && <span>{children}</span>}
    </Tag>
  );
}
