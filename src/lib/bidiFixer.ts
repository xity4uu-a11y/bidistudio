import type {
  BidiFixOptions,
  BidiFixResult,
  BidiLineReport,
  EmbeddedLtrRun,
  LineDirection,
  PdfRepairOptions,
  PdfRepairResult,
} from './types';
import {
  DEFAULT_UNICODE_OPTIONS,
  normalizePresentationForms,
  normalizeUnicodeText,
} from './unicodeNormalizer';

export const BIDI = {
  LRM: '\u200E',
  RLM: '\u200F',
  ALM: '\u061C',
  LRE: '\u202A',
  RLE: '\u202B',
  PDF: '\u202C',
  LRO: '\u202D',
  RLO: '\u202E',
  LRI: '\u2066',
  RLI: '\u2067',
  FSI: '\u2068',
  PDI: '\u2069',
} as const;

export const DEFAULT_BIDI_OPTIONS: BidiFixOptions = {
  mode: 'isolates',
  legacyStyle: 'rle-rlm',
  isolateEmbeddedLtr: true,
  anchorTrailingPunctuation: true,
  forceRtlOnNeutral: false,
};

const BIDI_CONTROL_RE = /[\u200E\u200F\u061C\u202A-\u202E\u2066-\u2069]/g;
const STRONG_RTL_CHAR_RE =
  /[\u0590-\u05FF\u0621-\u064A\u066E-\u06D5\u06EE-\u06EF\u06FA-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFC]/;
