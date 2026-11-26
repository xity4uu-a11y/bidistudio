import { DEFAULT_BIDI_OPTIONS, fixBidiText, stripBidiControls } from './bidiFixer';
import type {
  AssExportOptions,
  CueMetrics,
  CueWarning,
  ProcessedCueDiff,
  SubtitleCue,
  SubtitleFormat,
  SubtitleProcessOptions,
  SubtitleProcessResult,
  UnicodeRuleChange,
} from './types';
import { DEFAULT_UNICODE_OPTIONS, normalizeUnicodeText } from './unicodeNormalizer';

export const DEFAULT_SUBTITLE_PROCESS_OPTIONS: SubtitleProcessOptions = {
  unicode: DEFAULT_UNICODE_OPTIONS,
  bidi: DEFAULT_BIDI_OPTIONS,
  timeShiftMs: 0,
  wrapLines: false,
  maxCharsPerLine: 42,
  maxLines: 2,
  maxCps: 20,
};

const INVISIBLE_MEASUREMENT_RE = /[\u200B-\u200F\u061C\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;

export function visibleLength(text: string): number {
  return Array.from(text.replace(INVISIBLE_MEASUREMENT_RE, '')).length;
}

export function detectSubtitleFormat(content: string, filename?: string): SubtitleFormat {
  const lowerName = (filename ?? '').toLowerCase();
  if (lowerName.endsWith('.vtt')) return 'vtt';
  if (lowerName.endsWith('.ass') || lowerName.endsWith('.ssa')) return 'ass';
  if (lowerName.endsWith('.srt')) return 'srt';

  const trimmed = content.replace(/^\uFEFF/, '').trimStart();
  if (/^WEBVTT\b/i.test(trimmed)) return 'vtt';
  if (/^\[Script Info\]/im.test(trimmed) || /^Dialogue:/im.test(trimmed)) return 'ass';
  return 'srt';
}

export function parseTimecodeToMs(raw: string): number {
  const cleaned = raw.trim();
  // ASS format: H:MM:SS.cc (centiseconds)
  const assMatch = cleaned.match(/^(\d+):(\d{2}):(\d{2})\.(\d{2})$/);
  if (assMatch) {
    const h = Number(assMatch[1]);
    const m = Number(assMatch[2]);
    const s = Number(assMatch[3]);
    const cs = Number(assMatch[4]);
    return ((h * 3600 + m * 60 + s) * 1000) + cs * 10;
  }

  // SRT / VTT HH:MM:SS,mmm or HH:MM:SS.mmm
  const fullMatch = cleaned.match(/^(\d{1,3}):(\d{2}):(\d{2})[.,](\d{1,3})$/);
  if (fullMatch) {
    const h = Number(fullMatch[1]);
    const m = Number(fullMatch[2]);
    const s = Number(fullMatch[3]);
    const ms = Number(fullMatch[4].padEnd(3, '0'));
    return (h * 3600 + m * 60 + s) * 1000 + ms;
  }

  // VTT short MM:SS.mmm
  const shortMatch = cleaned.match(/^(\d{1,2}):(\d{2})[.,](\d{1,3})$/);
  if (shortMatch) {
    const m = Number(shortMatch[1]);
    const s = Number(shortMatch[2]);
    const ms = Number(shortMatch[3].padEnd(3, '0'));
    return (m * 60 + s) * 1000 + ms;
  }

  return 0;
}

export function formatSrtTimecode(ms: number): string {
  const clamped = Math.max(0, Math.round(ms));
  const hours = Math.floor(clamped / 3_600_000);
  const minutes = Math.floor((clamped % 3_600_000) / 60_000);
  const seconds = Math.floor((clamped % 60_000) / 1000);
  const millis = clamped % 1000;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')},${String(millis).padStart(3, '0')}`;
}

export function formatVttTimecode(ms: number): string {
  return formatSrtTimecode(ms).replace(',', '.');
}

export function formatAssTimecode(ms: number): string {
  const clamped = Math.max(0, Math.round(ms));
  const totalCs = Math.round(clamped / 10);
  const hours = Math.floor(totalCs / 360_000);
  const minutes = Math.floor((totalCs % 360_000) / 6000);
  const seconds = Math.floor((totalCs % 6000) / 100);
  const cs = totalCs % 100;
  return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

const TIMING_LINE_RE =
  /^(\d{1,3}:\d{2}(?::\d{2})?[.,]\d{1,3})\s*-->\s*(\d{1,3}:\d{2}(?::\d{2})?[.,]\d{1,3})(?:\s+(.*))?$/;

export function parseSrt(content: string): SubtitleCue[] {
  const normalized = content.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  if (!normalized) return [];

  const blocks = normalized.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trimEnd());
    let timingIdx = -1;
    let match: RegExpMatchArray | null = null;

    for (let i = 0; i < Math.min(lines.length, 3); i += 1) {
      const m = lines[i].trim().match(TIMING_LINE_RE);
      if (m) {
        timingIdx = i;
        match = m;
        break;
      }
    }

    if (timingIdx === -1 || !match) continue;

    const text = lines.slice(timingIdx + 1).join('\n').trim();
    cues.push({
      index: cues.length + 1,
      startMs: parseTimecodeToMs(match[1]),
      endMs: parseTimecodeToMs(match[2]),
      text,
      settings: match[3]?.trim() || undefined,
    });
  }

  return cues;
}

