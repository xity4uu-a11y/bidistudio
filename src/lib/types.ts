export type DigitMode = 'keep' | 'to-ascii' | 'to-urdu' | 'to-arabic';

export type TehMarbutaMode = 'preserve' | 'heh-goal' | 'teh';

export type HehNormalizationMode = 'preserve' | 'urdu-heh-goal';

export interface UnicodeNormalizationOptions {
  fixArabicKaf: boolean;
  fixArabicYeh: boolean;
  fixAlefMaksura: boolean;
  fixPresentationForms: boolean;
  hehMode: HehNormalizationMode;
  tehMarbutaMode: TehMarbutaMode;
  preserveDoChashmiHe: boolean;
  stripZeroWidthJunk: boolean;
  preserveZwnj: boolean;
  normalizeUrduPunctuation: boolean;
  digits: DigitMode;
}

export interface UnicodeRuleChange {
  ruleId: string;
  label: string;
  fromCodepoint: string;
  toCodepoint: string;
  fromSample: string;
  toSample: string;
  count: number;
}

export interface UnicodeAuditReport {
  totalChanges: number;
  preservedZwnjCount: number;
  rules: UnicodeRuleChange[];
}

export interface UnicodeNormalizationResult {
  text: string;
  audit: UnicodeAuditReport;
}

export type CodepointCategory =
  | 'rtl-letter'
  | 'arabic-lookalike'
  | 'presentation-form'
  | 'bidi-control'
  | 'zero-width'
  | 'diacritic'
  | 'digit'
  | 'punctuation'
  | 'ltr'
  | 'whitespace'
  | 'other';

export interface InspectedCodepoint {
  index: number;
  char: string;
  codepoint: string;
  hex: number;
  name: string;
  category: CodepointCategory;
  badge: string | null;
  issue: string | null;
  suggestedCodepoint: string | null;
  suggestedChar: string | null;
}

export type BidiMode = 'isolates' | 'rlm-legacy' | 'strip';

export type LegacyBidiStyle = 'rle-rlm' | 'rlm-only';

export type LineDirection = 'rtl' | 'ltr' | 'neutral';

export interface BidiFixOptions {
  mode: BidiMode;
  legacyStyle?: LegacyBidiStyle;
  isolateEmbeddedLtr: boolean;
  anchorTrailingPunctuation: boolean;
  forceRtlOnNeutral?: boolean;
}

export interface EmbeddedLtrRun {
  start: number;
  end: number;
  text: string;
  kind: 'url' | 'handle' | 'currency' | 'timestamp' | 'phone' | 'number' | 'latin';
}

export interface BidiLineReport {
  lineIndex: number;
  direction: LineDirection;
  embeddedLtrRuns: EmbeddedLtrRun[];
  trailingPunctuationAnchored: boolean;
}

export interface BidiFixResult {
  text: string;
  rtlLines: number;
  ltrLines: number;
  embeddedLtrCount: number;
  anchoredPunctuationCount: number;
  lines: BidiLineReport[];
}

export type PdfRepairMode = 'auto' | 'visual-chars' | 'word-order';

export interface PdfRepairOptions {
  mode: PdfRepairMode;
  keepLtrRunsForward: boolean;
  normalizeUnicode: boolean;
  applyBidi?: BidiMode | 'none';
  reverseLineOrder?: boolean;
}

export interface PdfRepairResult {
  text: string;
  detectedMode: 'visual-chars' | 'word-order' | 'logical-ok';
  confidence: number;
  presentationFormsFixed: number;
  unicodeChanges: number;
  ltrRunsPreserved: number;
  linesProcessed: number;
}

export type SubtitleFormat = 'srt' | 'vtt' | 'ass';

export interface SubtitleCue {
  index: number;
  startMs: number;
  endMs: number;
  text: string;
  style?: string;
  settings?: string;
}

export interface CueWarning {
  code: 'high-cps' | 'long-line' | 'too-many-lines' | 'invalid-timing' | 'overlap';
  message: string;
}

export interface CueMetrics {
  durationSec: number;
  visibleChars: number;
  cps: number;
  lineCount: number;
  maxLineLength: number;
  warnings: CueWarning[];
}

export interface ProcessedCueDiff {
  original: SubtitleCue;
  processed: SubtitleCue;
  metrics: CueMetrics;
  unicodeChanges: number;
  embeddedLtrCount: number;
  changed: boolean;
}

export interface SubtitleProcessOptions {
  unicode: UnicodeNormalizationOptions;
  bidi: BidiFixOptions;
  timeShiftMs: number;
  wrapLines: boolean;
  maxCharsPerLine: number;
  maxLines: number;
  maxCps: number;
}

export interface SubtitleProcessResult {
  cues: SubtitleCue[];
  diffs: ProcessedCueDiff[];
  totalUnicodeChanges: number;
  totalEmbeddedLtrRuns: number;
  totalWarnings: number;
  audit: UnicodeAuditReport;
}

export interface AssExportOptions {
  title?: string;
  fontName?: string;
  fontSize?: number;
  playResX?: number;
  playResY?: number;
  alignment?: number;
  marginV?: number;
}

export interface TransliterationToken {
  source: string;
  output: string;
  method: 'dictionary' | 'phonetic-rule' | 'preserved-ltr' | 'punctuation' | 'whitespace';
}

export interface RomanUrduOptions {
  convertPunctuation: boolean;
  applyBidiIsolates: boolean;
}

export interface RomanUrduResult {
  text: string;
  tokens: TransliterationToken[];
  dictionaryHits: number;
  ruleHits: number;
  preservedTokens: number;
}

export type PluginTargetTool = 'subtitles' | 'pdf-repair' | 'unicode';

export interface PresetPlugin {
  id: string;
  name: string;
  nameUr: string;
  version: string;
  targetTool: PluginTargetTool;
  targetApp: string;
  description: string;
  descriptionUr: string;
  exportFormat?: SubtitleFormat;
  unicode: Partial<UnicodeNormalizationOptions>;
  bidi: Partial<BidiFixOptions>;
  subtitleDefaults?: {
    maxCharsPerLine: number;
    maxLines: number;
    maxCps: number;
    wrapLines: boolean;
    assFontName?: string;
  };
  pdfDefaults?: {
    mode: PdfRepairMode;
    keepLtrRunsForward: boolean;
    normalizeUnicode: boolean;
  };
}
