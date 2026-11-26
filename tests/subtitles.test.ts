import { describe, expect, it } from 'vitest';
import { BIDI } from '../src/lib/bidiFixer';
import { SAMPLE_URDU_SRT } from '../src/lib/samples';
import {
  DEFAULT_SUBTITLE_PROCESS_OPTIONS,
  detectSubtitleFormat,
  exportAss,
  exportSrt,
  exportVtt,
  parseSubtitles,
  processSubtitles,
  shiftSubtitles,
  visibleLength,
  wrapRtlText,
} from '../src/lib/subtitles';

describe('subtitles engine', () => {
  it('parses, normalizes, bidi-wraps, validates CPS, and round-trips SRT files', () => {
    expect(detectSubtitleFormat(SAMPLE_URDU_SRT)).toBe('srt');
    const cues = parseSubtitles(SAMPLE_URDU_SRT);
    expect(cues).toHaveLength(5);
    expect(cues[0].startMs).toBe(1000);
    expect(cues[0].endMs).toBe(4600);

    const processed = processSubtitles(cues, DEFAULT_SUBTITLE_PROCESS_OPTIONS);
    expect(processed.cues).toHaveLength(5);
    expect(processed.totalUnicodeChanges).toBeGreaterThan(10);
    expect(processed.totalEmbeddedLtrRuns).toBeGreaterThanOrEqual(7);
    expect(processed.audit.preservedZwnjCount).toBe(1); // خوب‌صورت preserved

    // Cue 4 is intentionally dense & short -> triggers CPS warning
    expect(processed.diffs[3].metrics.warnings.some((w) => w.code === 'high-cps')).toBe(true);

    // Cue 1 fixed Arabic Kaf/Yeh/Heh & isolated Premiere Pro 2026
    expect(processed.cues[0].text).not.toContain('\u0643');
    expect(processed.cues[0].text).not.toContain('\u064A');
    expect(processed.cues[0].text).toContain(`${BIDI.LRI}Premiere Pro 2026${BIDI.PDI}`);

    // Round-trip SRT export & re-parse
    const srtOut = exportSrt(processed.cues);
    const reparsed = parseSubtitles(srtOut, 'srt');
    expect(reparsed).toHaveLength(5);
    expect(reparsed[0].startMs).toBe(1000);
    expect(reparsed[0].text).toBe(processed.cues[0].text);
  });

  it('round-trips WebVTT (.vtt) preserving timing and cue text', () => {
    const cues = parseSubtitles(SAMPLE_URDU_SRT);
    const vtt = exportVtt(cues, 'BidiStudio test');
    expect(vtt.startsWith('WEBVTT')).toBe(true);
    expect(detectSubtitleFormat(vtt)).toBe('vtt');

    const reparsed = parseSubtitles(vtt);
    expect(reparsed).toHaveLength(cues.length);
    expect(reparsed[2].startMs).toBe(9100);
    expect(reparsed[2].endMs).toBe(13400);
  });

  it('round-trips Advanced SubStation Alpha (.ass) with RTL encoding 178 and Nastaliq style', () => {
    const cues = [
      {
        index: 1,
        startMs: 1250,
        endMs: 4780,
        text: 'پہلی سطر\nدوسری سطر',
      },
    ];
    const ass = exportAss(cues, { fontName: 'Jameel Noori Nastaleeq' });
    expect(ass).toContain('[Script Info]');
    expect(ass).toContain('Style: UrduRTL,Jameel Noori Nastaleeq');
    expect(ass).toContain(',178');
    expect(ass).toContain('پہلی سطر\\Nدوسری سطر');
    expect(detectSubtitleFormat(ass)).toBe('ass');

    const reparsed = parseSubtitles(ass);
    expect(reparsed).toHaveLength(1);
    expect(reparsed[0].startMs).toBe(1250);
    expect(reparsed[0].endMs).toBe(4780);
    expect(reparsed[0].text).toBe('پہلی سطر\nدوسری سطر');
  });

  it('shifts subtitle timecodes forward and backward while clamping safely at 0ms', () => {
    const cues = [
      { index: 1, startMs: 1000, endMs: 3500, text: 'پہلی سطر' },
      { index: 2, startMs: 5000, endMs: 8000, text: 'دوسری سطر' },
    ];

    const forward = shiftSubtitles(cues, 1500);
    expect(forward[0].startMs).toBe(2500);
    expect(forward[0].endMs).toBe(5000);

    const clamped = shiftSubtitles(cues, -2000);
    expect(clamped[0].startMs).toBe(0);
    expect(clamped[0].endMs).toBe(2500); // Duration preserved when start clamps to 0
    expect(clamped[1].startMs).toBe(3000);
    expect(clamped[1].endMs).toBe(6000);
  });

  it('balances long RTL lines cleanly into two even lines and excludes invisible bidi chars from visibleLength', () => {
    const longLine =
      'آج کی اس ویڈیو میں ہم اردو سب ٹائٹلز کی ترتیب اور یونی کوڈ اصلاح کا مکمل طریقہ سیکھیں گے';
    const wrapped = wrapRtlText(longLine, 46, 2);
    const lines = wrapped.split('\n');
    expect(lines).toHaveLength(2);
    expect(visibleLength(lines[0])).toBeLessThanOrEqual(48);
    expect(visibleLength(lines[1])).toBeLessThanOrEqual(48);
    expect(Math.abs(visibleLength(lines[0]) - visibleLength(lines[1]))).toBeLessThanOrEqual(12);

    const plain = 'اردو متن';
    const withBidi = `${BIDI.RLI}${plain}${BIDI.RLM}${BIDI.PDI}`;
    expect(visibleLength(withBidi)).toBe(visibleLength(plain));
  });
});
