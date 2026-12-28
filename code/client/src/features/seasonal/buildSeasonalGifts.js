const currencyFmt = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
});

function formatVndShort(amount) {
  const n = Number(amount) || 0;
  if (n >= 1000000 && n % 1000000 === 0) return `-${n / 1000000}TR`;
  if (n >= 1000 && n % 1000 === 0) return `-${n / 1000}K`;
  return currencyFmt.format(n);
}

function getImpactScore(campaign) {
  if (!campaign) return 0;
  if (campaign.discountType === 'PERCENT') {
    const pct = Number(campaign.discountValue) || 0;
    const maxCap = Number(campaign.maxDiscountAmount) || 0;
    return maxCap > 0 ? Math.max(maxCap, pct * 40000) : pct * 60000;
  }
  return Number(campaign.discountValue) || 0;
}

function toGiftFromCampaign(campaign, theme, index) {
  const isPercent = campaign.discountType === 'PERCENT';
  const badgeVal = isPercent
    ? `-${campaign.discountValue}%`
    : formatVndShort(campaign.discountValue);
  const parts = [];
  if (isPercent) {
    parts.push(`Giảm ${campaign.discountValue}%`);
    if (campaign.maxDiscountAmount > 0) {
      parts.push(`(tối đa ${currencyFmt.format(campaign.maxDiscountAmount)})`);
    }
  } else {
    parts.push(`Giảm trực tiếp ${currencyFmt.format(campaign.discountValue)}`);
  }
  if (campaign.minOrderAmount > 0) {
    parts.push(`cho đơn từ ${currencyFmt.format(campaign.minOrderAmount)}`);
  }
  if (campaign.itemRestricted) {
    parts.push('• Áp dụng sản phẩm đủ điều kiện');
  }
  const hasCode = typeof campaign.code === 'string' && campaign.code.trim().length > 0;
  const prefix = theme === 'tet' ? '🧧' : '🎁';
  return {
    id: campaign._id || `offer-${index}`,
    isOffer: true,
    isMystery: false,
    title: `${prefix} ${campaign.name || 'Ưu đãi online nổi bật'}`,
    body: parts.join(' '),
    code: hasCode ? campaign.code.trim().toUpperCase() : 'TỰ ĐỘNG ÁP DỤNG',
    hasCopyCode: hasCode,
    cardTop: theme === 'tet' ? 'LỘC XUÂN' : 'ƯU ĐÃI',
    cardVal: badgeVal,
    campaignId: campaign._id || null,
  };
}

function getFallbackPerks(theme) {
  if (theme === 'tet') {
    return [
      {
        id: 'perk-cc',
        isOffer: false,
        isMystery: false,
        title: '🌿 Click & Collect 30 phút',
        body: 'Đặt máy online, giữ hàng tại chi nhánh bạn chọn và nhận máy kèm kiểm tra Serial trực tiếp tại quầy.',
        code: 'NHẬN TẠI QUẦY',
        hasCopyCode: false,
        cardTop: 'NHẬN NHANH',
        cardVal: '30 PHÚT',
      },
      {
        id: 'perk-warranty',
        isOffer: false,
        isMystery: false,
        title: '🏮 Bảo hành điện tử Serial',
        body: 'Mỗi thiết bị TechOne đều gắn Serial chính hãng, tra cứu e-Warranty trực tuyến và hỗ trợ đổi trả 30 ngày.',
        code: 'CHÍNH HÃNG',
        hasCopyCode: false,
        cardTop: 'AN TÂM',
        cardVal: '30 NGÀY',
      },
      {
        id: 'perk-return',
        isOffer: false,
        isMystery: false,
        title: '✨ Giao nhanh nội thành 2 giờ',
        body: 'Hỗ trợ miễn phí giao hàng cho đơn từ 500.000₫, tư vấn nhiệt tình tại 48 cửa hàng toàn quốc.',
        code: 'FREESHIP 500K',
        hasCopyCode: false,
        cardTop: 'FREESHIP',
        cardVal: '2 GIỜ',
      },
      {
        id: 'perk-wish',
        isOffer: false,
        isMystery: false,
        title: '🧧 Chúc Mừng Năm Mới An Khang!',
        body: 'Chúc bạn một năm mới Vạn Sự Như Ý, công việc hanh thông và mua sắm công nghệ trọn vẹn tại TechOne! 🎉',
        code: 'XUÂN PHÁT TÀI',
        hasCopyCode: false,
        cardTop: 'LỜI CHÚC',
        cardVal: 'AN KHANG',
      },
    ];
  }

  return [
    {
      id: 'perk-cc',
      isOffer: false,
      isMystery: false,
      title: '🎄 Click & Collect 30 phút',
      body: 'Đặt online, giữ máy ngay tại showroom bạn chọn và nhận hàng trực tiếp chỉ sau 30 phút.',
      code: 'NHẬN TẠI QUẦY',
      hasCopyCode: false,
      cardTop: 'NHẬN NHANH',
      cardVal: '30 PHÚT',
    },
    {
      id: 'perk-warranty',
      isOffer: false,
      isMystery: false,
      title: '🛡️ Bảo hành điện tử Serial',
      body: 'Tra cứu e-Warranty trực tuyến theo từng Serial chính hãng, đổi trả miễn phí trong 30 ngày nếu lỗi kỹ thuật.',
      code: 'CHÍNH HÃNG',
      hasCopyCode: false,
      cardTop: 'AN TÂM',
      cardVal: '30 NGÀY',
    },
    {
      id: 'perk-return',
      isOffer: false,
      isMystery: false,
      title: '❄️ Giao nhanh nội thành 2 giờ',
      body: 'Miễn phí vận chuyển cho đơn từ 500.000₫ — yên tâm sắm quà công nghệ đúng hẹn đêm Giáng Sinh.',
      code: 'FREESHIP 500K',
      hasCopyCode: false,
      cardTop: 'FREESHIP',
      cardVal: '2 GIỜ',
    },
    {
      id: 'perk-wish',
      isOffer: false,
      isMystery: false,
      title: '✨ Giáng Sinh An Lành & Rực Rỡ!',
      body: 'Chúc bạn một mùa lễ hội ấm áp bên gia đình và thật nhiều trải nghiệm công nghệ tuyệt vời cùng TechOne! 🎉',
      code: 'MERRY XMAS',
      hasCopyCode: false,
      cardTop: 'LỜI CHÚC',
      cardVal: 'AN LÀNH',
    },
  ];
}

