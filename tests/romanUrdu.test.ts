import { describe, expect, it } from 'vitest';
import { BIDI, stripBidiControls } from '../src/lib/bidiFixer';
import {
  ROMAN_URDU_DICTIONARY,
  transliterateRomanUrdu,
  transliterateWordByRules,
} from '../src/lib/romanUrdu';

describe('romanUrdu transliterator', () => {
  it('contains 250+ high-frequency everyday Urdu words using standard Urdu Unicode', () => {
    const entries = Object.entries(ROMAN_URDU_DICTIONARY);
    expect(entries.length).toBeGreaterThanOrEqual(250);
    for (const [, urdu] of entries) {
      expect(urdu).not.toContain('\u0643'); // Never Arabic Kaf
      expect(urdu).not.toContain('\u064A'); // Never Arabic Yeh
    }
  });

  it('transliterates common Urdu sentences accurately from dictionary and preserves bracketed English', () => {
    const res = transliterateRomanUrdu(
      'Assalam-o-Alaikum dosto! Aaj ki video mein [Premiere Pro] ke Urdu SRT subtitles kaise theek karte hain?',
      { convertPunctuation: true, applyBidiIsolates: true },
    );

    const plain = stripBidiControls(res.text);
    expect(plain).toContain('السلام علیکم');
    expect(plain).toContain('دوستو');
    expect(plain).toContain('آج کی ویڈیو میں');
    expect(plain).toContain('Premiere Pro');
    expect(plain).toContain('SRT');
    expect(plain).toContain('کیسے ٹھیک کرتے ہیں؟');
    expect(res.text).toContain(`${BIDI.LRI}Premiere Pro${BIDI.PDI}`);
    expect(res.dictionaryHits).toBeGreaterThanOrEqual(10);
    expect(res.preservedTokens).toBeGreaterThanOrEqual(2);
  });

  it('applies phonetic digraph rules cleanly for out-of-dictionary Roman-Urdu words', () => {
    expect(transliterateWordByRules('khayaal')).toBe('خیال');
    expect(transliterateWordByRules('ghazal')).toBe('غزل');
    expect(transliterateWordByRules('shama')).toBe('شما');
    expect(transliterateWordByRules('chaman')).toBe('چمن');
    expect(transliterateWordByRules('phool')).toBe('پھول');
    expect(transliterateWordByRules('thanda')).toBe('تھندا');
    expect(transliterateWordByRules('bharosa')).toBe('بھروسا');
  });

  it('preserves URLs, social handles, and numeric tokens untouched', () => {
    const res = transliterateRomanUrdu(
      'Yeh video https://example.org/urdu par @bidistudio ke liye 2026 mein bani hai.',
      { convertPunctuation: true, applyBidiIsolates: false },
    );

    expect(res.text).toContain('https://example.org/urdu');
    expect(res.text).toContain('@bidistudio');
    expect(res.text).toContain('2026');
    expect(res.text).toContain('یہ ویڈیو');
  });
});
