import styles from './Button.module.css';
import Icon from './icons/Icon.jsx';

/**
 * <Button>, <Button as="a" href=...>, <Button as={Link} to=...>
 * variant : "primary" | "secondary"
 */
export default function Button({ as: Tag = 'button', variant = 'primary', icon, block = false, className = '', children, ...rest }) {
  const cls = [styles.btn, styles[variant], block ? styles.block : '', 'type-label-m', className].filter(Boolean).join(' ');
  const typeProp = Tag === 'button' ? { type: 'button' } : {};
  return (
    <Tag className={cls} {...typeProp} {...rest}>
      {icon && <Icon name={icon} size={20} />}
      <span>{children}</span>
    </Tag>
  );
}
