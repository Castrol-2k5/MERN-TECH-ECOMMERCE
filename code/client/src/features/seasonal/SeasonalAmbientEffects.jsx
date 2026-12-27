import './seasonalTheme.css';

const SNOW_ITEMS = Array.from({ length: 22 }, (_, i) => {
  const isFar = i % 2 === 0;
  return {
    key: i,
    char: isFar ? '•' : i % 3 === 0 ? '❄' : '❅',
    style: {
      left: `${((i * 4.55) % 98 + 1).toFixed(1)}vw`,
      fontSize: `${isFar ? 7 + (i % 4) : 12 + (i % 5)}px`,
      opacity: isFar ? 0.42 : 0.82,
      animationDuration: `${isFar ? 13 + (i % 6) : 8.5 + (i % 5)}s`,
      animationDelay: `-${(i * 1.15).toFixed(1)}s`,
      '--drift': `${(i % 2 === 0 ? 1 : -1) * (18 + (i % 22))}px`,
    },
  };
});

const PETAL_ITEMS = Array.from({ length: 20 }, (_, i) => {
  const size = 9 + (i % 5);
  return {
    key: i,
    style: {
      left: `${((i * 4.9) % 97 + 1.5).toFixed(1)}vw`,
      width: `${size}px`,
      height: `${size}px`,
      opacity: Number((0.58 + (i % 3) * 0.14).toFixed(2)),
      animationDuration: `${8.5 + (i % 6) * 1.4}s`,
      animationDelay: `-${(i * 0.9).toFixed(1)}s`,
      '--drift': `${(i % 2 === 0 ? 1 : -1) * (22 + (i % 26))}px`,
    },
  };
});

export default function SeasonalAmbientEffects({ theme, showFalling = true }) {
  if (theme !== 'noel' && theme !== 'tet') return null;
  return (
    <>
      <div className="sf-ambient-aura" aria-hidden="true" />
      {showFalling && (
        <div className="sf-falling-layer" aria-hidden="true">
          {theme === 'noel'
            ? SNOW_ITEMS.map((item) => (
                <span key={item.key} className="sf-flake" style={item.style}>
                  {item.char}
                </span>
              ))
            : PETAL_ITEMS.map((item) => (
                <span key={item.key} className="sf-petal" style={item.style} />
              ))}
        </div>
      )}
    </>
  );
}