export function parseVtt(content: string): SubtitleCue[] {
  const normalized = content.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  if (!normalized) return [];

  const blocks = normalized.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];

  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;
    if (/^WEBVTT\b/i.test(trimmed)) continue;
    if (/^(NOTE|STYLE|REGION)\b/i.test(trimmed)) continue;

    const lines = trimmed.split('\n');
    let timingIdx = -1;
    let match: RegExpMatchArray | null = null;

    for (let i = 0; i < Math.min(lines.length, 2); i += 1) {
      const m = lines[i].trim().match(TIMING_LINE_RE);
      if (m) {
        timingIdx = i;
        match = m;
        break;
      }
    }

    if (timingIdx === -1 || !match) continue;

    const text = lines.slice(timingIdx + 1).join('\n').trim();
    cues.push({
      index: cues.length + 1,
      startMs: parseTimecodeToMs(match[1]),
      endMs: parseTimecodeToMs(match[2]),
      text,
      settings: match[3]?.trim() || undefined,
    });
  }

  return cues;
}

export function parseAss(content: string): SubtitleCue[] {
  const normalized = content.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');
  const cues: SubtitleCue[] = [];

  let inEvents = false;
  let fieldOrder: string[] = [
    'Layer',
    'Start',
    'End',
    'Style',
    'Name',
    'MarginL',
    'MarginR',
    'MarginV',
    'Effect',
    'Text',
  ];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith(';')) continue;

    if (line.startsWith('[') && line.endsWith(']')) {
      inEvents = line.toLowerCase() === '[events]';
      continue;
    }

    if (!inEvents) continue;

    if (/^Format:/i.test(line)) {
      fieldOrder = line
        .slice('Format:'.length)
        .split(',')
        .map((f) => f.trim());
      continue;
    }

    if (/^Dialogue:/i.test(line)) {
      const payload = line.slice('Dialogue:'.length).trimStart();
      const parts: string[] = [];
      let remainder = payload;

      for (let i = 0; i < fieldOrder.length - 1; i += 1) {
        const commaIdx = remainder.indexOf(',');
        if (commaIdx === -1) break;
        parts.push(remainder.slice(0, commaIdx).trim());
        remainder = remainder.slice(commaIdx + 1);
      }
      parts.push(remainder);

      const startIdx = fieldOrder.findIndex((f) => f.toLowerCase() === 'start');
      const endIdx = fieldOrder.findIndex((f) => f.toLowerCase() === 'end');
      const styleIdx = fieldOrder.findIndex((f) => f.toLowerCase() === 'style');
      const textIdx = fieldOrder.findIndex((f) => f.toLowerCase() === 'text');

      if (startIdx === -1 || endIdx === -1 || textIdx === -1) continue;

      const rawText = parts[textIdx] ?? '';
      // Strip ASS override tags like {\an2} while preserving line breaks (\N or \n)
      const text = rawText
        .replace(/\\N|\\n/g, '\n')
        .replace(/\{[^}]*\}/g, '')
        .trim();

      cues.push({
        index: cues.length + 1,
        startMs: parseTimecodeToMs(parts[startIdx] ?? '0:00:00.00'),
        endMs: parseTimecodeToMs(parts[endIdx] ?? '0:00:00.00'),
        style: styleIdx !== -1 ? parts[styleIdx] : undefined,
        text,
      });
    }
  }

  return cues;
}

