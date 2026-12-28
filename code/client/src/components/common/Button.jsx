export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  theme = 'light',
  isLoading = false,
  disabled = false,
  className = '',
  icon: Icon,
  type = 'button',
  ...props
}) => {
  const isDark = theme === 'dark';

  const variantStyles = {
    primary:
      'bg-blue-600 hover:bg-blue-700 text-white shadow-sm border border-transparent active:bg-blue-800 focus-visible:outline-2 focus-visible:outline-blue-500 focus-visible:outline-offset-2',
    secondary: isDark
      ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 active:bg-slate-600 focus-visible:outline-2 focus-visible:outline-blue-500 focus-visible:outline-offset-2'
      : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 active:bg-slate-300 focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2',
    outline: isDark
      ? 'bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 active:bg-slate-700 focus-visible:outline-2 focus-visible:outline-blue-500 focus-visible:outline-offset-2'
      : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 active:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2',
    outlinePrimary: isDark
      ? 'bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/40 active:bg-blue-500/25'
      : 'bg-white hover:bg-blue-50 text-blue-600 border border-blue-600 active:bg-blue-100',
    dark: 'bg-slate-900 hover:bg-slate-800 text-white shadow-sm border border-slate-800 active:bg-black',
    ghost: isDark
      ? 'bg-transparent hover:bg-slate-800/80 text-slate-300 hover:text-white border border-transparent active:bg-slate-800'
      : 'bg-transparent hover:bg-slate-100 text-slate-700 border border-transparent active:bg-slate-200',
    danger: isDark
      ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-sm border border-transparent active:bg-rose-700 focus-visible:outline-2 focus-visible:outline-rose-400 focus-visible:outline-offset-2'
      : 'bg-rose-600 hover:bg-rose-700 text-white shadow-sm border border-transparent active:bg-rose-800 focus-visible:outline-2 focus-visible:outline-rose-600 focus-visible:outline-offset-2',
    success: isDark
      ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm border border-transparent active:bg-emerald-700'
      : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm border border-transparent active:bg-emerald-800'
  };

  const sizeStyles = {
    sm: 'h-8 text-xs px-3 rounded-xl gap-1.5 font-semibold whitespace-nowrap',
    md: 'h-10 text-sm px-4 rounded-xl gap-2 font-semibold whitespace-nowrap',
    lg: 'h-11 text-sm sm:text-base px-5 rounded-xl gap-2 font-bold whitespace-nowrap',
    icon: 'h-9 w-9 p-0 rounded-xl shrink-0',
    iconSm: 'h-8 w-8 p-0 rounded-lg shrink-0'
  };

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0 ${variantStyles[variant] || variantStyles.primary} ${sizeStyles[size] || sizeStyles.md} ${className}`}
      {...props}
    >
      {isLoading ? (
        <svg
          className="animate-spin h-4 w-4 text-current shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      ) : Icon ? (
        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
      ) : null}
      {children}
    </button>
  );
};

export default Button;
