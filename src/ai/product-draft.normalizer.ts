export const ALLOWED_CATEGORIES = [
  'Fashion',
  'Elektronik',
  'Makanan & Minuman',
  'Kesehatan & Kecantikan',
  'Rumah Tangga',
  'Olahraga',
  'Hobi & Koleksi',
  'Lainnya',
] as const;

export type ProductCategory = (typeof ALLOWED_CATEGORIES)[number];

export interface NormalizedProductDraft {
  productName: string;
  productDescription: string;
  productPrice: number;
  category: ProductCategory;
}

export interface NormalizationResult {
  draft: NormalizedProductDraft;
  meta: {
    normalized: true;
    usedFallback: boolean;
    warnings: string[];
  };
}

export const DEFAULT_PRODUCT_DRAFT: NormalizedProductDraft = {
  productName: 'Produk Tanpa Nama',
  productDescription:
    'Deskripsi produk belum tersedia. Silakan lengkapi sebelum menyimpan.',
  productPrice: 0,
  category: 'Lainnya',
};

const MAX_DECIMAL_PRICE = 99_999_999.99;

function stripHtmlAndControlChars(input: string): string {
  const withoutTags = input.replaceAll(/<[^>]*>/g, '');
  let cleaned = '';
  for (const ch of withoutTags) {
    const code = ch.charCodeAt(0);
    cleaned += code <= 0x1f || code === 0x7f ? ' ' : ch;
  }
  return cleaned.replaceAll(/\s+/g, ' ').trim();
}

function tryParseJsonObject(raw: unknown): Record<string, unknown> | null {
  if (raw !== null && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }

  if (typeof raw !== 'string') {
    return null;
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const candidates = [unfenced];

  const firstBrace = unfenced.indexOf('{');
  const lastBrace = unfenced.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidates.push(unfenced.slice(firstBrace, lastBrace + 1));
  }

  for (const candidate of candidates) {
    try {
      const parsed: unknown = JSON.parse(candidate);
      if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      
    }
  }

  return null;
}

function parsePrice(value: unknown): number | null {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0 || value > MAX_DECIMAL_PRICE) {
      return null;
    }
    return Math.round(value * 100) / 100;
  }

  if (typeof value === 'string') {
    const cleaned = value
      .replaceAll(/rp\.?/gi, '')
      .replaceAll(/\s+/g, '')
      .replaceAll(/\.(?=\d{3}(?:\D|$))/g, '')
      .replace(',', '.');

    if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) {
      return null;
    }

    const num = Number(cleaned);
    if (!Number.isFinite(num) || num < 0 || num > MAX_DECIMAL_PRICE) {
      return null;
    }
    return Math.round(num * 100) / 100;
  }

  return null;
}

function normalizeCategory(value: unknown): ProductCategory | null {
  if (typeof value !== 'string') {
    return null;
  }

  const cleaned = stripHtmlAndControlChars(value).toLowerCase();
  const matched = ALLOWED_CATEGORIES.find(
    (category) => category.toLowerCase() === cleaned,
  );
  return matched ?? null;
}

/**
 * Memvalidasi ulang setiap field hasil output AI dan memberi nilai fallback
 * bila format tidak sesuai atau model gagal menghasilkan JSON yang valid.
 */
export function normalize(rawModelOutput: unknown): NormalizationResult {
  const warnings: string[] = [];
  const parsed = tryParseJsonObject(rawModelOutput);

  if (!parsed) {
    return {
      draft: { ...DEFAULT_PRODUCT_DRAFT },
      meta: {
        normalized: true,
        usedFallback: true,
        warnings: [
          'Output model bukan objek JSON yang valid; menggunakan seluruh nilai fallback.',
        ],
      },
    };
  }

  let productName = DEFAULT_PRODUCT_DRAFT.productName;
  if (typeof parsed.productName === 'string') {
    const cleanedName = stripHtmlAndControlChars(parsed.productName).slice(0, 120);
    if (cleanedName.length >= 2) {
      productName = cleanedName;
    } else {
      warnings.push('productName terlalu pendek/kosong; menggunakan nilai fallback.');
    }
  } else {
    warnings.push('productName tidak valid; menggunakan nilai fallback.');
  }

  let productDescription = DEFAULT_PRODUCT_DRAFT.productDescription;
  if (typeof parsed.productDescription === 'string') {
    const cleanedDesc = stripHtmlAndControlChars(parsed.productDescription).slice(
      0,
      1000,
    );
    if (cleanedDesc.length >= 5) {
      productDescription = cleanedDesc;
    } else {
      warnings.push(
        'productDescription terlalu pendek/kosong; menggunakan nilai fallback.',
      );
    }
  } else {
    warnings.push('productDescription tidak valid; menggunakan nilai fallback.');
  }

  const parsedPrice = parsePrice(parsed.productPrice);
  let productPrice = DEFAULT_PRODUCT_DRAFT.productPrice;
  if (parsedPrice !== null) {
    productPrice = parsedPrice;
  } else {
    warnings.push('productPrice tidak valid atau negatif; menggunakan fallback 0.');
  }

  const matchedCategory = normalizeCategory(parsed.category);
  let category: ProductCategory = DEFAULT_PRODUCT_DRAFT.category;
  if (matchedCategory) {
    category = matchedCategory;
  } else {
    warnings.push('category tidak termasuk daftar yang diizinkan; menggunakan fallback Lainnya.');
  }

  return {
    draft: {
      productName,
      productDescription,
      productPrice,
      category,
    },
    meta: {
      normalized: true,
      usedFallback: warnings.length > 0,
      warnings,
    },
  };
}
