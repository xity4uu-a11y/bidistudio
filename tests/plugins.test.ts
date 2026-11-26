import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { repairReversedRtlText } from '../src/lib/bidiFixer';
import { loadBuiltinPresets, validatePresetPlugin } from '../src/lib/pluginSchema';
import { SAMPLE_BROKEN_PDF_TEXT, SAMPLE_URDU_SRT } from '../src/lib/samples';
import { parseSubtitles, processSubtitles } from '../src/lib/subtitles';
import type { PresetPlugin } from '../src/lib/types';

const PLUGINS_DIR = resolve(__dirname, '..', 'plugins');

describe('community preset plugins', () => {
  it('contains exactly 5 valid JSON preset plugins with matching filenames and schema', () => {
    const files = readdirSync(PLUGINS_DIR)
      .filter((f) => f.endsWith('.json'))
      .sort();

    expect(files).toEqual([
      'arabic-to-urdu-strict.json',
      'capcut-mobile-rtl.json',
      'pdf-broken-urdu-repair.json',
      'premiere-pro-urdu-srt.json',
      'youtube-nastaliq-vtt.json',
    ]);

    for (const file of files) {
      const parsed = JSON.parse(readFileSync(join(PLUGINS_DIR, file), 'utf8')) as PresetPlugin;
      const result = validatePresetPlugin(parsed);
      expect(result.valid, `${file}: ${result.errors.join('; ')}`).toBe(true);
      expect(parsed.id).toBe(file.replace(/\.json$/, ''));
    }
  });

  it('loads all 5 presets through loadBuiltinPresets and executes each preset cleanly', () => {
    const presets = loadBuiltinPresets();
    expect(presets).toHaveLength(5);

    const sampleCues = parseSubtitles(SAMPLE_URDU_SRT);

    for (const preset of presets) {
      if (preset.targetTool === 'pdf-repair') {
        const res = repairReversedRtlText(SAMPLE_BROKEN_PDF_TEXT, preset.pdfDefaults);
        expect(res.text).toContain('پاکستان');
        expect(res.text).toContain('Report 2026');
      } else {
        const res = processSubtitles(sampleCues, {
          unicode: preset.unicode as never,
          bidi: preset.bidi as never,
          wrapLines: preset.subtitleDefaults?.wrapLines ?? false,
          maxCharsPerLine: preset.subtitleDefaults?.maxCharsPerLine ?? 42,
          maxLines: preset.subtitleDefaults?.maxLines ?? 2,
          maxCps: preset.subtitleDefaults?.maxCps ?? 20,
        });
        expect(res.cues).toHaveLength(5);
        expect(res.totalUnicodeChanges).toBeGreaterThan(0);
      }
    }
  });

  it('rejects malformed plugin schemas accurately', () => {
    const invalid = validatePresetPlugin({
      id: 'Invalid ID With Spaces',
      name: 'X',
      version: 'bad',
      targetTool: 'unknown',
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.length).toBeGreaterThanOrEqual(4);
  });
});
