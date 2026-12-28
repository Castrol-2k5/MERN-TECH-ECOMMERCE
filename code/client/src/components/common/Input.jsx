import { useId } from 'react';

export const Input = ({
  label,
  error,
  hint,
  icon: Icon,
  rightElement,
  theme = 'light',
  className = '',
  id: idProp,
  ...props
}) => {
  const generatedId = useId();
  const inputId = idProp || generatedId;
  const isDark = theme === 'dark';

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className={`block text-xs font-semibold mb-1.5 ${
            isDark ? 'text-slate-300' : 'text-slate-700'
          }`}
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {Icon && (
          <div
            className={`absolute left-3.5 pointer-events-none flex items-center justify-center ${
              isDark ? 'text-slate-400' : 'text-slate-400'
            }`}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
          </div>
        )}
        <input
          id={inputId}
          className={`w-full h-10 rounded-xl border px-3.5 text-sm transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed ${
            isDark
              ? 'bg-slate-950/80 text-slate-100 placeholder:text-slate-500 border-slate-700 focus:border-blue-500 focus:ring-blue-500/20 disabled:bg-slate-900 disabled:text-slate-500'
              : 'bg-white text-slate-900 placeholder:text-slate-400 border-slate-300 focus:border-blue-600 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-500'
          } ${Icon ? 'pl-10' : ''} ${rightElement ? 'pr-11' : ''} ${
            error
              ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
              : ''
          } ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-3 flex items-center">{rightElement}</div>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-rose-500 font-medium">{error}</p>}
      {!error && hint && (
        <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{hint}</p>
      )}
    </div>
  );
};

export default Input;
