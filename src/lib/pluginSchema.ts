import type { PresetPlugin } from './types';

export interface PluginValidationResult {
  valid: boolean;
  errors: string[];
}

const VALID_TARGET_TOOLS = new Set(['subtitles', 'pdf-repair', 'unicode']);
const VALID_EXPORT_FORMATS = new Set(['srt', 'vtt', 'ass']);
const VALID_BIDI_MODES = new Set(['isolates', 'rlm-legacy', 'strip']);
const VALID_DIGIT_MODES = new Set(['keep', 'to-ascii', 'to-urdu', 'to-arabic']);
const VALID_HEH_MODES = new Set(['preserve', 'urdu-heh-goal']);
const VALID_TEH_MARBUTA_MODES = new Set(['preserve', 'heh-goal', 'teh']);
const VALID_PDF_MODES = new Set(['auto', 'visual-chars', 'word-order']);

export function validatePresetPlugin(raw: unknown): PluginValidationResult {
  const errors: string[] = [];

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, errors: ['Plugin must be a JSON object.'] };
  }

  const obj = raw as Record<string, unknown>;

  if (typeof obj.id !== 'string' || !/^[a-z0-9-]+$/.test(obj.id)) {
    errors.push('Field "id" must be a non-empty kebab-case string.');
  }
  if (typeof obj.name !== 'string' || obj.name.trim().length < 3) {
    errors.push('Field "name" must be a non-empty string (min 3 chars).');
  }
  if (typeof obj.nameUr !== 'string' || obj.nameUr.trim().length < 2) {
    errors.push('Field "nameUr" must be a non-empty Urdu label string.');
  }
  if (typeof obj.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(obj.version)) {
    errors.push('Field "version" must follow semantic versioning (e.g. "1.0.0").');
  }
  if (typeof obj.targetTool !== 'string' || !VALID_TARGET_TOOLS.has(obj.targetTool)) {
    errors.push('Field "targetTool" must be one of: subtitles, pdf-repair, unicode.');
  }
  if (typeof obj.targetApp !== 'string' || obj.targetApp.trim().length < 2) {
    errors.push('Field "targetApp" must be a non-empty string.');
  }
  if (typeof obj.description !== 'string' || obj.description.trim().length < 10) {
    errors.push('Field "description" must be a descriptive string (min 10 chars).');
  }
  if (typeof obj.descriptionUr !== 'string' || obj.descriptionUr.trim().length < 6) {
    errors.push('Field "descriptionUr" must be a descriptive Urdu string.');
  }

  if (obj.exportFormat !== undefined) {
    if (typeof obj.exportFormat !== 'string' || !VALID_EXPORT_FORMATS.has(obj.exportFormat)) {
      errors.push('Field "exportFormat" must be one of: srt, vtt, ass.');
    }
  }

  if (!obj.unicode || typeof obj.unicode !== 'object' || Array.isArray(obj.unicode)) {
    errors.push('Field "unicode" must be an object.');
  } else {
    const u = obj.unicode as Record<string, unknown>;
    if (u.digits !== undefined && !VALID_DIGIT_MODES.has(String(u.digits))) {
      errors.push('Field "unicode.digits" must be one of: keep, to-ascii, to-urdu, to-arabic.');
    }
    if (u.hehMode !== undefined && !VALID_HEH_MODES.has(String(u.hehMode))) {
      errors.push('Field "unicode.hehMode" must be one of: preserve, urdu-heh-goal.');
    }
    if (u.tehMarbutaMode !== undefined && !VALID_TEH_MARBUTA_MODES.has(String(u.tehMarbutaMode))) {
      errors.push('Field "unicode.tehMarbutaMode" must be one of: preserve, heh-goal, teh.');
    }
  }

  if (!obj.bidi || typeof obj.bidi !== 'object' || Array.isArray(obj.bidi)) {
    errors.push('Field "bidi" must be an object.');
  } else {
    const b = obj.bidi as Record<string, unknown>;
    if (b.mode !== undefined && !VALID_BIDI_MODES.has(String(b.mode))) {
      errors.push('Field "bidi.mode" must be one of: isolates, rlm-legacy, strip.');
    }
  }

  if (obj.subtitleDefaults !== undefined) {
    if (!obj.subtitleDefaults || typeof obj.subtitleDefaults !== 'object' || Array.isArray(obj.subtitleDefaults)) {
      errors.push('Field "subtitleDefaults" must be an object when present.');
    } else {
      const sd = obj.subtitleDefaults as Record<string, unknown>;
      if (typeof sd.maxCharsPerLine !== 'number' || sd.maxCharsPerLine < 16 || sd.maxCharsPerLine > 100) {
        errors.push('Field "subtitleDefaults.maxCharsPerLine" must be a number between 16 and 100.');
      }
      if (typeof sd.maxLines !== 'number' || sd.maxLines < 1 || sd.maxLines > 4) {
        errors.push('Field "subtitleDefaults.maxLines" must be a number between 1 and 4.');
      }
      if (typeof sd.maxCps !== 'number' || sd.maxCps < 8 || sd.maxCps > 40) {
        errors.push('Field "subtitleDefaults.maxCps" must be a number between 8 and 40.');
      }
      if (typeof sd.wrapLines !== 'boolean') {
        errors.push('Field "subtitleDefaults.wrapLines" must be a boolean.');
      }
    }
  }

  if (obj.pdfDefaults !== undefined) {
    if (!obj.pdfDefaults || typeof obj.pdfDefaults !== 'object' || Array.isArray(obj.pdfDefaults)) {
      errors.push('Field "pdfDefaults" must be an object when present.');
    } else {
      const pd = obj.pdfDefaults as Record<string, unknown>;
      if (!VALID_PDF_MODES.has(String(pd.mode))) {
        errors.push('Field "pdfDefaults.mode" must be one of: auto, visual-chars, word-order.');
      }
      if (typeof pd.keepLtrRunsForward !== 'boolean') {
        errors.push('Field "pdfDefaults.keepLtrRunsForward" must be a boolean.');
      }
      if (typeof pd.normalizeUnicode !== 'boolean') {
        errors.push('Field "pdfDefaults.normalizeUnicode" must be a boolean.');
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

const pluginModules = import.meta.glob('../../plugins/*.json', {
  eager: true,
  import: 'default',
});

export function loadBuiltinPresets(): PresetPlugin[] {
  const presets: PresetPlugin[] = [];
  for (const mod of Object.values(pluginModules)) {
    const validation = validatePresetPlugin(mod);
    if (validation.valid) {
      presets.push(mod as PresetPlugin);
    }
  }
  return presets.sort((a, b) => a.id.localeCompare(b.id));
}
