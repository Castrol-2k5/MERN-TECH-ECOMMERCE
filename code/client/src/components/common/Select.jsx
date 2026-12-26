import { useId } from 'react';
import { ChevronDown } from 'lucide-react';

export const Select = ({
  label,
  error,
  options = [],
  placeholder,
  theme = 'light',
  className = '',
  id: idProp,
  children,
  ...props
}) => {
  const generatedId = useId();
  const selectId = idProp || generatedId;
  const isDark = theme === 'dark';

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={selectId}
          className={`block text-xs font-semibold mb-1.5 ${
            isDark ? 'text-slate-300' : 'text-slate-700'
          }`}
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <select
          id={selectId}
          className={`w-full h-10 appearance-none rounded-xl border pl-3.5 pr-9 text-sm font-medium transition-colors focus:outline-none focus:ring-2 cursor-pointer disabled:cursor-not-allowed ${
            isDark
              ? 'bg-slate-950/80 text-slate-100 border-slate-700 focus:border-blue-500 focus:ring-blue-500/20 disabled:bg-slate-900 disabled:text-slate-500'
              : 'bg-white text-slate-900 border-slate-300 focus:border-blue-600 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-500'
          } ${error ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20' : ''} ${className}`}
          {...props}
        >
          {placeholder && (
            <option value="" className={isDark ? 'bg-slate-900 text-slate-400' : 'bg-white text-slate-400'}>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option
              key={opt.value}
              value={opt.value}
              disabled={opt.disabled}
              className={isDark ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-900'}
            >
              {opt.label}
            </option>
          ))}
          {children}
        </select>
        <ChevronDown
          className={`w-4 h-4 pointer-events-none absolute right-3 ${
            isDark ? 'text-slate-400' : 'text-slate-500'
          }`}
          aria-hidden="true"
        />
      </div>
      {error && <p className="mt-1 text-xs text-rose-500 font-medium">{error}</p>}
    </div>
  );
};

export default Select;
