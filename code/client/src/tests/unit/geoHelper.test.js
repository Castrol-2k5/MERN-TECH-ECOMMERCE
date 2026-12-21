import { describe, it, expect, vi, afterEach } from 'vitest';
import { getCurrentPositionOptional } from '../../utils/geoHelper.js';

describe('geoHelper - getCurrentPositionOptional', () => {
  const originalGeolocation = navigator.geolocation;

  afterEach(() => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: originalGeolocation,
    });
    vi.restoreAllMocks();
  });

  it('trả về { lat, lng } khi trình duyệt cấp quyền định vị (ca dương)', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (success) => {
          success({ coords: { latitude: 10.7769, longitude: 106.7009 } });
        },
      },
    });

    const result = await getCurrentPositionOptional(2000);
    expect(result).toEqual({ lat: 10.7769, lng: 106.7009 });
  });

  it('trả về object rỗng {} khi người dùng từ chối hoặc lỗi định vị (ca âm)', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (_success, error) => {
          error(new Error('Permission denied'));
        },
      },
    });

    const result = await getCurrentPositionOptional();
    expect(result).toEqual({});
  });

  it('trả về object rỗng {} khi trình duyệt không hỗ trợ geolocation (ca biên)', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: undefined,
    });

    const result = await getCurrentPositionOptional();
    expect(result).toEqual({});
  });
});
