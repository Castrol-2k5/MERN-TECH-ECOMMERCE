import { describe, it, expect, beforeEach } from 'vitest';
import { buildSeasonalGifts } from '../../features/seasonal/buildSeasonalGifts.js';
import {
  getSeasonalTheme,
  setSeasonalTheme,
  getSeasonalPrefs,
  setSeasonalPrefs,
  clearSeasonalDocumentAttrs,
} from '../../features/seasonal/seasonalStorage.js';

describe('seasonalStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearSeasonalDocumentAttrs();
  });

  it('defaults to default theme and falls back safely for invalid values', () => {
    expect(getSeasonalTheme()).toBe('default');
    window.localStorage.setItem('techone_storefront_theme', 'halloween');
    expect(getSeasonalTheme()).toBe('default');
  });

  it('persists valid seasonal themes and updates html dataset', () => {
    expect(setSeasonalTheme('noel')).toBe('noel');
    expect(getSeasonalTheme()).toBe('noel');
    expect(document.documentElement.dataset.storeTheme).toBe('noel');

    expect(setSeasonalTheme('tet')).toBe('tet');
    expect(document.documentElement.dataset.storeTheme).toBe('tet');
    expect(document.documentElement.dataset.flower).toBe('mai');

    clearSeasonalDocumentAttrs();
    expect(document.documentElement.dataset.storeTheme).toBeUndefined();
    expect(document.documentElement.dataset.flower).toBeUndefined();
  });

  it('persists falling and flower preferences cleanly', () => {
    setSeasonalTheme('tet');
    expect(getSeasonalPrefs()).toEqual({ falling: true, flower: 'mai' });
    const next = setSeasonalPrefs({ falling: false, flower: 'dao' });
    expect(next).toEqual({ falling: false, flower: 'dao' });
    expect(document.documentElement.dataset.flower).toBe('dao');
  });
});

describe('buildSeasonalGifts', () => {
  it('pads all 4 slots with store perks and greeting when no campaigns exist', () => {
    const noel = buildSeasonalGifts([], 'noel');
    expect(noel).toHaveLength(4);
    expect(noel.every((g) => !g.isOffer && !g.isMystery)).toBe(true);
    expect(noel.map((g) => g.cls)).toEqual(['gift-red', 'gift-blue', 'gift-green', 'gift-gold']);

    const tet = buildSeasonalGifts([], 'tet');
    expect(tet).toHaveLength(4);
    expect(tet.map((g) => g.word)).toEqual(['LỘC', 'TÀI', 'PHÚC', 'XUÂN']);
  });

  it('maps available campaigns first then pads remaining slots with perks', () => {
    const offers = [
      { _id: 'c1', name: 'Giảm 200K phụ kiện', discountType: 'FIXED', discountValue: 200000, minOrderAmount: 3000000 },
      { _id: 'c2', name: 'Sale Noel 10%', discountType: 'PERCENT', discountValue: 10, maxDiscountAmount: 500000, code: 'noel10' },
    ];
    const items = buildSeasonalGifts(offers, 'noel');
    expect(items).toHaveLength(4);
    expect(items[0].isOffer).toBe(true);
    expect(items[0].code).toBe('NOEL10');
    expect(items[0].hasCopyCode).toBe(true);
    expect(items[1].isOffer).toBe(true);
    expect(items[1].code).toBe('TỰ ĐỘNG ÁP DỤNG');
    expect(items[2].isOffer).toBe(false);
    expect(items[3].isOffer).toBe(false);
  });

  it('uses slot 4 as a rotating mystery pool when more than 4 campaigns exist', () => {
    const offers = Array.from({ length: 6 }, (_, i) => ({
      _id: `c-${i}`,
      name: `Ưu đãi ${i + 1}`,
      discountType: 'FIXED',
      discountValue: (i + 1) * 100000,
    }));
    const items = buildSeasonalGifts(offers, 'tet');
    expect(items).toHaveLength(4);
    expect(items[0].title).toContain('Ưu đãi 6');
    expect(items[1].title).toContain('Ưu đãi 5');
    expect(items[2].title).toContain('Ưu đãi 4');
    expect(items[3].isMystery).toBe(true);
    expect(items[3].mysteryPool).toHaveLength(3);
    expect(items[3].totalCampaigns).toBe(6);
  });
});
