export type UiLocale = 'en' | 'ur';

export interface UiStrings {
  appName: string;
  tagline: string;
  offlineBadge: string;
  themeLight: string;
  themeDark: string;
  langSwitchLabel: string;
  presetsLabel: string;
  presetNone: string;
  tabs: {
    subtitles: string;
    pdfRepair: string;
    romanUrdu: string;
    inspector: string;
  };
  subtitles: {
    title: string;
    subtitle: string;
    uploadFile: string;
    loadSample: string;
    clear: string;
    sourceInputLabel: string;
    sourcePlaceholder: string;
    bidiModeLabel: string;
    bidiIsolates: string;
    bidiRlmLegacy: string;
    bidiStrip: string;
    legacyStyleLabel: string;
    legacyRleRlm: string;
    legacyRlmOnly: string;
    unicodeFixesHeading: string;
    fixKafYeh: string;
    fixHehGoal: string;
    stripZeroWidth: string;
    preserveZwnj: string;
    urduPunctuation: string;
    isolateLtr: string;
    anchorPunctuation: string;
    digitsLabel: string;
    digitsKeep: string;
    digitsAscii: string;
    digitsUrdu: string;
    digitsArabic: string;
    timingAndWrapHeading: string;
    timeShiftMs: string;
    wrapLines: string;
    maxCharsPerLine: string;
    maxCps: string;
    previewHeading: string;
    fontNastaliq: string;
    fontNaskh: string;
    prevCue: string;
    nextCue: string;
    cueLabel: string;
    exportHeading: string;
    exportSrt: string;
    exportVtt: string;
    exportAss: string;
    copyOutput: string;
    copied: string;
    statsCues: string;
    statsUnicodeFixes: string;
    statsLtrIsolated: string;
    statsWarnings: string;
    auditHeading: string;
    auditEmpty: string;
    diffHeading: string;
    beforeLabel: string;
    afterLabel: string;
    emptyState: string;
    zwnjPreserved: string;
    inspectCue: string;
  };
  pdfRepair: {
    title: string;
    subtitle: string;
    loadSample: string;
    clear: string;
    rawLabel: string;
    rawPlaceholder: string;
    repairedLabel: string;
    modeLabel: string;
    modeAuto: string;
    modeVisualChars: string;
    modeWordOrder: string;
    keepLtrForward: string;
    normalizeUrdu: string;
    reverseLines: string;
    applyBidiLabel: string;
    bidiNone: string;
    bidiIsolates: string;
    bidiRlm: string;
    copyRepaired: string;
    copied: string;
    sendToInspector: string;
    detectedLabel: string;
    confidenceLabel: string;
    presentationFormsLabel: string;
    ltrRunsLabel: string;
    unicodeFixesLabel: string;
  };
  romanUrdu: {
    title: string;
    subtitle: string;
    loadSample: string;
    clear: string;
    inputLabel: string;
    inputPlaceholder: string;
    outputLabel: string;
    convertPunctuation: string;
    applyBidi: string;
    copyUrdu: string;
    copied: string;
    sendToSubtitles: string;
    dictHits: string;
    ruleHits: string;
    preservedLtr: string;
    hintText: string;
    digraphReference: string;
    tokenBreakdown: string;
  };
  inspector: {
    title: string;
    subtitle: string;
    loadSample: string;
    fixAll: string;
    clear: string;
    inputLabel: string;
    inputPlaceholder: string;
    filterAll: string;
    filterIssues: string;
    filterControls: string;
    totalChars: string;
    issuesFound: string;
    bidiControls: string;
    zwnjCount: string;
    colIndex: string;
    colGlyph: string;
    colCodepoint: string;
    colName: string;
    colCategory: string;
    colStatus: string;
    statusOk: string;
    suggestedFix: string;
  };
  footer: {
    privacyNote: string;
    localProcessing: string;
  };
}