const NOEL_SLOTS = [
  { cls: 'gift-red', x: -66, z: 56, rot: 18 },
  { cls: 'gift-blue', x: 62, z: 52, rot: -22 },
  { cls: 'gift-green', x: -58, z: -56, rot: -32 },
  { cls: 'gift-gold', x: 54, z: -60, rot: 28 },
];

const TET_SLOTS = [
  { cls: 'lx-royal', word: 'LỘC', x: -66, z: 58, rot: 20 },
  { cls: 'lx-crimson', word: 'TÀI', x: 66, z: 54, rot: -22 },
  { cls: 'lx-ember', word: 'PHÚC', x: -62, z: -56, rot: 148 },
  { cls: 'lx-goldred', word: 'XUÂN', x: 60, z: -58, rot: -152 },
];

/**
 * Maps live Storefront campaigns onto 4 interactive 3D gift boxes (Noel)
 * or 4 standing 3D Bao Lì Xì (Tet).
 * - > 4 campaigns: top 3 by impact in slots 0..2, slot 3 is a rotating mystery pool.
 * - <= 4 campaigns: fills slots with campaigns, pads remaining slots with store perks + wish.
 */
export function buildSeasonalGifts(campaigns = [], theme = 'noel') {
  const safeTheme = theme === 'tet' ? 'tet' : 'noel';
  const slots = safeTheme === 'tet' ? TET_SLOTS : NOEL_SLOTS;
  const list = Array.isArray(campaigns) ? campaigns.filter(Boolean) : [];
  const ranked = [...list].sort((a, b) => getImpactScore(b) - getImpactScore(a));
  const fallbacks = getFallbackPerks(safeTheme);

  const items = [];
  if (ranked.length > 4) {
    for (let i = 0; i < 3; i += 1) {
      items.push({ ...slots[i], ...toGiftFromCampaign(ranked[i], safeTheme, i), totalCampaigns: ranked.length });
    }
    const pool = ranked.slice(3).map((c, idx) => toGiftFromCampaign(c, safeTheme, idx + 3));
    items.push({
      ...slots[3],
      id: 'mystery-pool',
      isOffer: true,
      isMystery: true,
      mysteryPool: pool,
      totalCampaigns: ranked.length,
      title: safeTheme === 'tet' ? '🧧 Bao Lì Xì Bí Mật!' : '✨ Hộp Quà Bí Mật!',
      body: `Còn ${pool.length} ưu đãi online đang chờ bạn khám phá. Bấm rút lại để xoay vòng hoặc xem tất cả ${ranked.length} ưu đãi bên dưới!`,
      code: `${pool.length} ƯU ĐÃI KHÁC`,
      hasCopyCode: false,
      cardTop: 'BÍ MẬT',
      cardVal: `+${pool.length}`,
    });
    return items;
  }

  for (let i = 0; i < 4; i += 1) {
    if (i < ranked.length) {
      items.push({ ...slots[i], ...toGiftFromCampaign(ranked[i], safeTheme, i), totalCampaigns: ranked.length });
    } else {
      const fb = fallbacks[i] || fallbacks[0];
      items.push({ ...slots[i], ...fb, totalCampaigns: ranked.length });
    }
  }
  return items;
}
