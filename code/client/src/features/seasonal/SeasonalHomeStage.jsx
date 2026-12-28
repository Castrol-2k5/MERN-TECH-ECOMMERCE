import { useEffect, useMemo, useRef, useState } from 'react';
import { buildSeasonalGifts } from './buildSeasonalGifts.js';
import { setSeasonalPrefs } from './seasonalStorage.js';
import './seasonalTheme.css';

const PINE_SVG = `<svg viewBox="0 0 190 296" width="190" height="296" fill="none">
  <defs>
    <linearGradient id="sfpTop" x1="95" y1="22" x2="95" y2="95" gradientUnits="userSpaceOnUse"><stop stop-color="#22c55e"/><stop offset="1" stop-color="#15803d"/></linearGradient>
    <linearGradient id="sfpMid" x1="95" y1="78" x2="95" y2="176" gradientUnits="userSpaceOnUse"><stop stop-color="#16a34a"/><stop offset="1" stop-color="#14532d"/></linearGradient>
    <linearGradient id="sfpBot" x1="95" y1="158" x2="95" y2="264" gradientUnits="userSpaceOnUse"><stop stop-color="#15803d"/><stop offset="1" stop-color="#052e16"/></linearGradient>
  </defs>
  <path d="M95 170 L176 254 Q146 266 122 254 Q95 270 68 254 Q44 266 14 254 Z" fill="url(#sfpBot)"/>
  <path d="M95 128 L162 210 Q138 220 118 210 Q95 224 72 210 Q52 220 28 210 Z" fill="url(#sfpMid)"/>
  <path d="M95 88 L148 164 Q126 174 110 164 Q95 176 80 164 Q64 174 42 164 Z" fill="url(#sfpMid)"/>
  <path d="M95 54 L132 122 Q116 130 95 126 Q74 130 58 122 Z" fill="url(#sfpTop)"/>
  <path d="M95 22 L118 82 Q106 88 95 86 Q84 88 72 82 Z" fill="#22c55e"/>
  <path d="M95 22 L106 48 Q95 40 84 48 Z" fill="#f8fafc" opacity="0.92"/>
  <path d="M58 122 Q74 112 95 118 Q116 112 132 122 Q118 130 95 124 Q72 130 58 122 Z" fill="#f1f5f9" opacity="0.72"/>
  <path d="M28 210 Q52 198 72 210 Q95 200 118 210 Q138 198 162 210 Q140 218 118 212 Q95 222 72 212 Q50 218 28 210 Z" fill="#f1f5f9" opacity="0.65"/>
  <path d="M62 110 Q95 130 128 108" stroke="#fde047" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M40 166 Q95 192 150 164" stroke="#facc15" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  <path d="M24 228 Q95 256 168 224" stroke="#fde047" stroke-width="4" fill="none" stroke-linecap="round"/>
</svg>`;

const STAR_SVG = `<svg viewBox="0 0 48 48" width="48" height="48" fill="none">
  <path d="M24 2 L30 17 L46 18 L34 29 L38 45 L24 36 L10 45 L14 29 L2 18 L18 17 Z" fill="#fbbf24" stroke="#fffbeb" stroke-width="1.5"/>
  <path d="M24 10 L27.5 20 L38 21 L30 28.5 L32.5 39 L24 33 L15.5 39 L18 28.5 L10 21 L20.5 20 Z" fill="#fef9c3"/>
</svg>`;

function svgBlossom(cx, cy, s = 1) {
  return `<g transform="translate(${cx},${cy}) scale(${s})">
    <circle cx="0" cy="-6" r="4.8" fill="var(--blossom-main)"/>
    <circle cx="5.7" cy="-1.9" r="4.8" fill="var(--blossom-hi)"/>
    <circle cx="3.5" cy="4.9" r="4.8" fill="var(--blossom-main)"/>
    <circle cx="-3.5" cy="4.9" r="4.8" fill="var(--blossom-hi)"/>
    <circle cx="-5.7" cy="-1.9" r="4.8" fill="var(--blossom-main)"/>
    <circle cx="0" cy="0" r="2.6" fill="var(--blossom-stamen)"/>
  </g>`;
}

