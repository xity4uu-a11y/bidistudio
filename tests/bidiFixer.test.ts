import { describe, expect, it } from 'vitest';
import {
  BIDI,
  detectEmbeddedLtrRuns,
  detectLineDirection,
  detectPdfReversalMode,
  fixBidiText,
  repairReversedRtlText,
  stripBidiControls,
} from '../src/lib/bidiFixer';
import { SAMPLE_BROKEN_PDF_TEXT } from '../src/lib/samples';

describe('bidiFixer', () => {
  it('detects RTL direction even when an Urdu line begins with an English app name', () => {
    expect(detectLineDirection('Premiere Pro میں اردو سب ٹائٹلز ٹھیک کریں!')).toBe('rtl');
    expect(detectLineDirection('آج کی ویڈیو بہت مفید ہے۔')).toBe('rtl');
    expect(detectLineDirection('This is a purely English subtitle line.')).toBe('ltr');
  });

  it('detects embedded multi-word English, URLs, currency, timestamps, and phone numbers as intact LTR runs', () => {
    const line =
      'آج Premiere Pro 2026 میں 12:30 پر $50 کی ویڈیو https://docs.example.org/rtl اور +92-300-1234567 پر دیکھیں!';
    const runs = detectEmbeddedLtrRuns(line);
    const texts = runs.map((r) => r.text);

    expect(texts).toContain('Premiere Pro 2026');
    expect(texts).toContain('12:30');
    expect(texts).toContain('$50');
    expect(texts).toContain('https://docs.example.org/rtl');
    expect(texts).toContain('+92-300-1234567');
  });

  it('wraps RTL lines with Unicode Bidi Isolates (RLI/LRI/PDI) and anchors trailing punctuation', () => {
    const line = 'آج ہم Premiere Pro 2026 میں $50 کی ویڈیو بنائیں گے!';
    const res = fixBidiText(line, {
      mode: 'isolates',
      isolateEmbeddedLtr: true,
      anchorTrailingPunctuation: true,
    });

    expect(res.rtlLines).toBe(1);
    expect(res.embeddedLtrCount).toBe(2);
    expect(res.anchoredPunctuationCount).toBe(1);
    expect(res.text.startsWith(BIDI.RLI)).toBe(true);
    expect(res.text.endsWith(`${BIDI.RLM}${BIDI.PDI}`)).toBe(true);
    expect(res.text).toContain(`${BIDI.LRI}Premiere Pro 2026${BIDI.PDI}`);
    expect(res.text).toContain(`${BIDI.LRI}$50${BIDI.PDI}`);

    // Idempotency check: applying fixBidiText twice produces identical output
    const secondPass = fixBidiText(res.text, {
      mode: 'isolates',
      isolateEmbeddedLtr: true,
      anchorTrailingPunctuation: true,
    });
    expect(secondPass.text).toBe(res.text);
  });

  it('supports Premiere/VLC legacy RLE+RLM and RLM-only modes', () => {
    const line = 'کیا VLC میں 12:30 صحیح نظر آتا ہے?';

    const rleRes = fixBidiText(line, {
      mode: 'rlm-legacy',
      legacyStyle: 'rle-rlm',
      isolateEmbeddedLtr: true,
      anchorTrailingPunctuation: true,
    });
    expect(rleRes.text.startsWith(`${BIDI.RLE}${BIDI.RLM}`)).toBe(true);
    expect(rleRes.text.endsWith(`?${BIDI.RLM}${BIDI.PDF}`)).toBe(true);
    expect(rleRes.text).toContain(`${BIDI.LRE}${BIDI.LRM}VLC${BIDI.LRM}${BIDI.PDF}`);
    expect(rleRes.text).toContain(`${BIDI.LRE}${BIDI.LRM}12:30${BIDI.LRM}${BIDI.PDF}`);

    const rlmOnly = fixBidiText(line, {
      mode: 'rlm-legacy',
      legacyStyle: 'rlm-only',
      isolateEmbeddedLtr: true,
      anchorTrailingPunctuation: true,
    });
    expect(rlmOnly.text.startsWith(BIDI.RLM)).toBe(true);
    expect(rlmOnly.text.endsWith(`?${BIDI.RLM}`)).toBe(true);
    expect(rlmOnly.text).not.toContain(BIDI.RLE);
    expect(rlmOnly.text).toContain(`${BIDI.LRM}12:30${BIDI.LRM}`);
    expect(stripBidiControls(rlmOnly.text)).toBe(line);
  });

  it('repairs visually reversed broken PDF text with Presentation Forms while preserving embedded LTR tokens', () => {
    const detected = detectPdfReversalMode(SAMPLE_BROKEN_PDF_TEXT);
    expect(detected.mode).toBe('visual-chars');
    expect(detected.confidence).toBeGreaterThan(0.7);

    const repaired = repairReversedRtlText(SAMPLE_BROKEN_PDF_TEXT, {
      mode: 'auto',
      keepLtrRunsForward: true,
      normalizeUnicode: true,
    });

    const lines = repaired.text.split('\n');
    expect(lines[0]).toBe('اردو میں Report 2026 چلائیں۔');
    expect(lines[1]).toBe('یہ بہت اچھی کتاب ہے اور اس کی قیمت $12,500 ہے۔');
    expect(lines[2]).toBe('پاکستان کی تفصیلی رپورٹ https://archive.example/urdu پر دیکھیں۔');
    expect(repaired.presentationFormsFixed).toBe(7);
    expect(repaired.ltrRunsPreserved).toBe(3);
  });

  it('mirrors brackets and preserves combining diacritics during PDF reversal', () => {
    const visual = '۔ےہ (2026) لاس ہی';
    const res = repairReversedRtlText(visual, {
      mode: 'visual-chars',
      keepLtrRunsForward: true,
      normalizeUnicode: true,
    });
    expect(res.text).toBe('یہ سال (2026) ہے۔');
  });

  it('repairs word-order reversed lines while keeping multi-word LTR phrases intact', () => {
    const visualWords = 'چلائیں۔ Premiere Pro 2026 میں اردو';
    const res = repairReversedRtlText(visualWords, {
      mode: 'word-order',
      keepLtrRunsForward: true,
      normalizeUnicode: true,
    });
    expect(res.text).toBe('اردو میں Premiere Pro 2026 چلائیں۔');
  });
});
