export const Skeleton = ({ theme = 'dark', className = '' }) => {
  const isDark = theme === 'dark';
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg ${
        isDark ? 'bg-slate-800/80' : 'bg-slate-200/80'
      } ${className}`}
    />
  );
};

export const ProductCardSkeleton = () => (
  <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3.5">
    <Skeleton theme="light" className="w-full aspect-4/3 rounded-xl" />
    <div className="space-y-2">
      <Skeleton theme="light" className="h-4 w-4/5" />
      <Skeleton theme="light" className="h-4 w-2/3" />
      <Skeleton theme="light" className="h-3 w-1/2" />
    </div>
    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
      <Skeleton theme="light" className="h-5 w-24" />
      <Skeleton theme="light" className="h-9 w-9 rounded-xl" />
    </div>
  </div>
);

export const KpiCardSkeleton = ({ theme = 'dark' }) => (
  <div
    className={`rounded-2xl border p-4 space-y-2.5 ${
      theme === 'dark'
        ? 'bg-slate-900/90 border-slate-800'
        : 'bg-white border-slate-200'
    }`}
  >
    <div className="flex items-center justify-between">
      <Skeleton theme={theme} className="h-3.5 w-24" />
      <Skeleton theme={theme} className="h-8 w-8 rounded-xl" />
    </div>
    <Skeleton theme={theme} className="h-7 w-32" />
    <Skeleton theme={theme} className="h-3 w-20" />
  </div>
);

export default Skeleton;