const BLOSSOM_COORDS = [
  [34, 152, 1.15], [52, 138, 1.25], [70, 150, 1.0], [24, 132, 0.95], [44, 120, 1.1],
  [158, 128, 1.2], [178, 118, 1.15], [192, 136, 1.0], [140, 114, 1.1], [164, 102, 1.05],
  [48, 96, 1.2], [68, 84, 1.1], [32, 80, 1.0], [58, 66, 1.15], [82, 76, 1.0],
  [138, 76, 1.2], [160, 68, 1.1], [176, 82, 0.95], [148, 54, 1.15], [124, 62, 1.05],
  [96, 42, 1.25], [118, 34, 1.15], [108, 58, 1.1], [78, 48, 1.1], [106, 20, 1.0],
  [96, 102, 1.2], [118, 118, 1.15], [76, 118, 1.1], [136, 144, 1.1], [114, 148, 0.95],
  [64, 166, 0.95], [152, 158, 0.9], [84, 134, 1.05], [126, 90, 1.1], [90, 74, 1.1],
];
const BUD_COORDS = [
  [26, 144], [62, 126], [186, 124], [152, 110], [40, 86], [76, 66], [168, 58], [122, 42], [92, 28], [110, 128], [74, 140],
];
const TET_TREE_SVG = `<svg viewBox="0 0 230 310" width="224" height="302" fill="none">
  <path d="M80 250 H150 L140 302 H90 Z" fill="#881316" stroke="#fbbf24" stroke-width="2.6"/>
  <path d="M86 296 H144 L142 302 H88 Z" fill="#b45309"/>
  <rect x="70" y="240" width="90" height="12" rx="4.5" fill="#dc2626" stroke="#fde047" stroke-width="2"/>
  <circle cx="115" cy="274" r="12" fill="#f59e0b" stroke="#fef08a" stroke-width="1.4"/>
  <text x="115" y="277.5" text-anchor="middle" fill="#7f1d1d" font-size="8.5" font-weight="900">PHÚC</text>
  <path d="M115 244 C112 204, 94 186, 110 148 C126 112, 102 88, 112 52" stroke="#4a2109" stroke-width="18" stroke-linecap="round" fill="none"/>
  <path d="M106 184 Q70 162 28 148 M112 156 Q152 134 196 128 M108 134 Q68 106 34 86 M114 106 Q146 80 182 72 M110 78 Q94 46 108 20 M112 68 Q138 46 156 50 M104 92 Q78 62 60 66 M118 146 Q140 156 156 160" stroke="#5c2d0c" stroke-width="7" stroke-linecap="round" fill="none"/>
  <g opacity="0.34">
    <circle cx="52" cy="140" r="34" fill="var(--blossom-main)"/>
    <circle cx="168" cy="122" r="36" fill="var(--blossom-main)"/>
    <circle cx="58" cy="82" r="34" fill="var(--blossom-main)"/>
    <circle cx="154" cy="70" r="34" fill="var(--blossom-main)"/>
    <circle cx="106" cy="46" r="38" fill="var(--blossom-main)"/>
    <circle cx="112" cy="112" r="46" fill="var(--blossom-main)"/>
  </g>
  <g fill="#22c55e" stroke="#15803d" stroke-width="0.6">
    ${BUD_COORDS.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="2.6" transform="rotate(-32 ${x} ${y})"/>`).join('')}
  </g>
  ${BLOSSOM_COORDS.map(([x, y, s]) => svgBlossom(x, y, s)).join('')}
</svg>`;

const MINI_FLOWER = `<svg viewBox="-11 -11 22 22" width="22" height="22">
  <circle cx="0" cy="-5.2" r="4.2" fill="var(--blossom-main)"/>
  <circle cx="4.9" cy="-1.6" r="4.2" fill="var(--blossom-hi)"/>
  <circle cx="3" cy="4.2" r="4.2" fill="var(--blossom-main)"/>
  <circle cx="-3" cy="4.2" r="4.2" fill="var(--blossom-hi)"/>
  <circle cx="-4.9" cy="-1.6" r="4.2" fill="var(--blossom-main)"/>
  <circle cx="0" cy="0" r="2.2" fill="var(--blossom-stamen)"/>
