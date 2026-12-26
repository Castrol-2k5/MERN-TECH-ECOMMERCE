import { BADGE_TONES } from '../../utils/statusBadges.js';

const VARIANT_TO_TONE = {
  default: 'neutral',
  neutral: 'neutral',
  primary: 'info',
  info: 'info',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
  purple: 'purple'
};

export const Badge = ({
  children,
  variant = 'default',
  theme = 'light',
  size = 'md',
  dot = false,
  icon: Icon,
  className = '',
  ...props
}) => {
  const toneKey = VARIANT_TO_TONE[variant] || 'neutral';
  const tone = BADGE_TONES[toneKey] || BADGE_TONES.neutral;
  const themeClass =
    variant === 'dark'
      ? 'bg-slate-900 text-white border-slate-700'
      : variant === 'outline'
      ? theme === 'dark'
        ? 'bg-transparent text-slate-300 border-slate-700'
        : 'bg-transparent text-slate-700 border-slate-300'
      : theme === 'dark'
      ? tone.dark
      : tone.light;

  const sizeStyles = {
    sm: 'text-xs px-2 py-0.5 font-semibold',
    md: 'text-xs px-2.5 py-1 font-semibold',
    lg: 'text-[13px] px-3 py-1 font-semibold'
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border whitespace-nowrap shrink-0 leading-none transition-colors ${themeClass} ${sizeStyles[size] || sizeStyles.md} ${className}`}
      {...props}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${tone.dot}`} aria-hidden="true" />}
      {Icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      <span className="[&>svg]:inline-block [&>svg]:align-[-0.15em] [&>svg]:mr-1.5 [&>svg]:shrink-0">
        {children}
      </span>
    </span>
  );
};

export default Badge;
