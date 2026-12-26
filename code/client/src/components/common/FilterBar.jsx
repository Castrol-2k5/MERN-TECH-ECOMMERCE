import { Search, RotateCcw } from 'lucide-react';
import { Input } from './Input.jsx';
import { Button } from './Button.jsx';

export const FilterBar = ({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Tìm kiếm...',
  children,
  onReset,
  showReset = false,
  theme = 'dark',
  className = ''
}) => {
  const isDark = theme === 'dark';

  return (
    <div
      className={`rounded-2xl border p-3.5 flex flex-col md:flex-row md:items-center gap-3 ${
        isDark
          ? 'bg-slate-900/90 border-slate-800'
          : 'bg-white border-slate-200 shadow-xs'
      } ${className}`}
    >
      {typeof onSearchChange === 'function' && (
        <div className="flex-1 min-w-[220px]">
          <Input
            theme={theme}
            icon={Search}
            value={searchValue || ''}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
          />
        </div>
      )}

      {children && (
        <div className="flex flex-wrap items-center gap-2.5">{children}</div>
      )}

      {showReset && onReset && (
        <Button
          variant="ghost"
          theme={theme}
          size="sm"
          icon={RotateCcw}
          onClick={onReset}
        >
          Đặt lại
        </Button>
      )}
    </div>
  );
};

export default FilterBar;