</svg>`;

const NOEL_QUOTES = [
  'Ho Ho Ho! Bấm vào 4 hộp quà bên trái để mở ưu đãi online thật của TechOne nhé! 🎁',
  'Mỗi sản phẩm tại TechOne đều gắn Serial chính hãng — kiểm tra e-Warranty online cực nhanh! 🛡️',
  'Chui ống khói hơi kẹt bụng… nhưng giao hàng TechOne 2 giờ vẫn đúng hẹn nha! 🎅',
];
const TET_QUOTES = [
  'Tùng tùng cắc! Rút 4 bao lì xì 3D bên trái để xem ưu đãi khai xuân đang chạy nhé! 🧧',
  'An Khang Thịnh Vượng — đầu năm sắm công nghệ chính hãng, bảo hành theo Serial cực yên tâm! 🏮',
  'Đổi qua lại giữa Mai Vàng miền Nam & Đào Hồng miền Bắc ngay trên góc cây 3D đó! 🌼',
];

function buildNoelOrnaments() {
  const ornCols = [['#ef4444', '#7f1d1d'], ['#fbbf24', '#92400e'], ['#38bdf8', '#075985'], ['#f43f5e', '#881337'], ['#a855f7', '#581c87']];
  const bulbCols = ['#fef08a', '#38bdf8', '#fb7185', '#4ade80', '#fde047'];
  let out = '';
  for (let i = 0; i < 18; i += 1) {
    const t = i / 17;
    const y = -(56 + t * 182);
    const r = 74 * (1 - t * 0.72);
    const ang = i * 54;
    const [col, dark] = ornCols[i % ornCols.length];
    out += `<span class="sf-orn-3d" style="--col:${col};--dark:${dark};transform:rotateY(${ang}deg) translate3d(0,${y.toFixed(1)}px,${r.toFixed(1)}px) rotateY(calc(-${ang}deg + var(--neg-ry)));"></span>`;
  }
  for (let i = 0; i < 20; i += 1) {
    const t = i / 19;
    const y = -(48 + t * 204);
    const r = 78 * (1 - t * 0.76);
    const ang = i * 42 + 18;
    const col = bulbCols[i % bulbCols.length];
    out += `<span class="sf-tree-bulb-3d" style="--col:${col};animation-delay:${(i * 0.14).toFixed(2)}s;transform:rotateY(${ang}deg) translate3d(0,${y.toFixed(1)}px,${r.toFixed(1)}px) rotateY(calc(-${ang}deg + var(--neg-ry)));"></span>`;
  }
  return out;
}

function buildTetBlossoms() {
  let out = '';
  for (let i = 0; i < 42; i += 1) {
    const t = i / 41;
    const y = -(118 + t * 154 + Math.sin(i * 2.1) * 16);
    const r = 20 + Math.sin(t * Math.PI) * 72 + (i % 3) * 7;
    const ang = i * 137.5;
    const sc = (0.85 + (i % 3) * 0.16).toFixed(2);
    out += `<span class="sf-bloom-3d" style="animation-delay:${(i * 0.1).toFixed(2)}s;transform:rotateY(${ang.toFixed(1)}deg) translate3d(0,${y.toFixed(1)}px,${r.toFixed(1)}px) rotateY(calc(-${ang.toFixed(1)}deg + var(--neg-ry))) scale(${sc});">${MINI_FLOWER}</span>`;
  }
  for (let i = 0; i < 6; i += 1) {
    const y = -(132 + (i % 3) * 38);
    const r = 68 + (i % 2) * 14;
    const ang = i * 60 + 18;
    out += `<span class="sf-mini-lixi-3d" style="transform:rotateY(${ang}deg) translate3d(0,${y}px,${r}px) rotateY(calc(-${ang}deg + var(--neg-ry)));"></span>`;
  }
  for (let i = 0; i < 4; i += 1) {
    const y = -(148 + (i % 2) * 44);
    const ang = i * 90 + 48;
    out += `<span class="sf-mini-lantern-3d" style="transform:rotateY(${ang}deg) translate3d(0,${y}px,74px) rotateY(calc(-${ang}deg + var(--neg-ry)));"></span>`;
  }
  return out;
}

const NOEL_ORNAMENTS_HTML = buildNoelOrnaments();
const TET_BLOSSOMS_HTML = buildTetBlossoms();

export default function SeasonalHomeStage({ theme = 'noel', prefs = { flower: 'mai' }, campaigns = [] }) {
  const isTet = theme === 'tet';
  const gifts = useMemo(() => buildSeasonalGifts(campaigns, theme), [campaigns, theme]);

  const [openedIdx, setOpenedIdx] = useState({});
  const [toastInfo, setToastInfo] = useState(null);
  const [copied, setCopied] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [mascotOpen, setMascotOpen] = useState(false);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [drumBeat, setDrumBeat] = useState(false);
  const [mysteryCursor, setMysteryCursor] = useState(0);

  const worldRef = useRef(null);
  const treeGroupRef = useRef(null);
  const dialogRef = useRef(null);
  const toastTimerRef = useRef(null);
  const mascotTimerRef = useRef(null);
  const rotRef = useRef({ y: -18, x: -12, party: 0, dragging: false, moved: false, startX: 0, startY: 0, downX: 0, downY: 0 });

  useEffect(() => {
    const onMove = (e) => {
      const s = rotRef.current;
      if (!s.dragging) return;
      if (Math.hypot(e.clientX - s.downX, e.clientY - s.downY) > 6) s.moved = true;
      s.y += (e.clientX - s.startX) * 0.65;
      s.x = Math.max(-28, Math.min(4, s.x - (e.clientY - s.startY) * 0.35));
      s.startX = e.clientX;
      s.startY = e.clientY;
    };
    const onUp = () => {
      rotRef.current.dragging = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    const apply = () => {
      const el = worldRef.current;
      if (!el) return;
      el.style.setProperty('--ry', `${rotRef.current.y.toFixed(1)}deg`);
      el.style.setProperty('--rx', `${rotRef.current.x.toFixed(1)}deg`);
      el.style.setProperty('--neg-ry', `${(-rotRef.current.y).toFixed(1)}deg`);
    };
    apply();
    if (reducedMotion) return undefined;

    const loop = () => {
      const s = rotRef.current;
      if (!s.dragging && !document.hidden) {
        if (s.party > 0) {
          const step = Math.min(s.party, 9.5);
          s.y += step;
          s.party -= step;
          if (s.party <= 0 && treeGroupRef.current) treeGroupRef.current.classList.remove('party');
        } else {
          s.y += 0.2;
        }
        apply();
      } else if (s.dragging) {
        apply();
      }
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const burstConfetti = (originX, originY, count = 20) => {
    const parent = dialogRef.current?.open ? dialogRef.current : document.body;
    const colors = isTet
      ? ['#dc2626', '#fbbf24', '#fde047', '#f472b6', '#ffffff']
      : ['#ef4444', '#fbbf24', '#22c55e', '#38bdf8', '#ffffff'];
    for (let i = 0; i < count; i += 1) {
      const p = document.createElement('span');
      p.className = 'sf-confetti';
      p.style.left = `${originX}px`;
      p.style.top = `${originY}px`;
      p.style.background = colors[i % colors.length];
      const ang = (Math.PI * 2 * i) / count + 0.15;
      const dist = 56 + (i % 4) * 24;
      p.style.setProperty('--cx', `${Math.cos(ang) * dist}px`);
      p.style.setProperty('--cy', `${Math.sin(ang) * dist - 36}px`);
      parent.appendChild(p);
      window.setTimeout(() => p.remove(), 1200);
    }
  };

  const handleTreeClick = (e) => {
    if (rotRef.current.moved) {
      rotRef.current.moved = false;
      return;
    }
    e.stopPropagation();
    rotRef.current.party = 720;
    treeGroupRef.current?.classList.add('party');
    const r = treeGroupRef.current?.getBoundingClientRect();
    if (r) burstConfetti(r.left + r.width / 2, r.top + 40, 22);
  };

  const handleOpenGift = (idx, e) => {
    if (rotRef.current.moved) {
      rotRef.current.moved = false;
      return;
    }
    e?.stopPropagation();
    const slot = gifts[idx];
    if (!slot) return;
    setOpenedIdx((prev) => ({ ...prev, [idx]: !prev[idx] }));
    const rect = e?.currentTarget?.getBoundingClientRect();
    if (rect) burstConfetti(rect.left + rect.width / 2, rect.top + 8, 20);

    let shown = slot;
    if (slot.isMystery && Array.isArray(slot.mysteryPool) && slot.mysteryPool.length > 0) {
      const nextStep = mysteryCursor + 1;
      const picked = slot.mysteryPool[mysteryCursor % slot.mysteryPool.length];
      setMysteryCursor(nextStep);
      shown = {
        ...picked,
        title: `${picked.title} (${(nextStep - 1) % slot.mysteryPool.length + 1}/${slot.mysteryPool.length})`,
        totalCampaigns: slot.totalCampaigns,
      };
    }

    setCopied(false);
    setToastInfo(shown);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastInfo(null), 7000);
  };

  const handleOpenRandomGift = (e) => {
    const idx = mysteryCursor % gifts.length;
    setMysteryCursor((c) => c + 1);
    handleOpenGift(idx, e);
  };

  const handleScrollOffers = () => {
    if (dialogRef.current?.open) dialogRef.current.close();
    setToastInfo(null);
    const target = document.getElementById('online-campaign-title');
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopyCode = async (code, hasCopyCode) => {
    if (!hasCopyCode || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard denial
    }
  };

  const handleMascotClick = () => {
    setQuoteIdx((prev) => prev + 1);
    setMascotOpen(true);
    if (isTet) {
      setDrumBeat(false);
      window.requestAnimationFrame(() => setDrumBeat(true));
      window.setTimeout(() => setDrumBeat(false), 450);
    }
    window.clearTimeout(mascotTimerRef.current);
    mascotTimerRef.current = window.setTimeout(() => setMascotOpen(false), 6500);
  };

  const openModal = () => {
    setModalOpen(true);
    dialogRef.current?.showModal();
  };

  const worldNode = (
    <div
      className="sf-3d-viewport"
      onPointerDown={(e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        const s = rotRef.current;
        s.dragging = true;
        s.moved = false;
        s.downX = e.clientX;
        s.downY = e.clientY;
        s.startX = e.clientX;
        s.startY = e.clientY;
      }}
    >
      <div className="sf-3d-world" ref={worldRef}>
        <div className="sf-pedestal-base" />
        <div className="sf-pedestal-rim" />
        <div className="sf-pedestal-top" />

        <div className="sf-tree-3d" ref={treeGroupRef}>
          {!isTet && (
            <>
              <div className="sf-trunk-plane" style={{ transform: 'rotateY(0deg)' }} />
              <div className="sf-trunk-plane" style={{ transform: 'rotateY(45deg)' }} />
              <div className="sf-trunk-plane" style={{ transform: 'rotateY(90deg)' }} />
              <div className="sf-trunk-plane" style={{ transform: 'rotateY(135deg)' }} />
            </>
          )}
          <div className="sf-tree-plane p0" dangerouslySetInnerHTML={{ __html: isTet ? TET_TREE_SVG : PINE_SVG }} />
          <div className="sf-tree-plane p45" dangerouslySetInnerHTML={{ __html: isTet ? TET_TREE_SVG : PINE_SVG }} />
          <div className="sf-tree-plane p90" dangerouslySetInnerHTML={{ __html: isTet ? TET_TREE_SVG : PINE_SVG }} />
          <div className="sf-tree-plane p135" dangerouslySetInnerHTML={{ __html: isTet ? TET_TREE_SVG : PINE_SVG }} />
          <div dangerouslySetInnerHTML={{ __html: isTet ? TET_BLOSSOMS_HTML : NOEL_ORNAMENTS_HTML }} />
          {!isTet && (
            <div className="sf-star-3d">
              <div className="sf-star-halo" />
              <div className="sf-star-plane" dangerouslySetInnerHTML={{ __html: STAR_SVG }} />
              <div className="sf-star-plane s90" dangerouslySetInnerHTML={{ __html: STAR_SVG }} />
            </div>
          )}
          <button
            type="button"
            className="sf-tree-hit"
            onClick={handleTreeClick}
            aria-label={isTet ? 'Xoay cây hoa Tết 3D' : 'Xoay cây thông Noel 3D'}
            title={isTet ? 'Bấm xoay hái lộc!' : 'Bấm xoay & bật tiệc đèn!'}
          />
        </div>

        {gifts.map((g, idx) => {
          const isOpen = Boolean(openedIdx[idx]);
          return (
            <button
              key={g.id}
              type="button"
              className={`sf-gift-anchor ${isOpen ? 'opened' : ''}`}
              style={{ transform: `translate3d(${g.x}px, 0px, ${g.z}px) rotateY(${g.rot}deg)` }}
              onClick={(e) => handleOpenGift(idx, e)}
              title={`Bấm mở ${g.title}`}
              aria-label={`Mở ${g.title}`}
            >
              {isTet ? (
                <div className={`sf-lixi-box ${g.cls}`}>
                  <div className="sf-lx-face sf-lx-back">✦</div>
                  <div className="sf-lx-face sf-lx-side-l" />
                  <div className="sf-lx-face sf-lx-side-r" />
                  <div className="sf-lx-face sf-lx-bottom" />
                  <div className="sf-lx-card">
                    <span>{g.cardTop}</span>
                    <strong style={{ fontSize: '9px', color: '#b91c1c' }}>{g.cardVal}</strong>
                  </div>
                  <div className="sf-lx-face sf-lx-front">
                    <div className="sf-lx-medallion">{g.word}</div>
                  </div>
                  <div className="sf-lx-flap">
                    <div className="sf-lx-flap-shape" />
                    <div className="sf-lx-flap-seal" />
                  </div>
                </div>
              ) : (
                <div className={`sf-gift-box ${g.cls}`}>
                  <div className="sf-g-face sf-g-front" />
                  <div className="sf-g-face sf-g-back" />
                  <div className="sf-g-face sf-g-left" />
                  <div className="sf-g-face sf-g-right" />
                  <div className="sf-g-face sf-g-bottom" />
                  <div className="sf-g-glow" />
                  <div className="sf-g-lid">
                    <div className="sf-g-lid-top"><div className="sf-g-bow" /></div>
                    <div className="sf-g-lip f" />
                    <div className="sf-g-lip b" />
                    <div className="sf-g-lip l" />
                    <div className="sf-g-lip r" />
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderToast = () =>
    toastInfo ? (
      <div className="sf-gift-toast" role="status">
        <div className="sf-gift-card-inner">
          {isTet ? (
            <svg className="sf-gift-pin" viewBox="0 0 42 36" fill="none" aria-hidden="true">
              <rect x="4" y="4" width="24" height="29" rx="3" fill="#dc2626" stroke="#fbbf24" strokeWidth="1.5" transform="rotate(-12 16 18)" />
              <circle cx="17" cy="17" r="5" fill="#fbbf24" transform="rotate(-12 16 18)" />
              <path d="M32 6 L33.5 9.5 L37 11 L33.5 12.5 L32 16 L30.5 12.5 L27 11 L30.5 9.5 Z" fill="#f59e0b" />
            </svg>
          ) : (
            <svg className="sf-gift-pin" viewBox="0 0 42 36" fill="none" aria-hidden="true">
              <path d="M21 19 C15 8, 5 10, 2 18 C8 20, 12 24, 21 19 Z" fill="#15803d" />
              <path d="M21 19 C28 9, 37 12, 40 20 C33 21, 29 25, 21 19 Z" fill="#16a34a" />
              <circle cx="18" cy="17" r="4" fill="#dc2626" />
              <circle cx="24" cy="18" r="4" fill="#ef4444" />
              <circle cx="21" cy="22" r="3.8" fill="#b91c1c" />
            </svg>
          )}
          <button
            type="button"
            onClick={() => setToastInfo(null)}
            aria-label="Đóng thiệp"
            className="absolute top-2 right-2 w-5 h-5 rounded-full bg-red-100 hover:bg-red-600 text-red-800 hover:text-white text-xs font-bold flex items-center justify-center cursor-pointer"
          >
            ×
          </button>
          <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-amber-800 block mb-0.5">
            {isTet ? '🧧 Bao Lì Xì Lộc Xuân • TechOne' : '🎄 Thiệp quà Giáng Sinh • TechOne'}
          </span>
          <h4 className="text-[13px] font-black text-red-900 leading-snug mb-1">{toastInfo.title}</h4>
          <p className="text-xs text-slate-700 leading-relaxed">{toastInfo.body}</p>
          <hr className="border-t border-dashed border-red-800/25 my-2.5" />
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => handleCopyCode(toastInfo.code, toastInfo.hasCopyCode)}
              className="sf-gift-voucher"
            >
              <span>★</span>
              <span>{copied ? 'ĐÃ CHÉP MÃ' : toastInfo.code}</span>
            </button>
            {toastInfo.totalCampaigns > 0 && (
              <button
                type="button"
                onClick={handleScrollOffers}
                className="text-[10.5px] font-bold text-red-800 hover:underline whitespace-nowrap cursor-pointer"
              >
                Xem {toastInfo.totalCampaigns} ưu đãi ↓
              </button>
            )}
          </div>
        </div>
      </div>
    ) : null;

  const quotes = isTet ? TET_QUOTES : NOEL_QUOTES;

  return (
    <>
      {/* Left Docked 3D Scene (Desktop >= 1320px) */}
      <div className="sf-left-scene">
        <div className="sf-3d-hud">
          {isTet ? (
            <button
              type="button"
              className="sf-3d-pill"
              onClick={() => setSeasonalPrefs({ flower: prefs?.flower === 'dao' ? 'mai' : 'dao' })}
            >
              {prefs?.flower === 'dao' ? '🌸 Đào' : '🌼 Mai'}
            </button>
          ) : (
            <span className="sf-3d-pill pointer-events-none">🧊 Kéo xoay 3D</span>
          )}
          <button type="button" className="sf-3d-pill" onClick={openModal}>
            🔍 Phóng to
          </button>
        </div>
        {!modalOpen && worldNode}
      </div>

      {!modalOpen && renderToast()}

      {/* Zoomable Native <dialog> 3D Showcase */}
      <dialog
        ref={dialogRef}
        className="sf-showcase-dialog"
        onClose={() => setModalOpen(false)}
        aria-label={isTet ? 'Sa bàn 3D Mai Đào và Bao Lì Xì' : 'Sa bàn 3D Cây thông Noel'}
      >
        <div className="flex items-center justify-between px-5 pt-4">
          <h3 className="text-sm font-black text-amber-300">
            {isTet ? '🌼 Sa bàn 3D Mai/Đào & Bao Lì Xì Tết' : '🎄 Sa bàn 3D Cây thông Noel & Hộp quà'}
          </h3>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Đóng sa bàn"
            className="w-7 h-7 rounded-full bg-white/15 hover:bg-red-600 text-white font-bold cursor-pointer"
          >
            ×
          </button>
        </div>
        <div className="h-[420px] flex items-center justify-center relative">
          <div className="scale-110">{modalOpen && worldNode}</div>
          {modalOpen && renderToast()}
        </div>
        <div className="px-5 pb-4 flex flex-wrap items-center justify-center gap-2 text-xs text-amber-100">
          <span>↔ Kéo chuột xoay 360°</span>
          {isTet && (
            <button
              type="button"
              className="sf-3d-pill"
              onClick={() => setSeasonalPrefs({ flower: prefs?.flower === 'dao' ? 'mai' : 'dao' })}
            >
              {prefs?.flower === 'dao' ? '🌸 Đào Hồng' : '🌼 Mai Vàng'}
            </button>
          )}
          <button
            type="button"
            className="sf-3d-pill"
            onClick={handleOpenRandomGift}
          >
            {isTet ? '🧧 Rút lì xì' : '🎁 Mở quà'}
          </button>
        </div>
      </dialog>

      {/* Right Mascot Stage */}
      <div className="sf-mascot-stage">
        {!isTet && (
          <>
            <div className="sf-smoke" aria-hidden="true" />
            <div className="sf-smoke s2" aria-hidden="true" />
          </>
        )}
        {mascotOpen && (
          <div className="sf-mascot-bubble" role="status">
            <button
              type="button"
              onClick={() => setMascotOpen(false)}
              aria-label="Đóng lời chúc"
              className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-red-100 hover:bg-red-600 text-red-800 hover:text-white text-xs font-bold flex items-center justify-center cursor-pointer"
            >
              ×
            </button>
            <span>{quotes[quoteIdx % quotes.length]}</span>
          </div>
        )}

        <div className={`sf-mascot-popup ${isTet ? 'tet' : 'noel'} ${mascotOpen ? 'show' : ''}`} aria-hidden="true">
          {isTet ? (
            <div className="sf-lion-bob w-full h-full">
              <svg viewBox="0 0 176 178" fill="none" className="w-full h-full block">
                <defs>
                  <radialGradient id="sfLionRed" cx="0.45" cy="0.32" r="0.68">
                    <stop stopColor="#f87171" />
                    <stop offset="0.42" stopColor="#dc2626" />
                    <stop offset="0.82" stopColor="#991b1b" />
                    <stop offset="1" stopColor="#5c0f0f" />
                  </radialGradient>
                  <linearGradient id="sfGoldTrim" x1="0" y1="0" x2="1" y2="1">
                    <stop stopColor="#fef9c3" />
                    <stop offset="0.48" stopColor="#fbbf24" />
                    <stop offset="1" stopColor="#b45309" />
                  </linearGradient>
                  <linearGradient id="sfWhiteFur" x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="#ffffff" />
                    <stop offset="1" stopColor="#fde68a" />
                  </linearGradient>
                </defs>

                {/* Layered Crimson-Gold Brocade Body / Collar */}
                <path d="M36 118 Q88 94 140 118 L148 172 H28 Z" fill="url(#sfLionRed)" stroke="#fbbf24" strokeWidth="2" />
                <path d="M46 130 Q88 112 130 130" stroke="#fde047" strokeWidth="2.2" strokeDasharray="6 4" fill="none" opacity="0.8" />

                {/* Waving Red Calligraphy Scroll "PHÁT TÀI" held by left lion paw */}
                <g className="sf-scroll-wave">
                  <rect x="4" y="84" width="32" height="62" rx="4" fill="#b91c1c" stroke="#fde047" strokeWidth="2.2" />
                  <rect x="0" y="80" width="40" height="7" rx="3.5" fill="url(#sfGoldTrim)" />
                  <rect x="0" y="142" width="40" height="7" rx="3.5" fill="url(#sfGoldTrim)" />
                  <text x="20" y="110" textAnchor="middle" fill="#fef08a" fontSize="9.5" fontWeight="900">PHÁT</text>
                  <text x="20" y="126" textAnchor="middle" fill="#fef08a" fontSize="9.5" fontWeight="900">TÀI</text>
                  <circle cx="20" cy="136" r="2.2" fill="#fde047" />
                </g>

                {/* Wiggling Furry Ears with Gold Edge */}
                <g className="sf-ear">
                  <path d="M52 60 Q28 42 36 22 Q54 20 64 52 Z" fill="url(#sfWhiteFur)" stroke="#d97706" strokeWidth="2" />
                  <path d="M50 54 Q38 42 41 29 Q51 30 58 49 Z" fill="#dc2626" />
                </g>
                <g className="sf-ear r">
                  <path d="M124 60 Q148 42 140 22 Q122 20 112 52 Z" fill="url(#sfWhiteFur)" stroke="#d97706" strokeWidth="2" />
                  <path d="M126 54 Q138 42 135 29 Q125 30 118 49 Z" fill="#dc2626" />
                </g>

                {/* Sculpted Cheek Fur Ruffs */}
                <path d="M36 96 Q20 84 26 70 Q36 74 44 68 Q30 108 46 116 Z" fill="url(#sfWhiteFur)" stroke="#eab308" strokeWidth="1.4" />
                <path d="M140 96 Q156 84 150 70 Q140 74 132 68 Q146 108 130 116 Z" fill="url(#sfWhiteFur)" stroke="#eab308" strokeWidth="1.4" />

                {/* Main Brocade Head Dome */}
                <path d="M40 88 Q36 34 88 28 Q140 34 136 88 Q138 124 88 132 Q38 124 40 88 Z" fill="url(#sfLionRed)" stroke="#fbbf24" strokeWidth="3" />
                {/* Embossed Gold Cloud Scrolls */}
                <path d="M54 56 Q62 46 72 52 M122 56 Q114 46 104 52" stroke="#fde047" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.85" />
                <path d="M48 92 Q56 88 58 98 M128 92 Q120 88 118 98" stroke="#fde047" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.75" />

                {/* Regal Spiral Unicorn Horn + Red Pom-Pom Crest */}
                <path d="M88 2 L74 36 Q88 43 102 36 Z" fill="url(#sfGoldTrim)" stroke="#fef9c3" strokeWidth="1.6" />
                <path d="M80 28 H96 M82 21 H94 M84 14 H92" stroke="#92400e" strokeWidth="1.5" opacity="0.65" />
                <circle cx="88" cy="4" r="5" fill="#ef4444" stroke="#fde047" strokeWidth="1.5" />

                {/* Faceted Sparkling Forehead Mirror */}
                <circle cx="88" cy="46" r="11" fill="url(#sfGoldTrim)" stroke="#7f1d1d" strokeWidth="1.8" />
                <circle cx="88" cy="46" r="7" fill="#fef9c3" />
                <path d="M84 42 L91 49 M91 42 L84 49" stroke="#fde047" strokeWidth="1.2" opacity="0.7" />

                {/* Big Thick Curved White-Gold Fur Eyebrows */}
                <path d="M45 66 Q61 46 80 62 Q71 67 60 66 Q52 72 45 66 Z" fill="url(#sfWhiteFur)" stroke="#d97706" strokeWidth="1.3" />
                <path d="M131 66 Q115 46 96 62 Q105 67 116 66 Q124 72 131 66 Z" fill="url(#sfWhiteFur)" stroke="#d97706" strokeWidth="1.3" />

                {/* Large Expressive Blinking Eyes with Gold Eyelids */}
                <g className="sf-eye-blink">
                  <ellipse cx="66" cy="76" rx="11.5" ry="12.5" fill="#fef9c3" stroke="#450a0a" strokeWidth="2.2" />
                  <path d="M55 72 Q66 60 77 72" stroke="#fbbf24" strokeWidth="3.2" fill="none" />
                  <circle cx="69" cy="77" r="6" fill="#0f172a" />
                  <circle cx="71" cy="74" r="2.3" fill="#ffffff" />
                  <circle cx="66" cy="80" r="1.2" fill="#fde047" />
                </g>
                <g className="sf-eye-blink">
                  <ellipse cx="110" cy="76" rx="11.5" ry="12.5" fill="#fef9c3" stroke="#450a0a" strokeWidth="2.2" />
                  <path d="M99 72 Q110 60 121 72" stroke="#fbbf24" strokeWidth="3.2" fill="none" />
                  <circle cx="107" cy="77" r="6" fill="#0f172a" />
                  <circle cx="109" cy="74" r="2.3" fill="#ffffff" />
                  <circle cx="104" cy="80" r="1.2" fill="#fde047" />
                </g>

                {/* Joyful Wide Roaring Snout, Brass Nose & Wagging Goatee */}
                <path d="M48 100 Q88 82 128 100 Q124 128 88 130 Q52 128 48 100 Z" fill="#fef3c7" stroke="#b45309" strokeWidth="1.8" />
                <path d="M58 106 Q88 124 118 106 Q112 122 88 124 Q64 122 58 106 Z" fill="#7f1d1d" />
                <path d="M74 118 Q88 126 102 118" fill="#ef4444" />
                <ellipse cx="88" cy="94" rx="13" ry="8.5" fill="#dc2626" stroke="#fde047" strokeWidth="1.8" />
                <circle cx="84" cy="92" r="2.2" fill="#fca5a5" />
                <circle cx="92" cy="92" r="2.2" fill="#fca5a5" />
                {/* Fluffy White-Gold Beard Collar */}
                <path className="sf-beard-wag" d="M58 124 Q66 146 78 134 Q88 152 98 134 Q110 146 118 124 Q88 136 58 124 Z" fill="url(#sfWhiteFur)" stroke="#d97706" strokeWidth="1.4" />
                {/* Two Cute Paws Gripping Drum Rim / Scroll */}
                <circle cx="34" cy="142" r="10" fill="url(#sfWhiteFur)" stroke="#b45309" strokeWidth="1.5" />
                <circle cx="136" cy="146" r="10" fill="url(#sfWhiteFur)" stroke="#b45309" strokeWidth="1.5" />
              </svg>
            </div>
          ) : (
            <svg viewBox="0 0 148 156" fill="none" className="w-full h-full block">
              <defs>
                <radialGradient id="sfSkinShade" cx="0.45" cy="0.38" r="0.6">
                  <stop stopColor="#ffedd5" />
                  <stop offset="0.7" stopColor="#fdba74" />
                  <stop offset="1" stopColor="#fb923c" />
                </radialGradient>
                <linearGradient id="sfVelvetRed" x1="0" y1="0" x2="1" y2="1">
                  <stop stopColor="#ef4444" />
                  <stop offset="0.55" stopColor="#dc2626" />
                  <stop offset="1" stopColor="#991b1b" />
                </linearGradient>
                <linearGradient id="sfFurTrim" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#ffffff" />
                  <stop offset="1" stopColor="#dbeafe" />
                </linearGradient>
              </defs>
              <path d="M36 88 Q74 74 112 88 L116 144 H32 Z" fill="url(#sfVelvetRed)" />
              <rect x="65" y="84" width="18" height="60" fill="url(#sfFurTrim)" />
              <rect x="33" y="114" width="82" height="12" fill="#0f172a" />
              <rect x="62" y="111" width="24" height="18" rx="4" fill="#fbbf24" stroke="#fef08a" strokeWidth="2" />
              <rect x="67" y="115" width="14" height="10" rx="2" fill="#0f172a" />
              <g className="sf-arm-wave">
                <path d="M104 94 Q126 84 134 56" stroke="url(#sfVelvetRed)" strokeWidth="18" strokeLinecap="round" />
                <circle cx="131" cy="64" r="9" fill="url(#sfFurTrim)" />
                <ellipse cx="134" cy="52" rx="9" ry="10.5" fill="#991b1b" />
                <ellipse cx="126" cy="55" rx="4.5" ry="3.5" fill="#991b1b" transform="rotate(-25 126 55)" />
              </g>
              <path d="M40 94 Q24 98 22 108" stroke="url(#sfVelvetRed)" strokeWidth="16" strokeLinecap="round" />
              <g transform="translate(4, 86)">
                <rect x="0" y="6" width="32" height="28" rx="4" fill="#15803d" stroke="#fde047" strokeWidth="1.5" />
                <rect x="13" y="6" width="6" height="28" fill="#fde047" />
                <rect x="0" y="17" width="32" height="6" fill="#fde047" />
                <path d="M16 6 C8 -4, 2 2, 16 6 C30 2, 24 -4, 16 6 Z" fill="#facc15" />
              </g>
              <circle cx="74" cy="62" r="27" fill="url(#sfSkinShade)" />
              <ellipse cx="55" cy="68" rx="6" ry="4" fill="#f87171" opacity="0.55" />
              <ellipse cx="93" cy="68" rx="6" ry="4" fill="#f87171" opacity="0.55" />
              <g className="sf-eye-blink">
                <ellipse cx="63" cy="56" rx="3.4" ry="4.2" fill="#0f172a" />
                <circle cx="62" cy="54.5" r="1.3" fill="#ffffff" />
              </g>
              <g className="sf-eye-blink">
                <ellipse cx="85" cy="56" rx="3.4" ry="4.2" fill="#0f172a" />
                <circle cx="84" cy="54.5" r="1.3" fill="#ffffff" />
              </g>
              <circle cx="63" cy="57" r="8.5" stroke="#fbbf24" strokeWidth="2" fill="rgba(191,219,254,0.18)" />
              <circle cx="85" cy="57" r="8.5" stroke="#fbbf24" strokeWidth="2" fill="rgba(191,219,254,0.18)" />
              <path d="M71.5 56 Q74 53 76.5 56" stroke="#fbbf24" strokeWidth="2" fill="none" />
              <path d="M53 47 Q62 42 70 46" stroke="#ffffff" strokeWidth="4.5" strokeLinecap="round" fill="none" />
              <path d="M78 46 Q86 42 95 47" stroke="#ffffff" strokeWidth="4.5" strokeLinecap="round" fill="none" />
              <path d="M44 66 Q40 94 58 106 Q74 116 90 106 Q108 94 104 66 Q94 74 74 74 Q54 74 44 66 Z" fill="url(#sfFurTrim)" stroke="#e2e8f0" strokeWidth="1" />
              <path d="M54 90 Q60 100 68 94 Q74 102 80 94 Q88 100 94 90" stroke="#e2e8f0" strokeWidth="2" fill="none" />
              <path d="M74 68 C64 62, 50 68, 53 76 C60 80, 68 75, 74 71 C80 75, 88 80, 95 76 C98 68, 84 62, 74 68 Z" fill="#ffffff" />
              <ellipse cx="74" cy="64" rx="6" ry="4.5" fill="#fb7185" />
              <ellipse cx="72" cy="62.5" rx="2" ry="1.2" fill="#fff" opacity="0.7" />
              <path d="M46 42 Q76 -12 120 28 Q112 40 102 42 Z" fill="url(#sfVelvetRed)" />
              <path d="M48 40 Q68 20 88 26" stroke="#fca5a5" strokeWidth="2.5" opacity="0.35" fill="none" />
              <rect x="42" y="36" width="64" height="13" rx="6.5" fill="url(#sfFurTrim)" />
              <circle cx="122" cy="30" r="8.5" fill="url(#sfFurTrim)" />
            </svg>
          )}
        </div>

        <button
          type="button"
          className={`sf-mascot-base-btn ${drumBeat ? 'sf-drum-beat' : ''}`}
          onClick={handleMascotClick}
          title={isTet ? 'Gõ trống hội gọi Chú Lân!' : 'Bấm gọi ông già Noel!'}
        >
          {isTet ? (
            <svg viewBox="0 0 158 118" fill="none" className="w-full h-full block">
              <defs>
                <linearGradient id="sfDrumBody" x1="0" y1="0" x2="1" y2="0">
                  <stop stopColor="#7f1d1d" />
                  <stop offset="0.35" stopColor="#dc2626" />
                  <stop offset="0.72" stopColor="#b91c1c" />
                  <stop offset="1" stopColor="#450a0a" />
                </linearGradient>
              </defs>
              <path d="M18 30 Q4 64 18 110 H140 Q154 64 140 30 Z" fill="url(#sfDrumBody)" stroke="#f59e0b" strokeWidth="3" />
              <ellipse cx="79" cy="30" rx="64" ry="16" fill="#fef3c7" stroke="#b45309" strokeWidth="4" />
              <ellipse cx="79" cy="30" rx="44" ry="10" fill="none" stroke="#dc2626" strokeWidth="2" strokeDasharray="4 4" />
              <g fill="#fde047">
                <circle cx="28" cy="48" r="3.2" />
                <circle cx="48" cy="52" r="3.2" />
                <circle cx="68" cy="54" r="3.2" />
                <circle cx="90" cy="54" r="3.2" />
                <circle cx="110" cy="52" r="3.2" />
                <circle cx="130" cy="48" r="3.2" />
              </g>
              <text x="79" y="88" textAnchor="middle" fill="#fef08a" fontSize="11" fontWeight="900">BẤM GÕ TRỐNG 🥁</text>
            </svg>
          ) : (
            <svg viewBox="0 0 156 118" fill="none" className="w-full h-full block">
              <defs>
                <linearGradient id="sfBrickFace" x1="0" y1="0" x2="1" y2="0">
                  <stop stopColor="#7f1d1d" />
                  <stop offset="0.32" stopColor="#b91c1c" />
                  <stop offset="0.78" stopColor="#991b1b" />
                  <stop offset="1" stopColor="#5c1212" />
                </linearGradient>
              </defs>
              <rect x="16" y="28" width="124" height="90" fill="url(#sfBrickFace)" />
              <g stroke="#450a0a" strokeWidth="2" opacity="0.65">
                <line x1="16" y1="48" x2="140" y2="48" />
                <line x1="16" y1="68" x2="140" y2="68" />
                <line x1="16" y1="88" x2="140" y2="88" />
                <line x1="52" y1="28" x2="52" y2="48" />
                <line x1="98" y1="28" x2="98" y2="48" />
                <line x1="34" y1="48" x2="34" y2="68" />
                <line x1="78" y1="48" x2="78" y2="68" />
                <line x1="118" y1="48" x2="118" y2="68" />
                <line x1="56" y1="68" x2="56" y2="88" />
                <line x1="102" y1="68" x2="102" y2="88" />
              </g>
              <rect x="4" y="14" width="148" height="20" rx="5" fill="#7f1d1d" stroke="#450a0a" strokeWidth="1.5" />
              <path d="M4 18 C24 5, 50 11, 78 9 C106 8, 132 2, 152 18 L152 28 C134 34, 120 22, 100 30 C80 35, 62 22, 42 30 C24 35, 14 25, 4 28 Z" fill="#ffffff" />
              <text x="78" y="106" textAnchor="middle" fill="#fecaca" fontSize="10.5" fontWeight="800">BẤM GỌI SANTA 🎅</text>
            </svg>
          )}
        </button>
      </div>
    </>
  );
}
