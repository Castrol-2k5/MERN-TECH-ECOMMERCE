import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import './seasonalTheme.css';

const P0 = { x: -120, y: 278 };
const P1 = { x: 720, y: 36 };
const P2 = { x: 1560, y: 256 };
const ARC_DURATION_MS = 11400;
const NS = 'http://www.w3.org/2000/svg';

function evalArc(t) {
  const mt = 1 - t;
  const x = mt * mt * P0.x + 2 * mt * t * P1.x + t * t * P2.x;
  const y = mt * mt * P0.y + 2 * mt * t * P1.y + t * t * P2.y;
  const dx = 2 * mt * (P1.x - P0.x) + 2 * t * (P2.x - P1.x);
  const dy = 2 * mt * (P1.y - P0.y) + 2 * t * (P2.y - P1.y);
  const len = Math.hypot(dx, dy) || 1;
  return { x, y, nx: -dy / len, ny: dx / len, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
}

function buildReindeerMarkup(x, y, scale, bobClass, legDelay, isRudolph) {
  const sil = '#020712';
  const nose = isRudolph ? '<circle cx="80" cy="25" r="4.2" fill="#ff3b3b" class="sf-rudolph" />' : '';
  return `<g transform="translate(${x},${y}) scale(${scale})"><g class="${bobClass}">
    <g class="sf-leg-b ${legDelay}"><path d="M18 44 L8 60 L4 68" stroke="${sil}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M2 69 H7" stroke="${sil}" stroke-width="4" stroke-linecap="round"/></g>
    <g class="sf-leg-f ${legDelay}"><path d="M46 42 L58 58 L64 66" stroke="${sil}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M62 67 H67" stroke="${sil}" stroke-width="3.8" stroke-linecap="round"/></g>
    <path d="M10 34 Q2 28 6 24 Q12 28 14 34 Z" fill="${sil}"/>
    <path d="M12 36 Q18 26 36 28 Q50 28 56 32 Q62 24 64 18 L70 22 Q65 36 52 44 Q32 48 16 44 Q10 42 12 36 Z" fill="${sil}"/>
    <path d="M52 32 L62 15 L72 18 L64 36 Z" fill="${sil}"/>
    <path d="M62 16 Q72 12 80 22 Q79 27 72 28 L61 24 Z" fill="${sil}"/>
    <ellipse cx="62" cy="14" rx="5.5" ry="2.6" transform="rotate(-38 62 14)" fill="${sil}"/>
    <path d="M64 14 Q60 4 50 1 M58 7 Q58 2 55 0 M62 10 Q66 3 72 0 M67 5 Q72 5 74 2" stroke="${sil}" stroke-width="2.5" stroke-linecap="round" fill="none"/>
    <g class="sf-leg-f ${legDelay}"><path d="M48 40 L64 52 L72 62" stroke="${sil}" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M70 63 H75" stroke="${sil}" stroke-width="4" stroke-linecap="round"/></g>
    <g class="sf-leg-b ${legDelay}"><path d="M22 42 L10 54 L4 66" stroke="${sil}" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M2 67 H7" stroke="${sil}" stroke-width="4" stroke-linecap="round"/></g>
    ${nose}
  </g></g>`;
}

function buildNoelSleighMarkup() {
  const sil = '#020712';
  return `<g transform="translate(-210,-52)">
    <path d="M132 54 Q180 42 224 44 L298 38 L374 34" stroke="${sil}" stroke-width="2.2" fill="none"/>
    <path d="M132 56 Q184 52 224 48 L298 43" stroke="${sil}" stroke-width="1.4" fill="none"/>
    <g transform="translate(22,16)">
      <path d="M16 68 Q40 78 104 78 Q128 78 138 62 Q142 54 134 52 Q128 52 128 58" stroke="${sil}" stroke-width="4.8" stroke-linecap="round" fill="none"/>
      <path d="M36 74 L44 58 M88 76 L94 58" stroke="${sil}" stroke-width="3.4"/>
      <path d="M24 42 Q12 18 36 16 Q56 16 62 42 Z" fill="${sil}"/>
      <rect x="36" y="8" width="18" height="18" rx="3" fill="${sil}"/>
      <g transform="translate(58,-4)">
        <path d="M14 48 L20 26 Q32 22 40 30 L42 48 Z" fill="${sil}"/>
        <circle cx="30" cy="18" r="10.5" fill="${sil}"/>
        <path d="M19 14 Q30 -8 42 12 Z" fill="${sil}"/>
        <circle cx="17" cy="6" r="4" fill="${sil}"/>
      </g>
      <path d="M20 62 L18 40 Q32 46 54 46 L108 46 Q120 46 124 34 Q130 42 122 58 Q112 68 96 68 H32 Q22 68 20 62 Z" fill="${sil}"/>
    </g>
    ${buildReindeerMarkup(166, 20, 0.88, 'sf-deer-bob-1', '', false)}
    ${buildReindeerMarkup(238, 15, 0.94, 'sf-deer-bob-2', 'sf-leg-d2', false)}
    ${buildReindeerMarkup(314, 10, 1.0, 'sf-deer-bob-3', 'sf-leg-d3', true)}
  </g>`;
}

function buildDragonLegSVG(isFront) {
  const sx = isFront ? 1 : -0.9;
  return `<g transform="translate(0,6) scale(${sx},1)">
    <path d="M0 0 L8 13 L18 17" stroke="#fbbf24" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <path d="M-2 2 L-8 10 L-4 14" stroke="#ef4444" stroke-width="2.4" stroke-linecap="round" fill="none" opacity="0.85"/>
    <path d="M18 17 L25 14 M18 17 L26 19 M18 17 L22 23 M18 17 L15 24" stroke="#fef9c3" stroke-width="1.8" stroke-linecap="round"/>
  </g>`;
}

function buildCityWindows(isTet) {
  const cols = isTet ? ['#fef08a', '#fbbf24', '#fed7aa', '#fca5a5'] : ['#fef08a', '#fde68a', '#fbbf24', '#fed7aa'];
  const blocks = [
    [14, 444, 78, 28], [130, 458, 68, 20], [224, 434, 88, 34], [346, 456, 68, 20],
    [446, 440, 82, 28], [558, 466, 78, 14], [728, 462, 74, 16], [834, 434, 88, 34],
    [952, 456, 74, 20], [1054, 430, 88, 38], [1174, 458, 68, 20], [1274, 438, 92, 32],
  ];
  const out = [];
  let idx = 0;
  blocks.forEach(([bx, by, bw, bh]) => {
    for (let y = by; y < by + bh; y += 12) {
      for (let x = bx; x < bx + bw; x += 15) {
        idx += 1;
        if (idx % 3 === 0) continue;
        out.push({ x, y, fill: cols[idx % cols.length], opacity: idx % 2 === 0 ? 0.85 : 0.56 });
      }
    }
  });
  return out;
}

const NOEL_WINDOWS = buildCityWindows(false);
const TET_WINDOWS = buildCityWindows(true);

const SLIDES_BY_THEME = {
  noel: [
    {
      badge: '🎄 WINTER TECH SALE • GIÁNG SINH GIẢM ĐẾN 40%',
      titleA: 'Nâng cấp công nghệ.',
      titleB: 'Bứt phá mọi giới hạn.',
      desc: 'Laptop AI thế hệ mới, smartphone flagship và phụ kiện cao cấp với ưu đãi mùa lễ hội. Kiểm tra tồn kho thời gian thực & nhận máy sau 30 phút.',
      cta: 'Khám phá ngay',
      to: '/category/laptop',
      cta2: 'Xem bảng deal hot',
      to2: '/category/all',
      perks: ['Chính hãng 100%', 'Trả góp 0% lãi suất', 'Click & Collect 30 phút'],
      label: 'HIGHLIGHT ĐÊM NOEL',
      product: 'MacBook Air 13 M4 (2026)',
      price: '26.490.000₫',
      img: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
    },
    {
      badge: '🎁 QUÀ TẶNG CÔNG NGHỆ • GIẢM ĐẾN 200K',
      titleA: 'Mùa đông ấm áp.',
      titleB: 'Âm thanh đỉnh cao.',
      desc: 'Tai nghe chống ồn, loa Bluetooth và bàn phím cơ cao cấp — lựa chọn quà tặng Giáng Sinh tinh tế, bảo hành điện tử theo Serial.',
      cta: 'Chọn quà ngay',
      to: '/category/am-thanh',
      cta2: 'Xem phụ kiện',
      to2: '/category/phu-kien',
      perks: ['Thử máy tại showroom', 'Giao nhanh 2 giờ', 'Đổi trả 30 ngày'],
      label: 'BEST GIFT PICK',
      product: 'Sony WH-1000XM5 Hi-Res',
      price: '6.990.000₫',
      img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    },
    {
      badge: '🎅 FLAGSHIP HOLIDAY • ƯU ĐÃI ĐỘC QUYỀN',
      titleA: 'Rực rỡ lễ hội.',
      titleB: 'Sắm flagship giá hời.',
      desc: 'Smartphone flagship, tablet chuyên nghiệp sẵn kho toàn chuỗi TechOne — hỗ trợ đặt giữ máy online tại showroom gần nhất.',
      cta: 'Săn deal ngay',
      to: '/category/dien-thoai-tablet',
      cta2: 'So sánh cấu hình',
      to2: '/compare',
      perks: ['Tích điểm Loyalty', '1 đổi 1 trong 30 ngày', '48 cửa hàng toàn quốc'],
      label: 'SIÊU PHẨM GIÁNG SINH',
      product: 'iPhone 16 Pro Max 256GB',
      price: '33.490.000₫',
      img: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=800&q=80',
    },
  ],
  tet: [
    {
      badge: '🧧 TẾT NGUYÊN ĐÁN • KHAI XUÂN GIẢM ĐẾN 40%',
      titleA: 'Khai xuân công nghệ.',
      titleB: 'Đón lộc trọn năm mới.',
      desc: 'Sắm laptop AI, flagship smartphone và phụ kiện cao cấp nhận ưu đãi đầu xuân tự động. Sẵn kho tại 48 chi nhánh toàn quốc.',
      cta: 'Hái lộc ngay',
      to: '/category/laptop',
      cta2: 'Xem deal khai xuân',
      to2: '/category/all',
      perks: ['Chính hãng 100%', 'Trả góp 0% lãi suất', 'Click & Collect 30 phút'],
      label: 'LỘC XUÂN NỔI BẬT',
      product: 'MacBook Air 13 M4 (2026)',
      price: '26.490.000₫',
      img: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
    },
    {
      badge: '🏮 QUÀ TẾT ĐOÀN VIÊN • ƯU ĐÃI PHỤ KIỆN',
      titleA: 'Tết ấm yêu thương.',
      titleB: 'Trao quà chuẩn công nghệ.',
      desc: 'Tai nghe chống ồn, loa tiệc gia đình và bàn phím cơ cao cấp — món quà tinh tế dịp đầu năm, bảo hành điện tử theo Serial.',
      cta: 'Chọn quà Tết',
      to: '/category/am-thanh',
      cta2: 'Xem phụ kiện',
      to2: '/category/phu-kien',
      perks: ['Trải nghiệm tại quầy', 'Giao nhanh 2 giờ', 'Bảo hành theo Serial'],
      label: 'QUÀ TẾT BÁN CHẠY',
      product: 'Sony WH-1000XM5 Hi-Res',
      price: '6.990.000₫',
      img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    },
    {
      badge: '🎆 XUÂN PHÁT TÀI • FLAGSHIP GIÁ HỜI',
      titleA: 'Rạng rỡ đầu xuân.',
      titleB: 'Lên đời flagship cực chất.',
      desc: 'Flagship smartphone và tablet đồng loạt ưu đãi khai xuân — tích điểm Loyalty đổi voucher mua sắm cả năm tại TechOne.',
      cta: 'Săn deal ngay',
      to: '/category/dien-thoai-tablet',
      cta2: 'So sánh cấu hình',
      to2: '/compare',
      perks: ['Tích điểm Loyalty', '1 đổi 1 trong 30 ngày', '48 cửa hàng toàn quốc'],
      label: 'SIÊU PHẨM KHAI XUÂN',
      product: 'iPhone 16 Pro Max 256GB',
      price: '33.490.000₫',
      img: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=800&q=80',
    },
  ],
};

export default function SeasonalHeroBanner({ theme = 'noel' }) {
  const isTet = theme === 'tet';
  const slides = SLIDES_BY_THEME[isTet ? 'tet' : 'noel'];
  const [activeSlide, setActiveSlide] = useState(0);
  const [exitingSlide, setExitingSlide] = useState(-1);
  const [paused, setPaused] = useState(false);

  const rootRef = useRef(null);
  const arcFillRef = useRef(null);
  const actorLayerRef = useRef(null);
  const fireworksRef = useRef(null);
  const slideRef = useRef(0);
  const progressRef = useRef(isTet ? 0.22 : 0.12);
  const pausedRef = useRef(false);
  const visibleRef = useRef(true);
  const pointerStartX = useRef(null);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    slideRef.current = activeSlide;
  }, [activeSlide]);

  const fireBurst = (cx, cy, colorA, colorB) => {
    const fwGroup = fireworksRef.current;
    if (!fwGroup) return;
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'sf-fw-burst');
    for (let i = 0; i < 16; i += 1) {
      const ang = (Math.PI * 2 * i) / 16;
      const len = 34 + (i % 2) * 18;
      const x2 = cx + Math.cos(ang) * len;
      const y2 = cy + Math.sin(ang) * len;
      const line = document.createElementNS(NS, 'line');
      line.setAttribute('x1', String(cx + Math.cos(ang) * 8));
      line.setAttribute('y1', String(cy + Math.sin(ang) * 8));
      line.setAttribute('x2', String(x2));
      line.setAttribute('y2', String(y2));
      line.setAttribute('stroke', i % 2 === 0 ? colorA : colorB);
      line.setAttribute('stroke-width', i % 2 === 0 ? '2.5' : '1.8');
      line.setAttribute('stroke-linecap', 'round');
      g.appendChild(line);
      const dot = document.createElementNS(NS, 'circle');
      dot.setAttribute('cx', String(x2));
      dot.setAttribute('cy', String(y2));
      dot.setAttribute('r', '2.2');
      dot.setAttribute('fill', '#fffbeb');
      g.appendChild(dot);
    }
    fwGroup.appendChild(g);
    window.setTimeout(() => g.remove(), 1650);
  };

  const triggerFireworks = () => {
    if (!isTet) return;
    fireBurst(470, 128, '#fde047', '#fb7185');
    window.setTimeout(() => fireBurst(960, 120, '#facc15', '#38bdf8'), 240);
    window.setTimeout(() => fireBurst(720, 96, '#fef08a', '#f97316'), 480);
  };

  const goToSlide = (nextIdx) => {
    const target = ((nextIdx % slides.length) + slides.length) % slides.length;
    if (target !== slideRef.current) {
      const prev = slideRef.current;
      setExitingSlide(prev);
      setActiveSlide(target);
      window.setTimeout(() => setExitingSlide(-1), 1000);
      if (isTet) triggerFireworks();
    }
    progressRef.current = 0;
    if (arcFillRef.current) arcFillRef.current.style.width = '0%';
  };

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const actor = actorLayerRef.current;
    if (!actor) return undefined;
    actor.innerHTML = '';

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let dustNodes = [];
    let bodyNodes = [];
    let headNode = null;
    let tailNode = null;
    let pearlNode = null;
    let sleighNode = null;
    const SEG_COUNT = 22;

    if (!isTet) {
      dustNodes = Array.from({ length: 12 }, (_, idx) => {
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('r', (2.6 - idx * 0.16).toFixed(2));
        c.setAttribute('fill', idx % 2 === 0 ? '#fef08a' : '#bae6fd');
        actor.appendChild(c);
        return c;
      });
      sleighNode = document.createElementNS(NS, 'g');
      sleighNode.innerHTML = buildNoelSleighMarkup();
      actor.appendChild(sleighNode);
    } else {
      dustNodes = Array.from({ length: 10 }, (_, idx) => {
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('r', (2.6 - idx * 0.16).toFixed(2));
        c.setAttribute('fill', idx % 2 === 0 ? '#fde047' : '#f97316');
        actor.appendChild(c);
        return c;
      });
      tailNode = document.createElementNS(NS, 'g');
      tailNode.innerHTML = `<path d="M0 0 Q-18 -8 -30 -16 Q-22 -2 -16 2 Q-26 6 -34 14 Q-16 10 0 2 Z" fill="#ef4444" stroke="#fde047" stroke-width="1.2"/><path d="M-4 0 Q-16 -4 -24 -10 Q-16 0 -22 8 Q-12 4 -4 0 Z" fill="#fef08a"/>`;
      actor.appendChild(tailNode);

      bodyNodes = Array.from({ length: SEG_COUNT }, (_, i) => {
        const g = document.createElementNS(NS, 'g');
        const ratio = i / (SEG_COUNT - 1);
        const r = 15.2 - ratio * 11.4;
        const fill = i % 2 === 0 ? '#f59e0b' : '#b91c1c';
        const spineH = r * (i < 12 ? 1.85 : 1.55);
        const leg = i === 4 || i === 5 ? buildDragonLegSVG(true) : i === 13 || i === 14 ? buildDragonLegSVG(false) : '';
        g.innerHTML = `
          <path d="M ${-r * 0.65},${-r * 0.55} Q 0,${-spineH} ${r * 0.7},${-r * 0.55} Z" fill="#fef08a" stroke="#ef4444" stroke-width="0.9"/>
          ${leg}
          <circle r="${r.toFixed(1)}" fill="${fill}" stroke="#fef08a" stroke-width="1.25"/>
          <path d="M ${-r * 0.55},${-r * 0.1} Q 0,${r * 0.45} ${r * 0.55},${-r * 0.1}" stroke="#fde047" stroke-width="1.15" fill="none" opacity="0.72"/>
          <path d="M ${-r * 0.7},${r * 0.65} Q 0,${r * 1.15} ${r * 0.7},${r * 0.65}" stroke="#fef9c3" stroke-width="1.8" fill="none" opacity="0.9"/>`;
        actor.appendChild(g);
        return g;
      });

      headNode = document.createElementNS(NS, 'g');
      headNode.innerHTML = `
        <path d="M-8 -12 Q-26 -24 -36 -14 Q-22 -8 -18 -2 Q-34 0 -40 12 Q-22 10 -12 8 Q-28 20 -32 28 Q-12 20 -4 10 Z" fill="#dc2626" stroke="#fde047" stroke-width="1.1"/>
        <path d="M-4 -10 L-22 -30 M-13 -20 L-10 -32 M-18 -25 L-28 -26 M2 -12 L-8 -28 M-4 -22 L4 -30" stroke="#fef08a" stroke-width="2.8" stroke-linecap="round" fill="none"/>
        <path class="sf-dragon-breath" d="M24 2 Q38 -6 52 -1 Q42 4 48 8 Q34 8 24 4 Z" fill="#f97316" opacity="0.9"/>
        <path class="sf-dragon-breath" d="M24 2 Q34 -2 44 1 Q36 5 24 4 Z" fill="#fef08a"/>
        <path d="M-6 8 Q10 20 26 11 L20 6 L0 4 Z" fill="#991b1b" stroke="#fde047" stroke-width="1.5"/>
        <path d="M14 11 L16 6 L19 10 M7 12 L9 7 L11 11" fill="#ffffff"/>
        <path d="M-16 -10 Q0 -20 18 -10 Q28 -8 32 0 Q24 6 12 4 L-12 6 Z" fill="#b91c1c" stroke="#fef08a" stroke-width="1.8"/>
        <path d="M18 -3 L20 4 L23 -2 M11 -2 L13 4 L15 -1" fill="#ffffff"/>
        <ellipse cx="9" cy="-6" rx="4.2" ry="3.1" fill="#fef9c3" stroke="#450a0a" stroke-width="1"/>
        <circle cx="10.2" cy="-6" r="1.6" fill="#dc2626"/>
        <path d="M28 -2 Q44 -14 54 -6 M26 6 Q40 20 52 14" stroke="#fef08a" stroke-width="1.9" stroke-linecap="round" fill="none"/>`;
      actor.appendChild(headNode);

      pearlNode = document.createElementNS(NS, 'g');
      pearlNode.innerHTML = `<circle r="15" fill="#f59e0b" opacity="0.28"/><g class="sf-pearl-spin"><path d="M0 -12 L4 -4 L12 0 L4 4 L0 12 L-4 4 L-12 0 L-4 -4 Z" fill="#fef08a" opacity="0.88"/></g><circle r="6.5" fill="#fffbeb" stroke="#ef4444" stroke-width="1.6"/>`;
      actor.appendChild(pearlNode);
    }

    const renderFrame = (t, sec) => {
      const fade = t < 0.05 ? t / 0.05 : t > 0.94 ? (1 - t) / 0.06 : 1;
      const clampedFade = Math.max(0, Math.min(1, fade)).toFixed(2);
      if (!isTet && sleighNode) {
        const pt = evalArc(t);
        sleighNode.setAttribute('transform', `translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)}) rotate(${pt.angle.toFixed(2)}) scale(0.4)`);
        sleighNode.setAttribute('opacity', clampedFade);
        dustNodes.forEach((node, idx) => {
          const dt = t - (idx + 1) * 0.012 - 0.045;
          if (dt <= 0 || dt >= 1) {
            node.setAttribute('opacity', '0');
            return;
          }
          const p = evalArc(dt);
          node.setAttribute('cx', p.x.toFixed(1));
          node.setAttribute('cy', (p.y + Math.sin(dt * 85 + idx * 1.4) * 3.5).toFixed(1));
          node.setAttribute('opacity', ((1 - idx / dustNodes.length) * 0.72 * fade).toFixed(2));
        });
      } else if (isTet && headNode && pearlNode && tailNode) {
        actor.setAttribute('opacity', clampedFade);
        const pp = evalArc(Math.min(1.06, t + 0.048));
        const pw = Math.sin(sec * 5.0) * 9;
        pearlNode.setAttribute('transform', `translate(${(pp.x + pp.nx * pw).toFixed(1)},${(pp.y + pp.ny * pw).toFixed(1)})`);
        const hp = evalArc(t);
        const hw = Math.sin(sec * 5.0 - 0.7) * 11;
        headNode.setAttribute('transform', `translate(${(hp.x + hp.nx * hw).toFixed(1)},${(hp.y + hp.ny * hw).toFixed(1)}) rotate(${hp.angle.toFixed(1)}) scale(1.04)`);
        let tailPt = hp;
        let tailWave = hw;
        bodyNodes.forEach((node, i) => {
          const ts = t - (i + 1) * 0.0095;
          if (ts < -0.05) {
            node.setAttribute('opacity', '0');
            return;
          }
          const sp = evalArc(Math.max(-0.05, ts));
          const wave = Math.sin(sec * 5.0 - 1.1 - i * 0.36) * (11 + i * 0.32);
          node.setAttribute('opacity', '1');
          node.setAttribute('transform', `translate(${(sp.x + sp.nx * wave).toFixed(1)},${(sp.y + sp.ny * wave).toFixed(1)}) rotate(${sp.angle.toFixed(1)})`);
          if (i === SEG_COUNT - 1) {
            tailPt = sp;
            tailWave = wave;
          }
        });
        tailNode.setAttribute('transform', `translate(${(tailPt.x + tailPt.nx * tailWave).toFixed(1)},${(tailPt.y + tailPt.ny * tailWave).toFixed(1)}) rotate(${tailPt.angle.toFixed(1)})`);
        dustNodes.forEach((node, idx) => {
          const et = t - (SEG_COUNT + 2 + idx * 1.4) * 0.0095;
          if (et <= 0 || et >= 1) {
            node.setAttribute('opacity', '0');
            return;
          }
          const ep = evalArc(et);
          const ew = Math.sin(sec * 6.5 + idx * 1.6) * 8;
          node.setAttribute('cx', (ep.x + ep.nx * ew).toFixed(1));
          node.setAttribute('cy', (ep.y + ep.ny * ew).toFixed(1));
          node.setAttribute('opacity', ((1 - idx / dustNodes.length) * 0.8 * fade).toFixed(2));
        });
      }
      if (arcFillRef.current) arcFillRef.current.style.width = `${(t * 100).toFixed(1)}%`;
    };

    if (reducedMotion) {
      renderFrame(0.5, 0);
      return undefined;
    }

    let rafId = 0;
    let lastTs = performance.now();
    progressRef.current = isTet ? 0.22 : 0.12;
    renderFrame(progressRef.current, lastTs / 1000);

    const loop = (now) => {
      const dt = Math.min(100, now - lastTs);
      lastTs = now;
      if (!pausedRef.current && !document.hidden && visibleRef.current) {
        progressRef.current += dt / ARC_DURATION_MS;
        if (progressRef.current >= 1) {
          goToSlide(slideRef.current + 1);
        }
        renderFrame(progressRef.current, now / 1000);
      }
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTet]);

  const cityWindows = isTet ? TET_WINDOWS : NOEL_WINDOWS;

  return (
    <section
      ref={rootRef}
      className="sf-hero-carousel"
      data-active-slide={activeSlide}
      aria-label={isTet ? 'Banner khuyến mãi Tết Nguyên Đán' : 'Banner khuyến mãi Giáng Sinh'}
      onPointerDown={(e) => {
        if (!e.target.closest('button, a')) pointerStartX.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (pointerStartX.current === null) return;
        const dx = e.clientX - pointerStartX.current;
        pointerStartX.current = null;
        if (dx < -45) goToSlide(activeSlide + 1);
        else if (dx > 45) goToSlide(activeSlide - 1);
      }}
    >
      <div className="sf-hero-stars" aria-hidden="true" />

      {/* Shared Scenic Vista SVG (always sits behind active foreground slide!) */}
      <svg className="sf-hero-vista" viewBox="0 0 1440 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id="sfMoonCorona" cx="0.5" cy="0.5" r="0.5">
            <stop stopColor="#fef9c3" stopOpacity="0.72" />
            <stop offset="0.4" stopColor="#fde047" stopOpacity="0.28" />
            <stop offset="1" stopColor={isTet ? '#f59e0b' : '#93c5fd'} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sfMoonDisc" cx="0.38" cy="0.35" r="0.68">
            <stop stopColor="#fffef5" />
            <stop offset="0.65" stopColor="#fde68a" />
            <stop offset="1" stopColor={isTet ? '#d97706' : '#eab308'} />
          </radialGradient>
          <linearGradient id="sfArcLine" x1="0" y1="0" x2="1" y2="0">
            <stop stopColor="#fef08a" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fef08a" stopOpacity="0.28" />
            <stop offset="1" stopColor="#fde047" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path d="M -120,278 Q 720,36 1560,256" stroke="url(#sfArcLine)" strokeWidth="2" strokeDasharray="5 12" fill="none" />
        <g ref={fireworksRef} />

        <circle cx="720" cy="154" r="176" fill="url(#sfMoonCorona)" />
        <circle cx="720" cy="154" r="80" fill="url(#sfMoonDisc)" />
        <g fill={isTet ? '#b45309' : '#ca8a04'} opacity="0.2">
          <circle cx="690" cy="130" r="12" />
          <circle cx="750" cy="178" r="17" />
          <circle cx="756" cy="124" r="8" />
        </g>

        <g className="sf-cloud-a" fill={isTet ? 'rgba(254,240,138,0.16)' : 'rgba(186,230,253,0.14)'}>
          <ellipse cx="615" cy="206" rx="82" ry="14" />
          <ellipse cx="645" cy="198" rx="50" ry="11" />
        </g>
        <g className="sf-cloud-b" fill={isTet ? 'rgba(253,230,138,0.14)' : 'rgba(224,242,254,0.12)'}>
          <ellipse cx="835" cy="172" rx="76" ry="12" />
          <ellipse cx="812" cy="164" rx="44" ry="9" />
        </g>

        <g ref={actorLayerRef} />

        <path
          d="M0 442 L140 356 L290 408 L440 332 L610 398 L770 342 L930 402 L1100 328 L1270 392 L1390 352 L1440 388 L1440 500 L0 500 Z"
          fill={isTet ? '#3d0b0d' : '#0c2342'}
          opacity="0.72"
        />

        {isTet ? (
          <>
            <g fill="#260608">
              <rect x="656" y="420" width="48" height="80" />
              <path d="M626 424 Q680 416 734 424 Q716 408 680 402 Q644 408 626 424 Z" />
              <rect x="664" y="390" width="32" height="18" />
              <path d="M636 392 Q680 386 724 392 Q708 378 680 372 Q652 378 636 392 Z" />
              <rect x="670" y="360" width="20" height="18" />
              <path d="M648 362 Q680 356 712 362 Q698 346 680 336 Q662 346 648 362 Z" />
              <line x1="680" y1="318" x2="680" y2="338" stroke="#fde047" strokeWidth="2.5" />
              <circle cx="680" cy="316" r="3.5" fill="#fde047" />
            </g>
            <g fill="#220506">
              <path d="M-10 500 V438 Q56 410 122 438 V500 Z" />
              <path d="M114 500 V450 H214 V500 Z" />
              <path d="M206 500 V428 Q270 398 334 428 V500 Z" />
              <path d="M328 500 V446 H430 V500 Z" />
              <path d="M422 500 V434 Q484 408 546 434 V500 Z" />
              <path d="M540 500 V458 H652 V500 Z" />
              <path d="M712 500 V454 H818 V500 Z" />
              <path d="M812 500 V428 Q876 398 940 428 V500 Z" />
              <path d="M934 500 V448 H1042 V500 Z" />
              <path d="M1036 500 V422 Q1100 392 1164 422 V500 Z" />
              <path d="M1158 500 V450 H1262 V500 Z" />
              <path d="M1254 500 V430 Q1322 400 1390 430 V500 Z" />
              <path d="M1384 500 V446 H1450 V500 Z" />
            </g>
            <g stroke="#fbbf24" strokeWidth="1.5" fill="none" opacity="0.48">
              <path d="M-12 438 Q56 410 124 438" />
              <path d="M204 428 Q270 398 336 428" />
              <path d="M810 428 Q876 398 942 428" />
              <path d="M1034 422 Q1100 392 1166 422" />
            </g>
          </>
        ) : (
          <>
            <g fill="#061224">
              <path d="M-10 500 V436 L44 410 L98 436 V500 Z" />
              <path d="M88 500 V448 H164 V500 Z" />
              <path d="M158 500 V428 L210 398 L262 428 V500 Z" />
              <path d="M266 500 V452 H352 V500 Z" />
              <path d="M358 500 V436 L402 414 L446 436 V500 Z" />
              <path d="M454 500 V448 H536 V500 Z" />
              <rect x="658" y="388" width="44" height="112" />
              <polygon points="652,390 680,334 708,390" />
              <path d="M546 500 V458 H648 V500 Z" />
              <path d="M712 500 V452 H804 V500 Z" />
              <path d="M812 500 V426 L868 394 L924 426 V500 Z" />
              <path d="M928 500 V446 H1016 V500 Z" />
              <path d="M1026 500 V418 L1082 388 L1138 418 V500 Z" />
              <path d="M1146 500 V446 H1236 V500 Z" />
              <path d="M1244 500 V424 L1304 394 L1364 424 V500 Z" />
              <path d="M1368 500 V442 H1450 V500 Z" />
            </g>
            <g fill="#f8fafc" opacity="0.9">
              <path d="M-12 438 L44 409 L100 438 L94 446 L44 419 L-6 446 Z" />
              <path d="M154 430 L210 396 L266 430 L259 438 L210 407 L161 438 Z" />
              <path d="M354 438 L402 412 L450 438 L443 445 L402 422 L361 445 Z" />
              <path d="M808 428 L868 392 L928 428 L920 436 L868 403 L816 436 Z" />
              <path d="M1022 420 L1082 386 L1142 420 L1135 428 L1082 397 L1029 428 Z" />
              <path d="M1240 426 L1304 392 L1368 426 L1360 434 L1304 403 L1248 434 Z" />
              <circle cx="680" cy="410" r="10" fill="#fef08a" />
            </g>
          </>
        )}

        <g>
          {cityWindows.map((w, i) => (
            <rect key={i} x={w.x} y={w.y} width="6" height="7.5" rx="1" fill={w.fill} opacity={w.opacity} />
          ))}
        </g>

        <path
          d="M0 484 C200 466, 420 496, 680 476 C940 460, 1200 492, 1440 478 L1440 500 L0 500 Z"
          fill={isTet ? '#450a0a' : '#e2efff'}
        />
      </svg>

      {/* Foreground Slides */}
      {slides.map((slide, idx) => {
        const isActive = idx === activeSlide;
        const isExiting = idx === exitingSlide;
        return (
          <div
            key={slide.product + idx}
            className={`sf-hero-slide ${isActive ? 'active' : ''} ${isExiting ? 'exiting' : ''}`}
            aria-hidden={!isActive}
          >
            <div className="h-full max-w-7xl mx-auto px-6 sm:px-12 py-10 pb-16 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center text-white">
              <div className="lg:col-span-7 flex flex-col items-start gap-4" style={{ textShadow: '0 3px 16px rgba(3,9,22,0.75)' }}>
                <span className={`inline-flex items-center px-3.5 py-1 rounded-full border text-[11px] font-extrabold uppercase tracking-wider backdrop-blur-xs ${
                  isTet
                    ? 'bg-amber-500/25 border-amber-300/70 text-yellow-200'
                    : 'bg-red-600/30 border-amber-300/60 text-amber-200'
                }`}>
                  {slide.badge}
                </span>
                <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.08] text-white">
                  {slide.titleA}
                  <br />
                  <span className={isTet ? 'text-amber-300' : 'text-sky-200'}>{slide.titleB}</span>
                </h1>
                <p className="text-slate-100/95 text-sm sm:text-base max-w-lg leading-relaxed">
                  {slide.desc}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    to={slide.to}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-sm shadow-lg transition-transform hover:-translate-y-0.5 ${
                      isTet
                        ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-red-950'
                        : 'bg-gradient-to-r from-red-600 to-red-700 text-white'
                    }`}
                  >
                    {slide.cta} →
                  </Link>
                  <Link
                    to={slide.to2}
                    className="inline-flex items-center px-4 py-2.5 rounded-xl bg-slate-950/60 hover:bg-slate-900/80 text-amber-50 border border-amber-200/40 font-semibold text-sm backdrop-blur-xs transition-colors"
                  >
                    {slide.cta2}
                  </Link>
                </div>
                <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-semibold text-amber-50/95">
                  {slide.perks.map((perk) => (
                    <span key={perk} className="inline-flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${isTet ? 'bg-amber-300' : 'bg-sky-300'}`} />
                      {perk}
                    </span>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 flex justify-end">
                <div className={`w-full max-w-xs lg:mt-20 p-3.5 rounded-2xl border backdrop-blur-md shadow-2xl ${
                  isTet
                    ? 'bg-red-950/72 border-amber-300/45'
                    : 'bg-slate-950/72 border-amber-300/35'
                }`}>
                  <div className="aspect-video rounded-xl overflow-hidden bg-slate-900/70 mb-3 flex items-center justify-center p-2">
                    <img
                      src={slide.img}
                      alt={slide.product}
                      className="w-full h-full object-contain drop-shadow-xl"
                      loading="lazy"
                    />
                  </div>
                  <div className="flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-extrabold text-amber-300 uppercase tracking-wider">{slide.label}</p>
                      <p className="text-sm font-bold text-white truncate">{slide.product}</p>
                    </div>
                    <span className={`text-sm font-black tabular-nums whitespace-nowrap ${isTet ? 'text-amber-300' : 'text-emerald-300'}`}>
                      {slide.price}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Arrows */}
      <button
        type="button"
        onClick={() => goToSlide(activeSlide - 1)}
        aria-label="Slide trước"
        className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-slate-950/60 hover:bg-red-700 border border-white/30 text-white text-xl font-bold flex items-center justify-center backdrop-blur-xs cursor-pointer transition-colors"
      >
        ‹
      </button>
      <button
        type="button"
        onClick={() => goToSlide(activeSlide + 1)}
        aria-label="Slide tiếp"
        className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-slate-950/60 hover:bg-red-700 border border-white/30 text-white text-xl font-bold flex items-center justify-center backdrop-blur-xs cursor-pointer transition-colors"
      >
        ›
      </button>

      {/* Bottom HUD */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-3 rounded-full bg-slate-950/70 border border-amber-300/35 px-3.5 py-1.5 backdrop-blur-md text-[11px] text-amber-100">
        <div className="flex items-center gap-1.5">
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => goToSlide(idx)}
              aria-label={`Chuyển đến slide ${idx + 1}`}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === activeSlide ? 'w-6 bg-amber-400' : 'w-2 bg-white/35 hover:bg-white/60'
              }`}
            />
          ))}
        </div>
        <div className="flex items-center gap-1.5 pl-2.5 border-l border-white/20">
          <span aria-hidden="true">{isTet ? '🐉' : '🦌'}</span>
          <div className="w-20 h-1 rounded-full bg-white/20 overflow-hidden">
            <div
              ref={arcFillRef}
              className={`h-full rounded-full ${isTet ? 'bg-gradient-to-r from-red-500 via-amber-400 to-yellow-200' : 'bg-gradient-to-r from-sky-400 to-yellow-200'}`}
              style={{ width: '0%' }}
            />
          </div>
          <span aria-hidden="true">{isTet ? '🎆' : '🌕'}</span>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Tiếp tục hành trình' : 'Tạm dừng hành trình'}
            className="w-5 h-5 rounded-full bg-white/15 hover:bg-amber-400 hover:text-slate-950 flex items-center justify-center text-[9px] cursor-pointer transition-colors"
          >
            {paused ? '▶' : '❚❚'}
          </button>
        </div>
      </div>
    </section>
  );
}
