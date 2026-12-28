import { Package } from 'lucide-react';
import { Button } from './Button.jsx';

export const EmptyState = ({
  icon: Icon = Package,
  title = 'Chưa có dữ liệu',
  description = 'Không tìm thấy bản ghi nào phù hợp với điều kiện hiện tại.',
  actionLabel,
  onAction,
  theme = 'dark',
  className = ''
}) => {
  const isDark = theme === 'dark';

  return (
    <div
      className={`py-12 px-6 text-center flex flex-col items-center justify-center ${
        isDark ? 'text-slate-300' : 'text-slate-700'
      } ${className}`}
    >
      <div
        className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-3 border ${
          isDark
            ? 'bg-slate-800/80 border-slate-700 text-slate-400'
            : 'bg-slate-100 border-slate-200 text-slate-500'
        }`}
      >
        <Icon className="w-6 h-6" aria-hidden="true" />
      </div>
      <h3 className={`text-sm font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
        {title}
      </h3>
      {description && (
        <p className={`text-xs mt-1 max-w-md leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <Button
          variant="secondary"
          theme={theme}
          size="sm"
          onClick={onAction}
          className="mt-4"
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
};

export default EmptyState;
