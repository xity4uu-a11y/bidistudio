import type {
  CodepointCategory,
  DigitMode,
  InspectedCodepoint,
  UnicodeNormalizationOptions,
  UnicodeNormalizationResult,
  UnicodeRuleChange,
} from './types';

export const DEFAULT_UNICODE_OPTIONS: UnicodeNormalizationOptions = {
  fixArabicKaf: true,
  fixArabicYeh: true,
  fixAlefMaksura: true,
  fixPresentationForms: true,
  hehMode: 'urdu-heh-goal',
  tehMarbutaMode: 'preserve',
  preserveDoChashmiHe: true,
  stripZeroWidthJunk: true,
  preserveZwnj: true,
  normalizeUrduPunctuation: false,
  digits: 'keep',
};

const ASPIRATABLE_URDU_CONSONANTS = new Set([
  '\u0628', // ب
  '\u067E', // پ
  '\u062A', // ت
  '\u0679', // ٹ
  '\u062C', // ج
  '\u0686', // چ
  '\u062F', // د
  '\u0688', // ڈ
  '\u0691', // ڑ
  '\u0631', // ر
  '\u06A9', // ک
  '\u0643', // ك (before kaf normalization)
  '\u06AF', // گ
  '\u0644', // ل
  '\u0645', // م
  '\u0646', // ن
  '\u0648', // و
  '\u06CC', // ی
]);

const ARABIC_SCRIPT_LETTER_RE = /[\u0621-\u064A\u066E-\u06D5\u06EE-\u06EF\u06FA-\u06FF\u0750-\u077F\u08A0-\u08FF]/;

const URDU_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'] as const;
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const;

export function formatCodepoint(code: number): string {
  return `U+${code.toString(16).toUpperCase().padStart(4, '0')}`;
}

export function isPresentationFormCode(code: number): boolean {
  return (code >= 0xfb50 && code <= 0xfdff) || (code >= 0xfe70 && code <= 0xfefc);
}

export function normalizePresentationForms(text: string): { text: string; count: number } {
  let count = 0;
  const out: string[] = [];

  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (isPresentationFormCode(code)) {
      const normalized = ch.normalize('NFKC');
      out.push(normalized);
      count += 1;
    } else {
      out.push(ch);
    }
  }

  return { text: out.join(''), count };
}

function convertDigits(
  text: string,
  mode: DigitMode,
): { text: string; count: number; fromLabel: string; toLabel: string } {
  if (mode === 'keep') {
    return { text, count: 0, fromLabel: '', toLabel: '' };
  }

  let count = 0;
  let result = '';

  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    let digitValue = -1;

    if (code >= 0x30 && code <= 0x39) {
      digitValue = code - 0x30;
    } else if (code >= 0x06f0 && code <= 0x06f9) {
      digitValue = code - 0x06f0;
    } else if (code >= 0x0660 && code <= 0x0669) {
      digitValue = code - 0x0660;
    }

    if (digitValue === -1) {
      result += ch;
      continue;
    }

    let target = ch;
    if (mode === 'to-ascii') {
      target = String.fromCharCode(0x30 + digitValue);
    } else if (mode === 'to-urdu') {
      target = URDU_DIGITS[digitValue];
    } else if (mode === 'to-arabic') {
      target = ARABIC_DIGITS[digitValue];
    }

    if (target !== ch) {
      count += 1;
    }
    result += target;
  }

  const labelMap: Record<Exclude<DigitMode, 'keep'>, { fromLabel: string; toLabel: string }> = {
    'to-ascii': { fromLabel: 'U+06F0..06F9 / U+0660..0669', toLabel: 'U+0030..0039' },
    'to-urdu': { fromLabel: 'U+0030..0039 / U+0660..0669', toLabel: 'U+06F0..06F9' },
    'to-arabic': { fromLabel: 'U+0030..0039 / U+06F0..06F9', toLabel: 'U+0660..0669' },
  };

  return {
    text: result,
    count,
    ...labelMap[mode],
  };
}