export function parseSubtitles(content: string, format?: SubtitleFormat): SubtitleCue[] {
  const detected = format ?? detectSubtitleFormat(content);
  if (detected === 'vtt') return parseVtt(content);
  if (detected === 'ass') return parseAss(content);
  return parseSrt(content);
}

export function shiftSubtitles(cues: SubtitleCue[], offsetMs: number): SubtitleCue[] {
  if (offsetMs === 0) {
    return cues.map((cue) => ({ ...cue }));
  }

  return cues.map((cue) => {
    const duration = Math.max(0, cue.endMs - cue.startMs);
    const shiftedStart = cue.startMs + offsetMs;
    if (shiftedStart < 0) {
      return {
        ...cue,
        startMs: 0,
        endMs: duration,
      };
    }
    return {
      ...cue,
      startMs: shiftedStart,
      endMs: Math.max(shiftedStart, cue.endMs + offsetMs),
    };
  });
}

export function wrapRtlText(text: string, maxCharsPerLine: number, maxLines = 2): string {
  const clean = stripBidiControls(text).replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
  if (!clean || maxCharsPerLine <= 0 || visibleLength(clean) <= maxCharsPerLine) {
    return clean;
  }

  const words = clean.split(' ');
  if (words.length <= 1) {
    return clean;
  }

  // Prefer a visually balanced 2-line split when the text fits cleanly in 2 lines
  if (maxLines >= 2 && visibleLength(clean) <= maxCharsPerLine * 2 + 4) {
    let bestSplitIdx = -1;
    let bestScore = Number.POSITIVE_INFINITY;

    for (let i = 1; i < words.length; i += 1) {
      const line1 = words.slice(0, i).join(' ');
      const line2 = words.slice(i).join(' ');
      const len1 = visibleLength(line1);
      const len2 = visibleLength(line2);

      const overflowPenalty =
        Math.max(0, len1 - maxCharsPerLine) * 10 + Math.max(0, len2 - maxCharsPerLine) * 10;
      const orphanPenalty = i === 1 || i === words.length - 1 ? 6 : 0;
      const balanceDiff = Math.abs(len1 - len2);
      const score = overflowPenalty + balanceDiff + orphanPenalty;

      if (score < bestScore) {
        bestScore = score;
        bestSplitIdx = i;
      }
    }

    if (bestSplitIdx !== -1) {
      const line1 = words.slice(0, bestSplitIdx).join(' ');
      const line2 = words.slice(bestSplitIdx).join(' ');
      if (visibleLength(line1) <= maxCharsPerLine + 2 && visibleLength(line2) <= maxCharsPerLine + 2) {
        return `${line1}\n${line2}`;
      }
    }
  }

  // Greedy multi-line wrap fallback for very long cues
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (!current || visibleLength(candidate) <= maxCharsPerLine) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) {
    lines.push(current);
  }

  return lines.join('\n');
}

