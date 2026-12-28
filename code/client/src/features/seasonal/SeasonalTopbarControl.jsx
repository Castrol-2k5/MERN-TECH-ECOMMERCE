import { setSeasonalTheme, setSeasonalPrefs } from './seasonalStorage.js';

const OPTIONS = [
  { id: 'default', label: 'Mặc định', icon: '✨' },
  { id: 'noel', label: 'Noel', icon: '❄️' },
  { id: 'tet', label: 'Tết', icon: '🧧' },
];

export default function SeasonalTopbarControl({ theme = 'default', prefs = { falling: true, flower: 'mai' } }) {
  const activeFalling = prefs?.falling !== false;
  const isTet = theme === 'tet';

  return (
    <div className="inline-flex items-center gap-1.5" role="group" aria-label="Chọn giao diện mùa vụ">
      <div className="inline-flex items-center rounded-full border border-white/20 bg-white/10 p-0.5 gap-0.5">
        {OPTIONS.map((opt) => {
          const active = theme === opt.id;
          const activeCls =
            opt.id === 'noel'
              ? 'bg-red-600 text-amber-100 shadow-xs'
              : opt.id === 'tet'
              ? 'bg-amber-400 text-red-950 shadow-xs'
              : 'bg-white text-slate-900 shadow-xs';
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSeasonalTheme(opt.id)}
              aria-pressed={active}
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                active ? activeCls : 'text-slate-200 hover:text-white'
              }`}
            >
              <span aria-hidden="true">{opt.icon}</span> {opt.label}
            </button>
          );
        })}
      </div>

      {theme !== 'default' && (
        <button
          type="button"
          onClick={() => setSeasonalPrefs({ falling: !activeFalling })}
          title={activeFalling ? 'Tắt hiệu ứng rơi' : 'Bật hiệu ứng rơi'}
          aria-pressed={activeFalling}
          className="px-2 py-0.5 rounded-full border border-amber-300/40 bg-white/10 hover:bg-amber-300/25 text-[11px] font-semibold text-amber-100 whitespace-nowrap cursor-pointer transition-colors"
        >
          {theme === 'tet' ? (prefs?.flower === 'dao' ? '🌸' : '🌼') : '❄️'} {activeFalling ? 'Bật' : 'Tắt'}
        </button>
      )}

      {isTet && (
        <button
          type="button"
          onClick={() => setSeasonalPrefs({ flower: prefs?.flower === 'dao' ? 'mai' : 'dao' })}
          title="Đổi Hoa Mai / Hoa Đào"
          className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full border border-amber-300/40 bg-white/10 hover:bg-amber-300/25 text-[11px] font-semibold text-amber-100 whitespace-nowrap cursor-pointer transition-colors"
        >
          {prefs?.flower === 'dao' ? '🌸 Đào' : '🌼 Mai'}
        </button>
      )}
    </div>
  );
}