export function normalizeUnicodeText(
  input: string,
  partialOptions?: Partial<UnicodeNormalizationOptions>,
): UnicodeNormalizationResult {
  const options: UnicodeNormalizationOptions = {
    ...DEFAULT_UNICODE_OPTIONS,
    ...partialOptions,
  };

  const rules: UnicodeRuleChange[] = [];
  let text = input;

  const recordRule = (
    ruleId: string,
    label: string,
    fromCodepoint: string,
    toCodepoint: string,
    fromSample: string,
    toSample: string,
    count: number,
  ): void => {
    if (count > 0) {
      rules.push({
        ruleId,
        label,
        fromCodepoint,
        toCodepoint,
        fromSample,
        toSample,
        count,
      });
    }
  };

  // 1. Decompose Arabic Presentation Forms (PDF extraction glyphs) to base letters
  if (options.fixPresentationForms) {
    const pf = normalizePresentationForms(text);
    text = pf.text;
    recordRule(
      'presentation-forms',
      'Arabic Presentation Forms -> Logical Base Letters',
      'U+FB50..FEFC',
      'U+0600..06FF',
      'ﭘﺎﮐﺴﺘﺎﻥ',
      'پاکستان',
      pf.count,
    );
  }

  // 2. Arabic Kaf & Swash Kaf -> Urdu Keheh (U+06A9)
  if (options.fixArabicKaf) {
    let kafCount = 0;
    text = text.replace(/\u0643/g, () => {
      kafCount += 1;
      return '\u06A9';
    });
    recordRule(
      'arabic-kaf',
      'Arabic Kaf -> Urdu Keheh',
      'U+0643',
      'U+06A9',
      'ك',
      'ک',
      kafCount,
    );

    let swashKafCount = 0;
    text = text.replace(/\u06AA/g, () => {
      swashKafCount += 1;
      return '\u06A9';
    });
    recordRule(
      'swash-kaf',
      'Arabic Swash Kaf -> Urdu Keheh',
      'U+06AA',
      'U+06A9',
      'ڪ',
      'ک',
      swashKafCount,
    );
  }

  // 3. Arabic Yeh (U+064A) -> Urdu Choti Ye (U+06CC)
  if (options.fixArabicYeh) {
    let yehCount = 0;
    text = text.replace(/\u064A/g, () => {
      yehCount += 1;
      return '\u06CC';
    });
    recordRule(
      'arabic-yeh',
      'Arabic Yeh -> Urdu Choti Ye',
      'U+064A',
      'U+06CC',
      'ي',
      'ی',
      yehCount,
    );
  }

  // 4. Arabic Alef Maksura (U+0649) -> Urdu Choti Ye (U+06CC)
  if (options.fixAlefMaksura) {
    let maksuraCount = 0;
    text = text.replace(/\u0649/g, () => {
      maksuraCount += 1;
      return '\u06CC';
    });
    recordRule(
      'alef-maksura',
      'Arabic Alef Maksura -> Urdu Choti Ye',
      'U+0649',
      'U+06CC',
      'ى',
      'ی',
      maksuraCount,
    );
  }

  // 5. Heh Goal & Do-chashmi He cleanup
  if (options.hehMode === 'urdu-heh-goal') {
    let arabicHehCount = 0;
    text = text.replace(/\u0647/g, () => {
      arabicHehCount += 1;
      return '\u06C1';
    });
    recordRule(
      'arabic-heh',
      'Arabic Heh -> Urdu Heh Goal',
      'U+0647',
      'U+06C1',
      'ه',
      'ہ',
      arabicHehCount,
    );

    let hehYehCount = 0;
    text = text.replace(/\u06C0/g, () => {
      hehYehCount += 1;
      return '\u06C1\u0654';
    });
    recordRule(
      'heh-with-yeh',
      'Heh with Yeh Above -> Heh Goal + Hamza Above',
      'U+06C0',
      'U+06C1+U+0654',
      'ۀ',
      'ۂ',
      hehYehCount,
    );

    // Fix erroneously placed Do-chashmi He (U+06BE) at word start or isolated positions,
    // while strictly preserving aspirated consonants (بھ، پھ، تھ، ٹھ، جھ، چھ، دھ، ڈھ، کھ، گھ)
    if (options.preserveDoChashmiHe) {
      const chars = Array.from(text);
      let strayDoChashmiCount = 0;
      for (let i = 0; i < chars.length; i += 1) {
        if (chars[i] === '\u06BE') {
          const prev = i > 0 ? chars[i - 1] : '';
          if (!prev || !ASPIRATABLE_URDU_CONSONANTS.has(prev)) {
            chars[i] = '\u06C1';
            strayDoChashmiCount += 1;
          }
        }
      }
      text = chars.join('');
      recordRule(
        'misplaced-do-chashmi-he',
        'Word-initial / Isolated Do-chashmi He -> Heh Goal',
        'U+06BE',
        'U+06C1',
        'ھ',
        'ہ',
        strayDoChashmiCount,
      );
    }
  }

  // 6. Teh Marbuta (U+0629) contextual handling
  if (options.tehMarbutaMode !== 'preserve') {
    const targetChar = options.tehMarbutaMode === 'heh-goal' ? '\u06C1' : '\u062A';
    const targetCode = options.tehMarbutaMode === 'heh-goal' ? 'U+06C1' : 'U+062A';
    const targetLabel =
      options.tehMarbutaMode === 'heh-goal'
        ? 'Arabic Teh Marbuta -> Urdu Heh Goal'
        : 'Arabic Teh Marbuta -> Urdu Teh';

    let tehMarbutaCount = 0;
    text = text.replace(/\u0629/g, () => {
      tehMarbutaCount += 1;
      return targetChar;
    });
    recordRule('teh-marbuta', targetLabel, 'U+0629', targetCode, 'ة', targetChar, tehMarbutaCount);
  }

  // 7. Zero-width junk cleanup while strictly preserving legitimate ZWNJ (U+200C)
  if (options.stripZeroWidthJunk) {
    let zwspCount = 0;
    text = text.replace(/[\u200B\uFEFF\u00AD\u2060]/g, () => {
      zwspCount += 1;
      return '';
    });
    recordRule(
      'zero-width-junk',
      'Removed Zero-Width Space / BOM / Soft Hyphen',
      'U+200B / U+FEFF',
      '(removed)',
      '[ZWSP/BOM]',
      '',
      zwspCount,
    );

    if (options.preserveZwnj) {
      // Collapse duplicate ZWNJs and strip ZWNJs directly adjacent to whitespace or line boundaries
      let redundantZwnjCount = 0;
      text = text.replace(/\u200C{2,}/g, (match) => {
        redundantZwnjCount += match.length - 1;
        return '\u200C';
      });
      text = text.replace(/(^|\s)\u200C+/gm, (_match, prefix: string) => {
        redundantZwnjCount += 1;
        return prefix;
      });
      text = text.replace(/\u200C+(\s|$)/gm, (_match, suffix: string) => {
        redundantZwnjCount += 1;
        return suffix;
      });
      recordRule(
        'orphan-zwnj',
        'Trimmed Duplicate / Whitespace-Adjacent ZWNJ',
        'U+200C',
        '(trimmed)',
        '[ZWNJ]',
        '',
        redundantZwnjCount,
      );
    } else {
      let removedZwnjCount = 0;
      text = text.replace(/\u200C/g, () => {
        removedZwnjCount += 1;
        return '';
      });
      recordRule(
        'removed-zwnj',
        'Removed Zero-Width Non-Joiner (ZWNJ)',
        'U+200C',
        '(removed)',
        '[ZWNJ]',
        '',
        removedZwnjCount,
      );
    }
  }

  // 8. Optional Urdu punctuation conversion (only in RTL contexts, never touching decimals/URLs)
  if (options.normalizeUrduPunctuation) {
    let punctCount = 0;
    const lines = text.split('\n');
    const convertedLines = lines.map((line) => {
      if (!ARABIC_SCRIPT_LETTER_RE.test(line)) {
        return line;
      }
      let next = line;
      next = next.replace(/\?/g, () => {
        punctCount += 1;
        return '\u061F';
      });
      // Replace commas not strictly between digits (protects 1,000 and timecodes)
      next = next.replace(/(?<!\d),(?!\d)/g, () => {
        punctCount += 1;
        return '\u060C';
      });
      next = next.replace(/;/g, () => {
        punctCount += 1;
        return '\u061B';
      });
      // Replace sentence-ending period directly after an Arabic/Urdu letter (skip ellipses & domains)
      next = next.replace(
        /([\u0621-\u06D5\u06EE-\u06FF])\.(?=$|\s|["'»)])/g,
        (_match, prevChar: string) => {
          punctCount += 1;
          return `${prevChar}\u06D4`;
        },
      );
      return next;
    });
    text = convertedLines.join('\n');
    recordRule(
      'urdu-punctuation',
      'ASCII Punctuation -> Urdu/Arabic Punctuation',
      'U+003F / U+002C / U+002E',
      'U+061F / U+060C / U+06D4',
      '? , .',
      '؟ ، ۔',
      punctCount,
    );
  }

  // 9. Digit normalization
  if (options.digits !== 'keep') {
    const converted = convertDigits(text, options.digits);
    text = converted.text;
    recordRule(
      `digits-${options.digits}`,
      `Digit Conversion (${options.digits})`,
      converted.fromLabel,
      converted.toLabel,
      options.digits === 'to-ascii' ? '۰۱۲۳' : '0123',
      options.digits === 'to-ascii' ? '0123' : options.digits === 'to-urdu' ? '۰۱۲۳' : '٠١٢٣',
      converted.count,
    );
  }

  const preservedZwnjCount = (text.match(/\u200C/g) ?? []).length;
  const totalChanges = rules.reduce((sum, rule) => sum + rule.count, 0);

  return {
    text,
    audit: {
      totalChanges,
      preservedZwnjCount,
      rules,
    },
  };
}

const KNOWN_CODEPOINT_META: Record<
  number,
  {
    name: string;
    category: CodepointCategory;
    badge?: string;
    issue?: string;
    suggestedCodepoint?: string;
    suggestedChar?: string;
  }
> = {
  0x0643: {
    name: 'ARABIC LETTER KAF',
    category: 'arabic-lookalike',
    issue: 'Arabic Kaf breaks Urdu Nastaliq ligatures and Ctrl+F search. Use Urdu Keheh (U+06A9).',
    suggestedCodepoint: 'U+06A9',
    suggestedChar: '\u06A9',
  },
  0x06aa: {
    name: 'ARABIC LETTER SWASH KAF',
    category: 'arabic-lookalike',
    issue: 'Swash Kaf is non-standard for Urdu text. Use Urdu Keheh (U+06A9).',
    suggestedCodepoint: 'U+06A9',
    suggestedChar: '\u06A9',
  },
  0x064a: {
    name: 'ARABIC LETTER YEH',
    category: 'arabic-lookalike',
    issue: 'Arabic Yeh shows two dots underneath in Nastaliq fonts. Use Urdu Choti Ye (U+06CC).',
    suggestedCodepoint: 'U+06CC',
    suggestedChar: '\u06CC',
  },
  0x0649: {
    name: 'ARABIC LETTER ALEF MAKSURA',
    category: 'arabic-lookalike',
    issue: 'Alef Maksura breaks medial joining in Urdu. Use Urdu Choti Ye (U+06CC).',
    suggestedCodepoint: 'U+06CC',
    suggestedChar: '\u06CC',
  },
  0x0647: {
    name: 'ARABIC LETTER HEH',
    category: 'arabic-lookalike',
    issue: 'Arabic Heh can misrender in Urdu Nastaliq; Urdu prefers Heh Goal (U+06C1).',
    suggestedCodepoint: 'U+06C1',
    suggestedChar: '\u06C1',
  },
  0x06c0: {
    name: 'ARABIC LETTER HEH WITH YEH ABOVE',
    category: 'arabic-lookalike',
    issue: 'Precomposed Heh+Hamza often splits inconsistently across NLEs. Prefer U+06C1 + U+0654.',
    suggestedCodepoint: 'U+06C1+U+0654',
    suggestedChar: '\u06C1\u0654',
  },
  0x0629: {
    name: 'ARABIC LETTER TEH MARBUTA',
    category: 'rtl-letter',
  },
  0x06a9: { name: 'ARABIC LETTER KEHEH (URDU KAF)', category: 'rtl-letter' },
  0x06cc: { name: 'ARABIC LETTER FARSI YEH (URDU CHOTI YE)', category: 'rtl-letter' },
  0x06d2: { name: 'ARABIC LETTER YEH BARREE (URDU BARI YE)', category: 'rtl-letter' },
  0x06c1: { name: 'ARABIC LETTER HEH GOAL (URDU CHOTI HE)', category: 'rtl-letter' },
  0x06be: { name: 'ARABIC LETTER HEH DOACHASHMEE', category: 'rtl-letter' },
  0x06ba: { name: 'ARABIC LETTER NOON GHUNNA', category: 'rtl-letter' },
  0x06d4: { name: 'ARABIC FULL STOP (URDU DASH)', category: 'punctuation' },
  0x060c: { name: 'ARABIC COMMA', category: 'punctuation' },
  0x061f: { name: 'ARABIC QUESTION MARK', category: 'punctuation' },
  0x061b: { name: 'ARABIC SEMICOLON', category: 'punctuation' },
  0x200c: {
    name: 'ZERO WIDTH NON-JOINER (ZWNJ)',
    category: 'zero-width',
    badge: 'ZWNJ',
  },
  0x200d: {
    name: 'ZERO WIDTH JOINER (ZWJ)',
    category: 'zero-width',
    badge: 'ZWJ',
  },
  0x200b: {
    name: 'ZERO WIDTH SPACE (ZWSP)',
    category: 'zero-width',
    badge: 'ZWSP',
    issue: 'Invisible stray space that breaks search and subtitle word-wrap. Safe to strip.',
    suggestedCodepoint: '(remove)',
    suggestedChar: '',
  },
  0xfeff: {
    name: 'BYTE ORDER MARK / ZWNBSP',
    category: 'zero-width',
    badge: 'BOM',
    issue: 'Stray BOM character inside text stream. Safe to strip.',
    suggestedCodepoint: '(remove)',
    suggestedChar: '',
  },
  0x00ad: {
    name: 'SOFT HYPHEN',
    category: 'zero-width',
    badge: 'SHY',
    issue: 'Hidden soft hyphen from PDF/Word copy-paste. Safe to strip.',
    suggestedCodepoint: '(remove)',
    suggestedChar: '',
  },
  0x2060: {
    name: 'WORD JOINER',
    category: 'zero-width',
    badge: 'WJ',
  },
  0x2066: { name: 'LEFT-TO-RIGHT ISOLATE', category: 'bidi-control', badge: 'LRI' },
  0x2067: { name: 'RIGHT-TO-LEFT ISOLATE', category: 'bidi-control', badge: 'RLI' },
  0x2068: { name: 'FIRST STRONG ISOLATE', category: 'bidi-control', badge: 'FSI' },
  0x2069: { name: 'POP DIRECTIONAL ISOLATE', category: 'bidi-control', badge: 'PDI' },
  0x202a: { name: 'LEFT-TO-RIGHT EMBEDDING', category: 'bidi-control', badge: 'LRE' },
  0x202b: { name: 'RIGHT-TO-LEFT EMBEDDING', category: 'bidi-control', badge: 'RLE' },
  0x202c: { name: 'POP DIRECTIONAL FORMATTING', category: 'bidi-control', badge: 'PDF' },
  0x202d: { name: 'LEFT-TO-RIGHT OVERRIDE', category: 'bidi-control', badge: 'LRO' },
  0x202e: { name: 'RIGHT-TO-LEFT OVERRIDE', category: 'bidi-control', badge: 'RLO' },
  0x200e: { name: 'LEFT-TO-RIGHT MARK', category: 'bidi-control', badge: 'LRM' },
  0x200f: { name: 'RIGHT-TO-LEFT MARK', category: 'bidi-control', badge: 'RLM' },
  0x061c: { name: 'ARABIC LETTER MARK', category: 'bidi-control', badge: 'ALM' },
  0x00a0: { name: 'NO-BREAK SPACE', category: 'whitespace', badge: 'NBSP' },
  0x0020: { name: 'SPACE', category: 'whitespace', badge: 'SP' },
  0x000a: { name: 'LINE FEED', category: 'whitespace', badge: 'LF' },
  0x000d: { name: 'CARRIAGE RETURN', category: 'whitespace', badge: 'CR' },
  0x0009: { name: 'HORIZONTAL TAB', category: 'whitespace', badge: 'TAB' },
};

export function inspectCodepoints(text: string): InspectedCodepoint[] {
  const chars = Array.from(text);
  return chars.map((char, index) => {
    const hex = char.codePointAt(0) ?? 0;
    const codepoint = formatCodepoint(hex);
    const known = KNOWN_CODEPOINT_META[hex];

    if (known) {
      return {
        index,
        char,
        codepoint,
        hex,
        name: known.name,
        category: known.category,
        badge: known.badge ?? null,
        issue: known.issue ?? null,
        suggestedCodepoint: known.suggestedCodepoint ?? null,
        suggestedChar: known.suggestedChar ?? null,
      };
    }

    if (isPresentationFormCode(hex)) {
      const base = char.normalize('NFKC');
      const baseCp = Array.from(base)
        .map((c) => formatCodepoint(c.codePointAt(0) ?? 0))
        .join('+');
      return {
        index,
        char,
        codepoint,
        hex,
        name: 'ARABIC PRESENTATION FORM GLYPH',
        category: 'presentation-form',
        badge: null,
        issue: 'Legacy visual glyph from broken PDF extraction. Normalize to logical Unicode.',
        suggestedCodepoint: baseCp,
        suggestedChar: base,
      };
    }

    if ((hex >= 0x064b && hex <= 0x065f) || hex === 0x0670 || (hex >= 0x06d6 && hex <= 0x06ed)) {
      return {
        index,
        char,
        codepoint,
        hex,
        name: 'ARABIC COMBINING DIACRITIC',
        category: 'diacritic',
        badge: null,
        issue: null,
        suggestedCodepoint: null,
        suggestedChar: null,
      };
    }

    if (
      (hex >= 0x30 && hex <= 0x39) ||
      (hex >= 0x06f0 && hex <= 0x06f9) ||
      (hex >= 0x0660 && hex <= 0x0669)
    ) {
      const scriptLabel =
        hex <= 0x39
          ? 'ASCII DIGIT'
          : hex >= 0x06f0
            ? 'EXTENDED ARABIC-INDIC (URDU) DIGIT'
            : 'ARABIC-INDIC DIGIT';
      return {
        index,
        char,
        codepoint,
        hex,
        name: `${scriptLabel} ${char}`,
        category: 'digit',
        badge: null,
        issue: null,
        suggestedCodepoint: null,
        suggestedChar: null,
      };
    }

    if ((hex >= 0x0600 && hex <= 0x06ff) || (hex >= 0x0750 && hex <= 0x077f)) {
      return {
        index,
        char,
        codepoint,
        hex,
        name: 'ARABIC / URDU / PERSIAN LETTER',
        category: 'rtl-letter',
        badge: null,
        issue: null,
        suggestedCodepoint: null,
        suggestedChar: null,
      };
    }

    if ((hex >= 0x41 && hex <= 0x5a) || (hex >= 0x61 && hex <= 0x7a)) {
      return {
        index,
        char,
        codepoint,
        hex,
        name: `LATIN LETTER ${char}`,
        category: 'ltr',
        badge: null,
        issue: null,
        suggestedCodepoint: null,
        suggestedChar: null,
      };
    }

    if (/[.,!?;:'"()[\]{}\-–—…/\\@#$%^&*+=<>~`]/.test(char)) {
      return {
        index,
        char,
        codepoint,
        hex,
        name: 'PUNCTUATION / SYMBOL',
        category: 'punctuation',
        badge: null,
        issue: null,
        suggestedCodepoint: null,
        suggestedChar: null,
      };
    }

    return {
      index,
      char,
      codepoint,
      hex,
      name: `UNICODE CHARACTER ${codepoint}`,
      category: 'other',
      badge: null,
      issue: null,
      suggestedCodepoint: null,
      suggestedChar: null,
    };
  });
}