export function analyzeCueMetrics(
  cue: SubtitleCue,
  options: { maxCharsPerLine: number; maxLines: number; maxCps: number },
  prevCue?: SubtitleCue,
): CueMetrics {
  const lines = cue.text.split('\n');
  const lineLengths = lines.map((l) => visibleLength(l));
  const maxLineLength = lineLengths.length > 0 ? Math.max(...lineLengths) : 0;
  const visibleChars = visibleLength(cue.text.replace(/\n/g, ' '));
  const durationSec = Math.max(0, (cue.endMs - cue.startMs) / 1000);
  const cps = durationSec > 0 ? Number((visibleChars / durationSec).toFixed(1)) : visibleChars;

  const warnings: CueWarning[] = [];

  if (cue.endMs <= cue.startMs) {
    warnings.push({
      code: 'invalid-timing',
      message: 'End timecode is less than or equal to start timecode.',
    });
  }

  if (prevCue && cue.startMs < prevCue.endMs) {
    warnings.push({
      code: 'overlap',
      message: `Overlaps cue #${prevCue.index} by ${prevCue.endMs - cue.startMs} ms.`,
    });
  }

  if (cps > options.maxCps) {
    warnings.push({
      code: 'high-cps',
      message: `Reading speed ${cps} CPS exceeds ${options.maxCps} CPS target.`,
    });
  }

  if (maxLineLength > options.maxCharsPerLine) {
    warnings.push({
      code: 'long-line',
      message: `Line length ${maxLineLength} chars exceeds ${options.maxCharsPerLine} char limit.`,
    });
  }

  if (lines.length > options.maxLines) {
    warnings.push({
      code: 'too-many-lines',
      message: `Cue has ${lines.length} lines (recommended max ${options.maxLines}).`,
    });
  }

  return {
    durationSec: Number(durationSec.toFixed(2)),
    visibleChars,
    cps,
    lineCount: lines.length,
    maxLineLength,
    warnings,
  };
}

export function processSubtitles(
  cues: SubtitleCue[],
  partialOptions?: Partial<SubtitleProcessOptions>,
): SubtitleProcessResult {
  const options: SubtitleProcessOptions = {
    ...DEFAULT_SUBTITLE_PROCESS_OPTIONS,
    ...partialOptions,
    unicode: {
      ...DEFAULT_UNICODE_OPTIONS,
      ...partialOptions?.unicode,
    },
    bidi: {
      ...DEFAULT_BIDI_OPTIONS,
      ...partialOptions?.bidi,
    },
  };

  const shifted = shiftSubtitles(cues, options.timeShiftMs);
  const ruleMap = new Map<string, UnicodeRuleChange>();
  let totalPreservedZwnj = 0;
  let totalEmbeddedLtrRuns = 0;
  let totalWarnings = 0;

  const processedCues: SubtitleCue[] = [];
  const diffs: ProcessedCueDiff[] = [];

  for (let i = 0; i < cues.length; i += 1) {
    const original = cues[i];
    const baseCue = shifted[i];

    // Step 1: Normalize Unicode codepoints on cue text
    const norm = normalizeUnicodeText(baseCue.text, options.unicode);
    totalPreservedZwnj += norm.audit.preservedZwnjCount;
    for (const rule of norm.audit.rules) {
      const existing = ruleMap.get(rule.ruleId);
      if (existing) {
        existing.count += rule.count;
      } else {
        ruleMap.set(rule.ruleId, { ...rule });
      }
    }

    // Step 2: Optional balanced line wrapping BEFORE applying per-line Bidi controls
    const wrappedText = options.wrapLines
      ? wrapRtlText(norm.text, options.maxCharsPerLine, options.maxLines)
      : norm.text;

    // Step 3: Apply Bidi controls per line
    const bidiResult = fixBidiText(wrappedText, options.bidi);
    totalEmbeddedLtrRuns += bidiResult.embeddedLtrCount;

    const processed: SubtitleCue = {
      ...baseCue,
      index: i + 1,
      text: bidiResult.text,
    };

    const prevProcessed = i > 0 ? processedCues[i - 1] : undefined;
    const metrics = analyzeCueMetrics(
      processed,
      {
        maxCharsPerLine: options.maxCharsPerLine,
        maxLines: options.maxLines,
        maxCps: options.maxCps,
      },
      prevProcessed,
    );
    totalWarnings += metrics.warnings.length;

    const changed =
      processed.text !== original.text ||
      processed.startMs !== original.startMs ||
      processed.endMs !== original.endMs;

    processedCues.push(processed);
    diffs.push({
      original,
      processed,
      metrics,
      unicodeChanges: norm.audit.totalChanges,
      embeddedLtrCount: bidiResult.embeddedLtrCount,
      changed,
    });
  }

  const aggregatedRules = Array.from(ruleMap.values());
  const totalUnicodeChanges = aggregatedRules.reduce((sum, r) => sum + r.count, 0);

  return {
    cues: processedCues,
    diffs,
    totalUnicodeChanges,
    totalEmbeddedLtrRuns,
    totalWarnings,
    audit: {
      totalChanges: totalUnicodeChanges,
      preservedZwnjCount: totalPreservedZwnj,
      rules: aggregatedRules,
    },
  };
}