export const UI_STRINGS: Record<UiLocale, UiStrings> = {
  en: {
    appName: 'BidiStudio',
    tagline: 'Urdu, Arabic & Persian RTL Subtitle, Bidi & Typography Repair Studio',
    offlineBadge: '100% Local / 0 Bytes Uploaded',
    themeLight: 'Light',
    themeDark: 'Dark',
    langSwitchLabel: 'اردو',
    presetsLabel: 'Preset',
    presetNone: 'Custom Settings',
    tabs: {
      subtitles: 'RTL Subtitles',
      pdfRepair: 'Broken PDF Text',
      romanUrdu: 'Roman Urdu',
      inspector: 'Unicode Inspector',
    },
    subtitles: {
      title: 'RTL Subtitle Repair (.srt / .vtt / .ass)',
      subtitle:
        'Fix reversed trailing punctuation, flipped English/numbers, and broken Arabic-to-Urdu codepoints for Premiere Pro, CapCut, DaVinci Resolve, VLC, and YouTube.',
      uploadFile: 'Upload .srt / .vtt / .ass',
      loadSample: 'Load Sample Urdu/English SRT',
      clear: 'Clear',
      sourceInputLabel: 'Source Subtitle Track',
      sourcePlaceholder: 'Paste .srt, .vtt, or .ass subtitle content here, or upload a file...',
      bidiModeLabel: 'Bidi Compatibility Mode',
      bidiIsolates: 'Unicode Isolates (RLI/LRI — YouTube, Web, Modern Apps)',
      bidiRlmLegacy: 'Premiere / CapCut / VLC Legacy (RLE + RLM Anchors)',
      bidiStrip: 'Strip Existing Bidi Controls Only',
      legacyStyleLabel: 'Legacy Control Style',
      legacyRleRlm: 'RLE + RLM (Premiere Pro / DaVinci)',
      legacyRlmOnly: 'RLM / LRM Only (Older VLC / CapCut)',
      unicodeFixesHeading: 'Unicode & Typography',
      fixKafYeh: 'Fix Arabic Kaf (ك->ک) & Yeh (ي/ى->ی)',
      fixHehGoal: 'Normalize Arabic Heh -> Urdu Heh Goal (ه->ہ)',
      stripZeroWidth: 'Strip stray ZWSP / BOM / soft hyphens',
      preserveZwnj: 'Preserve legitimate ZWNJ (خوب‌صورت / می‌ں)',
      urduPunctuation: 'Convert ASCII punctuation (? , .) to Urdu (؟ ، ۔)',
      isolateLtr: 'Isolate embedded English, URLs, currency & timestamps',
      anchorPunctuation: 'Anchor trailing punctuation at visual line end',
      digitsLabel: 'Numerals',
      digitsKeep: 'Keep original',
      digitsAscii: 'ASCII (0-9)',
      digitsUrdu: 'Urdu / Persian (۰-۹)',
      digitsArabic: 'Arabic-Indic (٠-٩)',
      timingAndWrapHeading: 'Timing & Line Balance',
      timeShiftMs: 'Time Shift (ms)',
      wrapLines: 'Auto-balance long RTL lines',
      maxCharsPerLine: 'Max chars / line',
      maxCps: 'Max CPS warning',
      previewHeading: 'Live 16:9 RTL Video Frame Preview',
      fontNastaliq: 'Nastaliq',
      fontNaskh: 'Naskh / Sans',
      prevCue: 'Prev',
      nextCue: 'Next',
      cueLabel: 'Cue',
      exportHeading: 'Export Repaired Track',
      exportSrt: 'Download .srt',
      exportVtt: 'Download .vtt',
      exportAss: 'Download .ass',
      copyOutput: 'Copy SRT',
      copied: 'Copied',
      statsCues: 'Cues',
      statsUnicodeFixes: 'Codepoints Fixed',
      statsLtrIsolated: 'LTR Runs Isolated',
      statsWarnings: 'CPS / Layout Warnings',
      auditHeading: 'Unicode Codepoint Audit',
      auditEmpty: 'No Arabic lookalike codepoints or stray zero-width junk detected.',
      diffHeading: 'Before / After Cue Diff',
      beforeLabel: 'Before',
      afterLabel: 'After',
      emptyState: 'Load the sample Urdu/English SRT or drop a subtitle file to start.',
      zwnjPreserved: 'ZWNJ preserved',
      inspectCue: 'Inspect',
    },
    pdfRepair: {
      title: 'Broken PDF Copy-Paste Repair',
      subtitle:
        'Restore visually reversed Urdu/Arabic text and legacy Presentation Forms copied from PDF readers back into clean logical Unicode while preserving embedded English and numbers.',
      loadSample: 'Load Sample Broken PDF Text',
      clear: 'Clear',
      rawLabel: 'Raw Broken PDF Text',
      rawPlaceholder: 'Paste reversed or garbled Urdu/Arabic text copied from a PDF...',
      repairedLabel: 'Repaired Logical Unicode Output',
      modeLabel: 'Reversal Strategy',
      modeAuto: 'Auto Detect Reversal',
      modeVisualChars: 'Visual Character Reversal',
      modeWordOrder: 'Word Order Reversal Only',
      keepLtrForward: 'Keep embedded English, URLs, currency & numbers forward',
      normalizeUrdu: 'Normalize Arabic Presentation Forms & Urdu Kaf/Yeh',
      reverseLines: 'Also reverse line order (bottom-to-top columns)',
      applyBidiLabel: 'Output Bidi Controls',
      bidiNone: 'Plain Logical Unicode',
      bidiIsolates: 'Add Unicode Isolates (RLI/LRI)',
      bidiRlm: 'Add Legacy RLM Anchors',
      copyRepaired: 'Copy Clean Text',
      copied: 'Copied',
      sendToInspector: 'Inspect Codepoints',
      detectedLabel: 'Detected Pattern',
      confidenceLabel: 'Confidence',
      presentationFormsLabel: 'Presentation Forms Fixed',
      ltrRunsLabel: 'LTR Runs Preserved',
      unicodeFixesLabel: 'Total Codepoints Fixed',
    },
    romanUrdu: {
      title: 'Offline Roman-Urdu to Urdu Transliterator',
      subtitle:
        'Draft Urdu captions or notes from any standard English keyboard with zero cloud calls. Wrap English brand names in [brackets] to keep them literal.',
      loadSample: 'Load Sample Caption',
      clear: 'Clear',
      inputLabel: 'Roman-Urdu Input',
      inputPlaceholder: 'Type Roman Urdu here... e.g. Aaj ki video mein [Premiere Pro] seekhein.',
      outputLabel: 'Live Urdu Output',
      convertPunctuation: 'Convert ? , . to Urdu punctuation (؟ ، ۔)',
      applyBidi: 'Wrap mixed English/numbers with Unicode Bidi isolates',
      copyUrdu: 'Copy Urdu Text',
      copied: 'Copied',
      sendToSubtitles: 'Send as Subtitle Cue',
      dictHits: 'Dictionary Matches',
      ruleHits: 'Phonetic Rules',
      preservedLtr: 'Preserved LTR',
      hintText: 'Tip: Wrap literal English names in square brackets like [Premiere Pro] or [CapCut].',
      digraphReference: 'Digraph Rules',
      tokenBreakdown: 'Word-by-Word Trace',
    },
    inspector: {
      title: 'Unicode & Bidi Codepoint Inspector',
      subtitle:
        'Inspect hidden Bidi isolates, RLM/LRM marks, ZWNJ joiners, stray ZWSP junk, and Arabic Kaf/Yeh lookalikes character by character.',
      loadSample: 'Load Sample Text',
      fixAll: 'Fix All Lookalikes & Junk',
      clear: 'Clear',
      inputLabel: 'Text to Inspect',
      inputPlaceholder: 'Paste any Urdu, Arabic, or Persian text to inspect invisible characters...',
      filterAll: 'All Characters',
      filterIssues: 'Issues Only',
      filterControls: 'Bidi & Zero-Width Only',
      totalChars: 'Codepoints',
      issuesFound: 'Lookalike / Junk Issues',
      bidiControls: 'Bidi Controls',
      zwnjCount: 'Legitimate ZWNJ',
      colIndex: '#',
      colGlyph: 'Char',
      colCodepoint: 'Codepoint',
      colName: 'Unicode Name',
      colCategory: 'Category',
      colStatus: 'Diagnostic',
      statusOk: 'Clean',
      suggestedFix: 'Fix',
    },
    footer: {
      privacyNote: 'Runs entirely inside your browser. Zero analytics, zero telemetry, zero uploads.',
      localProcessing: 'Offline Engine v1.0.0',
    },
  },
  ur: {
    appName: 'BidiStudio',
    tagline: 'اردو، عربی اور فارسی سب ٹائٹلز، بائی ڈائی اور یونی کوڈ اصلاح اسٹوڈیو',
    offlineBadge: 'مکمل آف لائن / صفر اپ لوڈ',
    themeLight: 'روشن',
    themeDark: 'تاریک',
    langSwitchLabel: 'English',
    presetsLabel: 'پری سیٹ',
    presetNone: 'ذاتی ترتیبات',
    tabs: {
      subtitles: 'آر ٹی ایل سب ٹائٹلز',
      pdfRepair: 'خراب پی ڈی ایف متن',
      romanUrdu: 'رومن اردو',
      inspector: 'یونی کوڈ معائنہ',
    },
    subtitles: {
      title: 'آر ٹی ایل سب ٹائٹلز کی درستگی (.srt / .vtt / .ass)',
      subtitle:
        'پریمیئر پرو، کیپ کٹ، ڈاونچی ریزولو، وی ایل سی اور یوٹیوب کے لیے الٹے رموز اوقاف، انگریزی الفاظ اور عربی نما اردو حروف درست کریں۔',
      uploadFile: 'فائل اپ لوڈ کریں (.srt / .vtt / .ass)',
      loadSample: 'نمونہ اردو/انگریزی SRT لوڈ کریں',
      clear: 'صاف کریں',
      sourceInputLabel: 'اصل سب ٹائٹل فائل',
      sourcePlaceholder: 'یہاں .srt، .vtt یا .ass متن پیسٹ کریں یا فائل منتخب کریں...',
      bidiModeLabel: 'بائی ڈائی مطابقت موڈ',
      bidiIsolates: 'یونی کوڈ آئسولیٹس (RLI/LRI — یوٹیوب اور ویب)',
      bidiRlmLegacy: 'پریمیئر / کیپ کٹ / وی ایل سی موڈ (RLE + RLM)',
      bidiStrip: 'صرف پرانے بائی ڈائی کنٹرولز ہٹائیں',
      legacyStyleLabel: 'پرانے سافٹ ویئر کا انداز',
      legacyRleRlm: 'RLE + RLM (پریمیئر پرو / ڈاونچی)',
      legacyRlmOnly: 'صرف RLM / LRM (پرانا VLC / کیپ کٹ)',
      unicodeFixesHeading: 'یونی کوڈ اور املا کی درستگی',
      fixKafYeh: 'عربی کاف (ك->ک) اور ی (ي/ى->ی) درست کریں',
      fixHehGoal: 'عربی ہ (ه) کو اردو گول ہ (ہ) میں بدلیں',
      stripZeroWidth: 'فالتو پوشیدہ خلا (ZWSP / BOM) ہٹائیں',
      preserveZwnj: 'درست ZWNJ محفوظ رکھیں (خوب‌صورت / می‌ں)',
      urduPunctuation: 'انگریزی علامات (? , .) کو اردو (؟ ، ۔) بنائیں',
      isolateLtr: 'درمیانی انگریزی الفاظ، لنکس، قیمت اور وقت محفوظ کریں',
      anchorPunctuation: 'آخری علامات کو سطر کے بائیں کنارے پر روکیں',
      digitsLabel: 'ہندسے',
      digitsKeep: 'اصل برقرار رکھیں',
      digitsAscii: 'انگریزی ہندسے (0-9)',
      digitsUrdu: 'اردو / فارسی ہندسے (۰-۹)',
      digitsArabic: 'عربی ہندسے (٠-٩)',
      timingAndWrapHeading: 'ٹائمنگ اور سطر کی تقسیم',
      timeShiftMs: 'وقت کی تبدیلی (ملی سیکنڈ)',
      wrapLines: 'لمبی سطروں کو متوازن دو سطروں میں بانٹیں',
      maxCharsPerLine: 'فی سطر زیادہ سے زیادہ حروف',
      maxCps: 'رفتار کی حد (CPS)',
      previewHeading: 'براہ راست 16:9 ویڈیو فریم پیش منظر',
      fontNastaliq: 'نستعلیق',
      fontNaskh: 'نسخ / سادہ',
      prevCue: 'پچھلا',
      nextCue: 'اگلا',
      cueLabel: 'سطر',
      exportHeading: 'درست شدہ فائل محفوظ کریں',
      exportSrt: 'ڈاؤن لوڈ .srt',
      exportVtt: 'ڈاؤن لوڈ .vtt',
      exportAss: 'ڈاؤن لوڈ .ass',
      copyOutput: 'SRT کاپی کریں',
      copied: 'کاپی ہو گیا',
      statsCues: 'کل سطریں',
      statsUnicodeFixes: 'درست شدہ حروف',
      statsLtrIsolated: 'محفوظ انگریزی حصے',
      statsWarnings: 'رفتار / لمبائی تنبیہات',
      auditHeading: 'یونی کوڈ اصلاحی رپورٹ',
      auditEmpty: 'کوئی غلط عربی نما حرف یا فالتو پوشیدہ کوڈ نہیں ملا۔',
      diffHeading: 'پہلے اور بعد کا موازنہ',
      beforeLabel: 'پہلے',
      afterLabel: 'بعد',
      emptyState: 'آغاز کے لیے نمونہ SRT لوڈ کریں یا اپنی سب ٹائٹل فائل اپ لوڈ کریں۔',
      zwnjPreserved: 'محفوظ ZWNJ',
      inspectCue: 'معائنہ',
    },
    pdfRepair: {
      title: 'خراب پی ڈی ایف متن کی بحالی',
      subtitle:
        'پی ڈی ایف سے کاپی کیے گئے الٹے اردو یا عربی حروف کو درست منطقی ترتیب میں بحال کریں جبکہ انگریزی الفاظ اور اعداد سیدھے رہیں۔',
      loadSample: 'خراب پی ڈی ایف نمونہ لوڈ کریں',
      clear: 'صاف کریں',
      rawLabel: 'الٹا / خراب پی ڈی ایف متن',
      rawPlaceholder: 'پی ڈی ایف سے کاپی کیا گیا الٹا اردو یا عربی متن یہاں پیسٹ کریں...',
      repairedLabel: 'درست شدہ منطقی یونی کوڈ متن',
      modeLabel: 'اصلاح کا طریقہ',
      modeAuto: 'خودکار شناخت',
      modeVisualChars: 'الٹے حروف کی بحالی',
      modeWordOrder: 'صرف الفاظ کی ترتیب کی بحالی',
      keepLtrForward: 'درمیانی انگریزی الفاظ، لنکس، رقم اور اعداد سیدھے رکھیں',
      normalizeUrdu: 'پریزنٹیشن فارمز اور اردو کاف/ی درست کریں',
      reverseLines: 'سطروں کی ترتیب بھی الٹ دیں',
      applyBidiLabel: 'بائی ڈائی کنٹرولز',
      bidiNone: 'سادہ منطقی یونی کوڈ',
      bidiIsolates: 'یونی کوڈ آئسولیٹس شامل کریں',
      bidiRlm: 'پرانے RLM نشانات شامل کریں',
      copyRepaired: 'صاف متن کاپی کریں',
      copied: 'کاپی ہو گیا',
      sendToInspector: 'حروف کا معائنہ کریں',
      detectedLabel: 'شناخت شدہ خرابی',
      confidenceLabel: 'اعتماد',
      presentationFormsLabel: 'درست پریزنٹیشن حروف',
      ltrRunsLabel: 'محفوظ انگریزی حصے',
      unicodeFixesLabel: 'کل یونی کوڈ اصلاحات',
    },
    romanUrdu: {
      title: 'آف لائن رومن اردو سے اردو تحریر',
      subtitle:
        'انگریزی کی بورڈ سے انٹرنیٹ کے بغیر اردو کیپشن اور نوٹس لکھیں۔ انگریزی ناموں کو جوں کا توں رکھنے کے لیے [بریکٹ] میں لکھیں۔',
      loadSample: 'نمونہ تحریر لوڈ کریں',
      clear: 'صاف کریں',
      inputLabel: 'رومن اردو تحریر',
      inputPlaceholder: 'یہاں رومن اردو لکھیں... مثلاً Aaj ki video mein [Premiere Pro] seekhein.',
      outputLabel: 'براہ راست اردو نتیجہ',
      convertPunctuation: 'علامات (? , .) کو اردو علامات (؟ ، ۔) میں بدلیں',
      applyBidi: 'انگریزی اور اعداد کے لیے بائی ڈائی آئسولیٹس شامل کریں',
      copyUrdu: 'اردو متن کاپی کریں',
      copied: 'کاپی ہو گیا',
      sendToSubtitles: 'سب ٹائٹلز میں بھیجیں',
      dictHits: 'لغت سے الفاظ',
      ruleHits: 'صوتی قواعد',
      preservedLtr: 'محفوظ انگریزی',
      hintText: 'مشورہ: انگریزی سافٹ ویئر یا برانڈ ناموں کو [Premiere Pro] کی طرح بریکٹ میں لکھیں۔',
      digraphReference: 'صوتی قواعد کی جھلک',
      tokenBreakdown: 'لفظ بہ لفظ تجزیہ',
    },
    inspector: {
      title: 'یونی کوڈ اور بائی ڈائی معائنہ کار',
      subtitle:
        'پوشیدہ بائی ڈائی کنٹرولز، RLM/LRM، ZWNJ، فالتو ZWSP اور عربی نما اردو حروف کا حرف بہ حرف تفصیلی جائزہ لیں۔',
      loadSample: 'نمونہ متن لوڈ کریں',
      fixAll: 'تمام خرابیاں درست کریں',
      clear: 'صاف کریں',
      inputLabel: 'معائنے کے لیے متن',
      inputPlaceholder: 'پوشیدہ حروف جانچنے کے لیے کوئی بھی اردو، عربی یا فارسی متن پیسٹ کریں...',
      filterAll: 'تمام حروف',
      filterIssues: 'صرف خرابیاں',
      filterControls: 'بائی ڈائی اور پوشیدہ کوڈز',
      totalChars: 'کل حروف',
      issuesFound: 'غلط / فالتو کوڈز',
      bidiControls: 'بائی ڈائی کنٹرولز',
      zwnjCount: 'درست ZWNJ',
      colIndex: '#',
      colGlyph: 'حرف',
      colCodepoint: 'کوڈ پوائنٹ',
      colName: 'یونی کوڈ نام',
      colCategory: 'قسم',
      colStatus: 'حالت',
      statusOk: 'درست',
      suggestedFix: 'تجویز',
    },
    footer: {
      privacyNote: 'مکمل طور پر آپ کے براؤزر میں چلتا ہے۔ کوئی ٹریکنگ یا سرور اپ لوڈ نہیں۔',
      localProcessing: 'آف لائن انجن v1.0.0',
    },
  },
};
