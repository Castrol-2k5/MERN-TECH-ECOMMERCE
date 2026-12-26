export const KpiCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'info', // 'info' | 'success' | 'warning' | 'danger' | 'purple' | 'neutral'
  theme = 'dark',
  trend,
  className = '',
  onClick
}) => {
  const isDark = theme === 'dark';

  const iconTones = {
    info: isDark ? 'bg-blue-500/15 text-blue-400 border-blue-500/30' : 'bg-blue-50 text-blue-600 border-blue-200',
    success: isDark ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : 'bg-emerald-50 text-emerald-600 border-emerald-200',
    warning: isDark ? 'bg-amber-500/15 text-amber-400 border-amber-500/30' : 'bg-amber-50 text-amber-600 border-amber-200',
    danger: isDark ? 'bg-rose-500/15 text-rose-400 border-rose-500/30' : 'bg-rose-50 text-rose-600 border-rose-200',
    purple: isDark ? 'bg-violet-500/15 text-violet-400 border-violet-500/30' : 'bg-violet-50 text-violet-600 border-violet-200',
    neutral: isDark ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-200'
  };

  const Component = onClick ? 'button' : 'div';

  return (
    <Component
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`text-left rounded-2xl border p-4 transition-all ${
        isDark
          ? 'bg-slate-900/90 border-slate-800/90 shadow-xs'
          : 'bg-white border-slate-200/90 shadow-xs'
      } ${onClick ? 'cursor-pointer hover:border-blue-500/50' : ''} ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-xs font-semibold truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {title}
          </p>
          <p
            className={`mt-1.5 text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums whitespace-nowrap ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}
          >
            {value}
          </p>
        </div>
        {Icon && (
          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconTones[tone] || iconTones.info}`}>
            <Icon className="w-5 h-5" aria-hidden="true" />
          </div>
        )}
      </div>

      {(subtitle || trend) && (
        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
          {subtitle && (
            <span className={`truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {subtitle}
            </span>
          )}
          {trend && (
            <span
              className={`font-semibold whitespace-nowrap shrink-0 tabular-nums ${
                trend.positive ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {trend.label}
            </span>
          )}
        </div>
      )}
    </Component>
  );
};

export default KpiCard;