export function exportSrt(cues: SubtitleCue[]): string {
  return cues
    .map((cue, idx) => {
      const start = formatSrtTimecode(cue.startMs);
      const end = formatSrtTimecode(cue.endMs);
      return `${idx + 1}\n${start} --> ${end}\n${cue.text}`;
    })
    .join('\n\n')
    .concat(cues.length > 0 ? '\n' : '');
}

export function exportVtt(cues: SubtitleCue[], note?: string): string {
  const header = ['WEBVTT'];
  if (note) {
    header.push('', `NOTE ${note}`);
  }
  const body = cues.map((cue) => {
    const start = formatVttTimecode(cue.startMs);
    const end = formatVttTimecode(cue.endMs);
    const settingsSuffix = cue.settings ? ` ${cue.settings}` : '';
    return `${start} --> ${end}${settingsSuffix}\n${cue.text}`;
  });

  if (body.length === 0) {
    return `${header.join('\n')}\n`;
  }
  return `${header.join('\n')}\n\n${body.join('\n\n')}\n`;
}

export function exportAss(cues: SubtitleCue[], options?: AssExportOptions): string {
  const title = options?.title ?? 'BidiStudio RTL Subtitles';
  const fontName = options?.fontName ?? 'Noto Naskh Arabic';
  const fontSize = options?.fontSize ?? 54;
  const playResX = options?.playResX ?? 1920;
  const playResY = options?.playResY ?? 1080;
  const alignment = options?.alignment ?? 2;
  const marginV = options?.marginV ?? 52;

  // Encoding 178 signals Arabic/Urdu RTL script codepage in libass/VSFilter/VLC
  const header = [
    '[Script Info]',
    `Title: ${title}`,
    'ScriptType: v4.00+',
    `PlayResX: ${playResX}`,
    `PlayResY: ${playResY}`,
    'WrapStyle: 0',
    'ScaledBorderAndShadow: yes',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: UrduRTL,${fontName},${fontSize},&H00FFFFFF,&H000000FF,&H00101010,&H80000000,0,0,0,0,100,100,0,0,1,2.2,1,${alignment},60,60,${marginV},178`,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ];

  const events = cues.map((cue) => {
    const start = formatAssTimecode(cue.startMs);
    const end = formatAssTimecode(cue.endMs);
    const style = cue.style || 'UrduRTL';
    const text = cue.text.replace(/\r?\n/g, '\\N');
    return `Dialogue: 0,${start},${end},${style},,0,0,0,,${text}`;
  });

  return `${header.join('\n')}\n${events.join('\n')}\n`;
}
