import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Badge } from './Badge.jsx';

export const PageHeader = ({
  title,
  subtitle,
  badge,
  badgeVariant = 'info',
  backTo,
  backLabel = 'Quay lại',
  actions,
  theme = 'dark',
  className = ''
}) => {
  const isDark = theme === 'dark';

  return (
    <div
      className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b ${
        isDark ? 'border-slate-800/80' : 'border-slate-200'
      } ${className}`}
    >
      <div className="min-w-0 space-y-1">
        {backTo && (
          <Link
            to={backTo}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold mb-1 transition-colors ${
              isDark
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <h1
            className={`text-xl sm:text-2xl font-extrabold tracking-tight ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}
          >
            {title}
          </h1>
          {badge && (
            <Badge variant={badgeVariant} theme={theme} size="sm">
              {badge}
            </Badge>
          )}
        </div>

        {subtitle && (
          <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>
      )}
    </div>
  );
};

export default PageHeader;
