import { describe, expect, it } from 'vitest';
import {
  DEFAULT_UNICODE_OPTIONS,
  inspectCodepoints,
  normalizeUnicodeText,
} from '../src/lib/unicodeNormalizer';

describe('unicodeNormalizer', () => {
  it('normalizes Arabic Kaf, Swash Kaf, Arabic Yeh, and Alef Maksura to Urdu codepoints', () => {
    const raw = 'پاكستان كي قومي زبان اردو هے اور موسىٰ ڪتا ب';
    const res = normalizeUnicodeText(raw);

    expect(res.text).toContain('پاکستان');
    expect(res.text).toContain('کی');
    expect(res.text).toContain('قومی');
    expect(res.text).toContain('موسی');
    expect(res.text).not.toContain('\u0643'); // Arabic Kaf
    expect(res.text).not.toContain('\u06AA'); // Swash Kaf
    expect(res.text).not.toContain('\u064A'); // Arabic Yeh
    expect(res.text).not.toContain('\u0649'); // Alef Maksura
    expect(res.audit.totalChanges).toBeGreaterThanOrEqual(6);

    const kafRule = res.audit.rules.find((r) => r.ruleId === 'arabic-kaf');
    const yehRule = res.audit.rules.find((r) => r.ruleId === 'arabic-yeh');
    const maksuraRule = res.audit.rules.find((r) => r.ruleId === 'alef-maksura');
    expect(kafRule?.count).toBe(2);
    expect(yehRule?.count).toBe(2);
    expect(maksuraRule?.count).toBe(1);
  });

  it('strips stray ZWSP/BOM/soft-hyphen while preserving legitimate ZWNJ in Urdu compounds', () => {
    const raw = '\uFEFFيہ خوب\u200Cصورت اور مي\u200Cں بال\u200Bكل صاف\u00AD اور \u200Cغلط\u200C\u200Cلفظ ہے۔';
    const res = normalizeUnicodeText(raw, {
      ...DEFAULT_UNICODE_OPTIONS,
      stripZeroWidthJunk: true,
      preserveZwnj: true,
    });

    expect(res.text).not.toContain('\uFEFF');
    expect(res.text).not.toContain('\u200B');
    expect(res.text).not.toContain('\u00AD');
    // Legitimate ZWNJs preserved inside words
    expect(res.text).toContain('خوب\u200Cصورت');
    expect(res.text).toContain('می\u200Cں');
    // Duplicate ZWNJ collapsed to single ZWNJ, and whitespace-adjacent ZWNJ trimmed
    expect(res.text).toContain('غلط\u200Cلفظ');
    expect(res.text).not.toContain(' \u200C');
    expect(res.audit.preservedZwnjCount).toBe(3);
  });

  it('preserves aspirated Do-chashmi He while fixing word-initial misplaced Do-chashmi He', () => {
    const raw = 'ھم نے بھائی کو دیکھا اور گھر میں کھانا کھایا، ھے نا؟';
    const res = normalizeUnicodeText(raw, {
      ...DEFAULT_UNICODE_OPTIONS,
      hehMode: 'urdu-heh-goal',
      preserveDoChashmiHe: true,
    });

    expect(res.text).toContain('ہم');
    expect(res.text).toContain('ہے');
    expect(res.text).toContain('بھائی');
    expect(res.text).toContain('دیکھا');
    expect(res.text).toContain('گھر');
    expect(res.text).toContain('کھانا');
    expect(res.text).toContain('کھایا');
  });

  it('decomposes Arabic Presentation Forms back to logical Urdu codepoints', () => {
    // Presentation forms for "پاکستان"
    const raw = '\uFB58\uFE8E\uFB90\uFEB4\uFE98\uFE8E\uFEE5';
    const res = normalizeUnicodeText(raw);
    expect(res.text).toBe('پاکستان');
    const pfRule = res.audit.rules.find((r) => r.ruleId === 'presentation-forms');
    expect(pfRule?.count).toBe(7);
  });

  it('supports Teh Marbuta modes and digit conversions without corrupting text', () => {
    const raw = 'جامعة میں 2026 کے ۵۰ طالب علم اور ٧٥ کتابیں ہیں۔';

    const urduDigits = normalizeUnicodeText(raw, {
      ...DEFAULT_UNICODE_OPTIONS,
      tehMarbutaMode: 'heh-goal',
      digits: 'to-urdu',
    });
    expect(urduDigits.text).toContain('جامعہ');
    expect(urduDigits.text).toContain('۲۰۲۶');
    expect(urduDigits.text).toContain('۵۰');
    expect(urduDigits.text).toContain('۷۵');

    const asciiDigits = normalizeUnicodeText(raw, {
      ...DEFAULT_UNICODE_OPTIONS,
      tehMarbutaMode: 'preserve',
      digits: 'to-ascii',
    });
    expect(asciiDigits.text).toContain('جامعة');
    expect(asciiDigits.text).toContain('2026');
    expect(asciiDigits.text).toContain('50');
    expect(asciiDigits.text).toContain('75');
  });

  it('normalizes Urdu punctuation without corrupting numeric commas or decimals', () => {
    const raw = 'کیا قیمت 1,250.50 ڈالر ہے, یا نہیں? یہ درست ہے.';
    const res = normalizeUnicodeText(raw, {
      ...DEFAULT_UNICODE_OPTIONS,
      normalizeUrduPunctuation: true,
    });

    expect(res.text).toContain('1,250.50');
    expect(res.text).toContain('ہے،');
    expect(res.text).toContain('نہیں؟');
    expect(res.text).toContain('ہے۔');
  });

  it('inspects codepoints with exact U+XXXX hex, invisible badges, and suggested fixes', () => {
    const inspected = inspectCodepoints('\u2067ك\u200C\u200Bي\u2069');
    expect(inspected).toHaveLength(6);
    expect(inspected[0].badge).toBe('RLI');
    expect(inspected[1].codepoint).toBe('U+0643');
    expect(inspected[1].suggestedCodepoint).toBe('U+06A9');
    expect(inspected[2].badge).toBe('ZWNJ');
    expect(inspected[2].issue).toBeNull();
    expect(inspected[3].badge).toBe('ZWSP');
    expect(inspected[3].issue).not.toBeNull();
    expect(inspected[4].codepoint).toBe('U+064A');
    expect(inspected[4].suggestedCodepoint).toBe('U+06CC');
    expect(inspected[5].badge).toBe('PDI');
  });
});
