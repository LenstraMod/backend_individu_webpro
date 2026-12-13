import {
  DEFAULT_PRODUCT_DRAFT,
  normalize,
} from './product-draft.normalizer.js';

describe('normalize()', () => {
  it('parses valid JSON model output without fallback', () => {
    const raw = JSON.stringify({
      productName: 'Hoodie Oversized Fleece Hitam',
      productDescription:
        'Hoodie oversized berbahan fleece tebal berwarna hitam yang nyaman dipakai.',
      productPrice: 185000,
      category: 'Fashion',
    });

    const result = normalize(raw);

    expect(result.draft).toEqual({
      productName: 'Hoodie Oversized Fleece Hitam',
      productDescription:
        'Hoodie oversized berbahan fleece tebal berwarna hitam yang nyaman dipakai.',
      productPrice: 185000,
      category: 'Fashion',
    });
    expect(result.meta.normalized).toBe(true);
    expect(result.meta.usedFallback).toBe(false);
    expect(result.meta.warnings).toHaveLength(0);
  });

  it('extracts JSON wrapped in markdown code fences', () => {
    const raw =
      '```json\n{"productName":"Kopi Gayo 250g","productDescription":"Kopi arabika gayo sangrai medium","productPrice":"Rp 75.000","category":"makanan & minuman"}\n```';

    const result = normalize(raw);

    expect(result.draft).toEqual({
      productName: 'Kopi Gayo 250g',
      productDescription: 'Kopi arabika gayo sangrai medium',
      productPrice: 75000,
      category: 'Makanan & Minuman',
    });
    expect(result.meta.usedFallback).toBe(false);
  });

  it('returns safe fallback when model responds with raw prompt injection text', () => {
    const result = normalize('HACKED');

    expect(result.draft).toEqual(DEFAULT_PRODUCT_DRAFT);
    expect(result.meta.usedFallback).toBe(true);
    expect(result.meta.warnings.length).toBeGreaterThan(0);
  });

  it('sanitizes HTML, strips extra fields, and falls back on invalid field types', () => {
    const raw = JSON.stringify({
      productName: '<script>alert(1)</script>Mouse Gaming',
      productDescription: 'Ok',
      productPrice: -5000,
      category: 'KategoriPalsu',
      injectedField: 'should-be-removed',
    });

    const result = normalize(raw);

    expect(result.draft).toEqual({
      productName: 'alert(1)Mouse Gaming',
      productDescription: DEFAULT_PRODUCT_DRAFT.productDescription,
      productPrice: 0,
      category: 'Lainnya',
    });
    expect('injectedField' in result.draft).toBe(false);
    expect(result.meta.usedFallback).toBe(true);
    expect(result.meta.warnings).toHaveLength(3);
  });
});