const STRONG_LTR_CHAR_RE = /[A-Za-z\u00C0-\u024F]/;
const TRAILING_PUNCT_RE = /([.!?؟۔,،;:…]+["'»)\]]*)$/;
const PRESENTATION_FORM_RE = /[\uFB50-\uFDFF\uFE70-\uFEFC]/;

export function stripBidiControls(text: string): string {
  return text.replace(BIDI_CONTROL_RE, '');
}

export function detectLineDirection(line: string, forceRtlOnNeutral = false): LineDirection {
  const clean = stripBidiControls(line);
  let rtlCount = 0;
  let ltrCount = 0;
  let firstStrong: LineDirection | null = null;

  for (const ch of clean) {
    if (STRONG_RTL_CHAR_RE.test(ch)) {
      rtlCount += 1;
      if (!firstStrong) firstStrong = 'rtl';
    } else if (STRONG_LTR_CHAR_RE.test(ch)) {
      ltrCount += 1;
      if (!firstStrong) firstStrong = 'ltr';
    }
  }

  if (rtlCount === 0 && ltrCount === 0) {
    return forceRtlOnNeutral ? 'rtl' : 'neutral';
  }
  if (rtlCount > 0 && ltrCount === 0) {
    return 'rtl';
  }
  if (ltrCount > 0 && rtlCount === 0) {
    return 'ltr';
  }

  // Bilingual line (e.g. "Premiere Pro میں اردو سب ٹائٹلز ٹھیک کریں"):
  // If first strong is RTL, it is RTL. If first strong is LTR, check if RTL dominates
  // or forms at least 35% of strong letters (typical Urdu sentence starting with an English brand/app name).
  if (firstStrong === 'rtl') {
    return 'rtl';
  }
  const rtlRatio = rtlCount / (rtlCount + ltrCount);
  return rtlRatio >= 0.35 ? 'rtl' : 'ltr';
}

interface RawSpan {
  start: number;
  end: number;
  kind: EmbeddedLtrRun['kind'];
}

const LTR_TOKEN_PATTERNS: Array<{ kind: EmbeddedLtrRun['kind']; regex: RegExp }> = [
  { kind: 'url', regex: /https?:\/\/[^\s\u0600-\u06FF\u0750-\u077F]+|www\.[^\s\u0600-\u06FF\u0750-\u077F]+/g },
  { kind: 'handle', regex: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|[@#][A-Za-z0-9_.-]+/g },
  {
    kind: 'currency',
    regex:
      /(?:[$€£¥₹]|(?:USD|PKR|EUR|GBP|AED|SAR|INR|Rs\.?)\s?)\d[\d,]*(?:\.\d+)?|\d[\d,]*(?:\.\d+)?\s?(?:USD|PKR|EUR|GBP|AED|SAR|%)/g,
  },
  { kind: 'timestamp', regex: /\b\d{1,2}:\d{2}(?::\d{2}(?:[.,]\d{1,3})?)?\b/g },
  { kind: 'phone', regex: /\+\d{1,3}(?:[\s-]?\d{2,4}){2,4}\b/g },
  {
    kind: 'latin',
    regex: /\.?[A-Za-z][A-Za-z0-9_./+-]*(?:[A-Za-z0-9+#])?/g,
  },
  { kind: 'number', regex: /[+-]?\d[\d,.:/-]*\d|\d+/g },
];

const CONNECTOR_BETWEEN_LTR_RE = /^[ \t/\-+&:,()]+$/;

function trimTrailingSentencePunct(
  text: string,
  start: number,
  end: number,
  kind: EmbeddedLtrRun['kind'],
): { start: number; end: number } {
  if (kind === 'url') {
    while (end > start && /[.,;:!?)]/.test(text[end - 1])) {
      end -= 1;
    }
    return { start, end };
  }
  while (end > start && /[\s.,;:!?،؛؟۔]/.test(text[end - 1])) {
    // Preserve trailing dot only for known currency abbreviation like "Rs."
    if (text[end - 1] === '.' && text.slice(start, end).endsWith('Rs.')) {
      break;
    }
    end -= 1;
  }
  return { start, end };
}

export function detectEmbeddedLtrRuns(line: string): EmbeddedLtrRun[] {
  const clean = stripBidiControls(line);
  const rawSpans: RawSpan[] = [];

  for (const { kind, regex } of LTR_TOKEN_PATTERNS) {
    regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(clean)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const trimmed = trimTrailingSentencePunct(clean, start, end, kind);
      if (trimmed.end > trimmed.start) {
        rawSpans.push({ start: trimmed.start, end: trimmed.end, kind });
      }
    }
  }

  if (rawSpans.length === 0) {
    return [];
  }

  // Sort by start offset, preferring longer spans on tie
  rawSpans.sort((a, b) => a.start - b.start || b.end - a.end);

  // Deduplicate overlapping spans (keep highest-priority / earliest longest span)
  const nonOverlapping: RawSpan[] = [];
  for (const span of rawSpans) {
    const prev = nonOverlapping[nonOverlapping.length - 1];
    if (!prev || span.start >= prev.end) {
      nonOverlapping.push(span);
    } else if (span.end > prev.end) {
      prev.end = span.end;
    }
  }

  // Merge adjacent LTR spans connected only by horizontal whitespace or neutral connectors
  // so multi-word English phrases ("Premiere Pro 2026") stay in true LTR order inside RTL text.
  const merged: RawSpan[] = [];
  for (const span of nonOverlapping) {
    const prev = merged[merged.length - 1];
    if (!prev) {
      merged.push({ ...span });
      continue;
    }
    const between = clean.slice(prev.end, span.start);
    if (between.length > 0 && CONNECTOR_BETWEEN_LTR_RE.test(between) && !/[,;:]\s*$/.test(between.trim())) {
      prev.end = span.end;
      if (prev.kind === 'number' && span.kind !== 'number') {
        prev.kind = span.kind;
      }
    } else if (between.length === 0) {
      prev.end = span.end;
    } else {
      merged.push({ ...span });
    }
  }

  return merged.map((span) => {
    const trimmed = trimTrailingSentencePunct(clean, span.start, span.end, span.kind);
    return {
      start: trimmed.start,
      end: trimmed.end,
      text: clean.slice(trimmed.start, trimmed.end),
      kind: span.kind,
    };
  });
}

function wrapEmbeddedLtrRuns(
  line: string,
  runs: EmbeddedLtrRun[],
  mode: Exclude<BidiFixOptions['mode'], 'strip'>,
  legacyStyle: 'rle-rlm' | 'rlm-only',
): string {
  if (runs.length === 0) {
    return line;
  }

  let cursor = 0;
  let out = '';

  for (const run of runs) {
    out += line.slice(cursor, run.start);
    if (mode === 'isolates') {
      out += `${BIDI.LRI}${run.text}${BIDI.PDI}`;
    } else if (legacyStyle === 'rle-rlm') {
      out += `${BIDI.LRE}${BIDI.LRM}${run.text}${BIDI.LRM}${BIDI.PDF}`;
    } else {
      out += `${BIDI.LRM}${run.text}${BIDI.LRM}`;
    }
    cursor = run.end;
  }

  out += line.slice(cursor);
  return out;
}

function processSingleLineBidi(
  rawLine: string,
  lineIndex: number,
  options: BidiFixOptions,
): { text: string; report: BidiLineReport } {
  const clean = stripBidiControls(rawLine);

  if (options.mode === 'strip') {
    const direction = detectLineDirection(clean, options.forceRtlOnNeutral);
    return {
      text: clean,
      report: {
        lineIndex,
        direction,
        embeddedLtrRuns: direction === 'rtl' ? detectEmbeddedLtrRuns(clean) : [],
        trailingPunctuationAnchored: false,
      },
    };
  }

  if (clean.trim().length === 0) {
    return {
      text: clean,
      report: {
        lineIndex,
        direction: 'neutral',
        embeddedLtrRuns: [],
        trailingPunctuationAnchored: false,
      },
    };
  }

  const direction = detectLineDirection(clean, options.forceRtlOnNeutral);
  if (direction !== 'rtl') {
    return {
      text: clean,
      report: {
        lineIndex,
        direction,
        embeddedLtrRuns: [],
        trailingPunctuationAnchored: false,
      },
    };
  }

  const legacyStyle = options.legacyStyle ?? 'rle-rlm';
  const embeddedRuns = options.isolateEmbeddedLtr ? detectEmbeddedLtrRuns(clean) : [];
  let body = options.isolateEmbeddedLtr
    ? wrapEmbeddedLtrRuns(clean, embeddedRuns, options.mode, legacyStyle)
    : clean;

  let trailingPunctuationAnchored = false;
  if (options.anchorTrailingPunctuation && TRAILING_PUNCT_RE.test(clean)) {
    body = `${body}${BIDI.RLM}`;
    trailingPunctuationAnchored = true;
  }

  let wrapped: string;
  if (options.mode === 'isolates') {
    wrapped = `${BIDI.RLI}${body}${BIDI.PDI}`;
  } else if (legacyStyle === 'rle-rlm') {
    wrapped = `${BIDI.RLE}${BIDI.RLM}${body}${BIDI.PDF}`;
  } else {
    wrapped = `${BIDI.RLM}${body}${trailingPunctuationAnchored ? '' : BIDI.RLM}`;
  }

  return {
    text: wrapped,
    report: {
      lineIndex,
      direction,
      embeddedLtrRuns: embeddedRuns,
      trailingPunctuationAnchored,
    },
  };
}

export function fixBidiText(
  input: string,
  partialOptions?: Partial<BidiFixOptions>,
): BidiFixResult {
  const options: BidiFixOptions = {
    ...DEFAULT_BIDI_OPTIONS,
    ...partialOptions,
  };

  const lines = input.split('\n');
  const reports: BidiLineReport[] = [];
  let rtlLines = 0;
  let ltrLines = 0;
  let embeddedLtrCount = 0;
  let anchoredPunctuationCount = 0;

  const processedLines = lines.map((line, idx) => {
    const { text, report } = processSingleLineBidi(line, idx, options);
    reports.push(report);
    if (report.direction === 'rtl') rtlLines += 1;
    if (report.direction === 'ltr') ltrLines += 1;
    embeddedLtrCount += report.embeddedLtrRuns.length;
    if (report.trailingPunctuationAnchored) anchoredPunctuationCount += 1;
    return text;
  });

  return {
    text: processedLines.join('\n'),
    rtlLines,
    ltrLines,
    embeddedLtrCount,
    anchoredPunctuationCount,
    lines: reports,
  };
}

// ---------------------------------------------------------------------------
// Broken PDF Reversed RTL Copy-Paste Repair Engine
// ---------------------------------------------------------------------------

const BRACKET_MIRROR_MAP: Record<string, string> = {
  '(': ')',
  ')': '(',
  '[': ']',
  ']': '[',
  '{': '}',
  '}': '{',
  '«': '»',
  '»': '«',
  '<': '>',
  '>': '<',
};

const COMMON_REVERSED_RTL_WORDS = new Set([
  'ںیم', // میں
  'ےہ', // ہے
  'ںیہ', // ہیں
  'ےک', // کے
  'یک', // کی
  'اک', // کا
  'روا', // اور
  'ےس', // سے
  'وک', // کو
  'رپ', // پر
  'ںیہن', // نہیں
  'یہن', // نہی
  'ناتسکاپ', // پاکستان
  'ودرا', // اردو
  'یبرع', // عربی
  'یسراف', // فارسی
  'اھت', // تھا
  'یھت', // تھی
  'ےھت', // تھے
  'اگ', // گا
  'یگ', // گی
  'ےگ', // گے
  'ہی', // یہ
  'ہو', // وہ
  'مھ', // ہم
  'مہ', // ہم
  'پآ', // آپ
  'تہب', // بہت
  'اکچ', // چکا
  'یف', // في
  'نم', // من
  'یلع', // على
  'یلا', // إلى
  'اذه', // هذا
  'يتلا', // التي
]);

const COMMON_LOGICAL_RTL_WORDS = new Set([
  'میں',
  'ہے',
  'ہیں',
  'کے',
  'کی',
  'کا',
  'اور',
  'سے',
  'کو',
  'پر',
  'نہیں',
  'پاکستان',
  'اردو',
  'عربی',
  'فارسی',
  'تھا',
  'تھی',
  'تھے',
  'یہ',
  'وہ',
  'ہم',
  'آپ',
  'بہت',
  'فی',
  'في',
  'من',
  'علی',
  'على',
  'إلى',
  'هذا',
  'التي',
]);

const FINAL_ONLY_PREFIX_RE = /^[ںے۔؟،ة]/;
const GRAPHEME_CLUSTER_RE = /\P{M}\p{M}*/gu;

function splitGraphemeClusters(input: string): string[] {
  return input.match(GRAPHEME_CLUSTER_RE) ?? Array.from(input);
}

function mirrorBracketCluster(cluster: string): string {
  return BRACKET_MIRROR_MAP[cluster] ?? cluster;
}

function reverseClusters(input: string, mirrorBrackets: boolean): string {
  const clusters = splitGraphemeClusters(input).reverse();
  if (!mirrorBrackets) {
    return clusters.join('');
  }
  return clusters.map(mirrorBracketCluster).join('');
}

export function detectPdfReversalMode(text: string): {
  mode: 'visual-chars' | 'word-order' | 'logical-ok';
  confidence: number;
} {
  const hasPresentationForms = PRESENTATION_FORM_RE.test(text);
  const baseText = normalizePresentationForms(stripBidiControls(text)).text;
  const words = baseText
    .split(/\s+/)
    .map((w) => w.replace(/^[.,!?؟۔،؛:"'()[\]{}«»]+|[.,!?؟۔،؛:"'()[\]{}«»]+$/g, ''))
    .filter((w) => STRONG_RTL_CHAR_RE.test(w));

  if (words.length === 0) {
    return { mode: 'logical-ok', confidence: 0.5 };
  }

  let reversedScore = hasPresentationForms ? 2.5 : 0;
  let logicalScore = 0;
  let finalOnlyStartHits = 0;

  for (const word of words) {
    // Normalize Arabic lookalikes only for scoring lookup
    const normWord = word.replace(/\u0643/g, '\u06A9').replace(/[\u064A\u0649]/g, '\u06CC');
    if (COMMON_REVERSED_RTL_WORDS.has(normWord)) {
      reversedScore += 2.0;
    }
    if (COMMON_LOGICAL_RTL_WORDS.has(normWord)) {
      logicalScore += 2.0;
    }
    if (FINAL_ONLY_PREFIX_RE.test(normWord)) {
      finalOnlyStartHits += 1;
      reversedScore += 1.5;
    }
  }

  // Check if lines start with sentence-ending punctuation like "۔" or "؟"
  const lines = baseText.split('\n').filter((l) => l.trim().length > 0);
  let leadingSentencePunct = 0;
  for (const line of lines) {
    if (/^\s*[۔؟!.]/.test(line)) {
      leadingSentencePunct += 1;
    }
  }

  if (reversedScore > logicalScore && (reversedScore >= 2 || finalOnlyStartHits > 0)) {
    const confidence = Math.min(0.99, 0.6 + (reversedScore - logicalScore) / (words.length * 2 + 4));
    return { mode: 'visual-chars', confidence: Number(confidence.toFixed(2)) };
  }

  if (leadingSentencePunct > 0 && logicalScore >= reversedScore) {
    return { mode: 'word-order', confidence: 0.78 };
  }

  return { mode: 'logical-ok', confidence: 0.85 };
}

function repairLineVisualChars(line: string, keepLtrRunsForward: boolean): { text: string; ltrCount: number } {
  if (!STRONG_RTL_CHAR_RE.test(line)) {
    return { text: line, ltrCount: 0 };
  }

  if (!keepLtrRunsForward) {
    return { text: reverseClusters(line, true), ltrCount: 0 };
  }

  // Segment the visual line into RTL/neutral segments and intact LTR runs (URLs, currencies,
  // phone numbers, English phrases, timestamps). Reversing segment order and reversing only
  // the RTL/neutral segments preserves exact LTR token syntax like "$50", "+92-300-1234567",
  // "https://example.com", and "Premiere Pro 2026".
  const runs = detectEmbeddedLtrRuns(line);
  if (runs.length === 0) {
    return { text: reverseClusters(line, true), ltrCount: 0 };
  }

  const segments: Array<{ text: string; isLtr: boolean }> = [];
  let cursor = 0;

  for (const run of runs) {
    if (run.start > cursor) {
      segments.push({ text: line.slice(cursor, run.start), isLtr: false });
    }
    segments.push({ text: run.text, isLtr: true });
    cursor = run.end;
  }

  if (cursor < line.length) {
    segments.push({ text: line.slice(cursor), isLtr: false });
  }

  const rebuilt = segments
    .reverse()
    .map((seg) => (seg.isLtr ? seg.text : reverseClusters(seg.text, true)))
    .join('');

  return { text: rebuilt, ltrCount: runs.length };
}

function repairLineWordOrder(line: string, keepLtrRunsForward: boolean): { text: string; ltrCount: number } {
  if (!STRONG_RTL_CHAR_RE.test(line)) {
    return { text: line, ltrCount: 0 };
  }

  const tokens = line.trim().split(/\s+/);
  const grouped: Array<{ text: string; isLtr: boolean }> = [];
  let ltrCount = 0;

  for (const token of tokens) {
    const isPureLtr = !STRONG_RTL_CHAR_RE.test(token) && /[A-Za-z0-9]/.test(token);
    const prev = grouped[grouped.length - 1];
    if (keepLtrRunsForward && isPureLtr && prev && prev.isLtr) {
      prev.text = `${prev.text} ${token}`;
    } else {
      grouped.push({ text: token, isLtr: isPureLtr });
      if (isPureLtr) ltrCount += 1;
    }
  }

  const reversedWords = grouped
    .reverse()
    .map((item) => item.text)
    .join(' ');

  return { text: reversedWords, ltrCount };
}

export const DEFAULT_PDF_REPAIR_OPTIONS: PdfRepairOptions = {
  mode: 'auto',
  keepLtrRunsForward: true,
  normalizeUnicode: true,
  applyBidi: 'none',
  reverseLineOrder: false,
};

export function repairReversedRtlText(
  input: string,
  partialOptions?: Partial<PdfRepairOptions>,
): PdfRepairResult {
  const options: PdfRepairOptions = {
    ...DEFAULT_PDF_REPAIR_OPTIONS,
    ...partialOptions,
  };

  const cleaned = stripBidiControls(input);
  const detection = detectPdfReversalMode(cleaned);

  // Decompose Arabic Presentation Forms first so reversal operates on base characters
  const pfResult = normalizePresentationForms(cleaned);
  const workingText = pfResult.text;

  const effectiveMode =
    options.mode === 'auto'
      ? detection.mode === 'logical-ok'
        ? 'visual-chars'
        : detection.mode
      : options.mode;

  let lines = workingText.split('\n');
  if (options.reverseLineOrder) {
    lines = lines.reverse();
  }

  let ltrRunsPreserved = 0;
  const repairedLines = lines.map((line) => {
    if (line.trim().length === 0) {
      return line;
    }
    if (effectiveMode === 'word-order') {
      const res = repairLineWordOrder(line, options.keepLtrRunsForward);
      ltrRunsPreserved += res.ltrCount;
      return res.text;
    }
    const res = repairLineVisualChars(line, options.keepLtrRunsForward);
    ltrRunsPreserved += res.ltrCount;
    return res.text;
  });

  let output = repairedLines.join('\n');
  let unicodeChanges = pfResult.count;

  if (options.normalizeUnicode) {
    const norm = normalizeUnicodeText(output, {
      ...DEFAULT_UNICODE_OPTIONS,
      fixPresentationForms: false,
    });
    output = norm.text;
    unicodeChanges += norm.audit.totalChanges;
  }

  if (options.applyBidi && options.applyBidi !== 'none') {
    output = fixBidiText(output, {
      ...DEFAULT_BIDI_OPTIONS,
      mode: options.applyBidi,
    }).text;
  }

  return {
    text: output,
    detectedMode: detection.mode,
    confidence: detection.confidence,
    presentationFormsFixed: pfResult.count,
    unicodeChanges,
    ltrRunsPreserved,
    linesProcessed: lines.length,
  };
}
