import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pluginsDir = resolve(__dirname, '..', 'plugins');

const VALID_TARGET_TOOLS = new Set(['subtitles', 'pdf-repair', 'unicode']);
const VALID_EXPORT_FORMATS = new Set(['srt', 'vtt', 'ass']);
const VALID_BIDI_MODES = new Set(['isolates', 'rlm-legacy', 'strip']);
const VALID_DIGIT_MODES = new Set(['keep', 'to-ascii', 'to-urdu', 'to-arabic']);
const VALID_HEH_MODES = new Set(['preserve', 'urdu-heh-goal']);
const VALID_TEH_MARBUTA_MODES = new Set(['preserve', 'heh-goal', 'teh']);
const VALID_PDF_MODES = new Set(['auto', 'visual-chars', 'word-order']);
const EMOJI_RE = /\p{Extended_Pictographic}/u;

function validatePlugin(raw, filename) {
  const errors = [];

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return ['Root JSON value must be an object.'];
  }

  const expectedId = filename.replace(/\.json$/i, '');
  if (typeof raw.id !== 'string' || !/^[a-z0-9-]+$/.test(raw.id)) {
    errors.push('Field "id" must be a kebab-case string.');
  } else if (raw.id !== expectedId) {
    errors.push(`Field "id" ("${raw.id}") must match filename ("${expectedId}").`);
  }

  if (typeof raw.name !== 'string' || raw.name.trim().length < 3) {
    errors.push('Field "name" must be a non-empty string (min 3 chars).');
  }
  if (typeof raw.nameUr !== 'string' || raw.nameUr.trim().length < 2) {
    errors.push('Field "nameUr" must be a non-empty Urdu label string.');
  }
  if (typeof raw.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(raw.version)) {
    errors.push('Field "version" must be semantic version (x.y.z).');
  }
  if (!VALID_TARGET_TOOLS.has(raw.targetTool)) {
    errors.push('Field "targetTool" must be one of: subtitles, pdf-repair, unicode.');
  }
  if (typeof raw.targetApp !== 'string' || raw.targetApp.trim().length < 2) {
    errors.push('Field "targetApp" must be a non-empty string.');
  }
  if (typeof raw.description !== 'string' || raw.description.trim().length < 10) {
    errors.push('Field "description" must be at least 10 characters.');
  }
  if (typeof raw.descriptionUr !== 'string' || raw.descriptionUr.trim().length < 6) {
    errors.push('Field "descriptionUr" must be at least 6 characters.');
  }

  if (raw.exportFormat !== undefined && !VALID_EXPORT_FORMATS.has(raw.exportFormat)) {
    errors.push('Field "exportFormat" must be one of: srt, vtt, ass.');
  }

  if (!raw.unicode || typeof raw.unicode !== 'object' || Array.isArray(raw.unicode)) {
    errors.push('Field "unicode" must be an object.');
  } else {
    if (raw.unicode.digits !== undefined && !VALID_DIGIT_MODES.has(raw.unicode.digits)) {
      errors.push('Invalid "unicode.digits" value.');
    }
    if (raw.unicode.hehMode !== undefined && !VALID_HEH_MODES.has(raw.unicode.hehMode)) {
      errors.push('Invalid "unicode.hehMode" value.');
    }
    if (
      raw.unicode.tehMarbutaMode !== undefined &&
      !VALID_TEH_MARBUTA_MODES.has(raw.unicode.tehMarbutaMode)
    ) {
      errors.push('Invalid "unicode.tehMarbutaMode" value.');
    }
  }

  if (!raw.bidi || typeof raw.bidi !== 'object' || Array.isArray(raw.bidi)) {
    errors.push('Field "bidi" must be an object.');
  } else if (raw.bidi.mode !== undefined && !VALID_BIDI_MODES.has(raw.bidi.mode)) {
    errors.push('Invalid "bidi.mode" value.');
  }

  if (raw.subtitleDefaults !== undefined) {
    const sd = raw.subtitleDefaults;
    if (!sd || typeof sd !== 'object' || Array.isArray(sd)) {
      errors.push('Field "subtitleDefaults" must be an object.');
    } else {
      if (typeof sd.maxCharsPerLine !== 'number' || sd.maxCharsPerLine < 16 || sd.maxCharsPerLine > 100) {
        errors.push('"subtitleDefaults.maxCharsPerLine" must be between 16 and 100.');
      }
      if (typeof sd.maxLines !== 'number' || sd.maxLines < 1 || sd.maxLines > 4) {
        errors.push('"subtitleDefaults.maxLines" must be between 1 and 4.');
      }
      if (typeof sd.maxCps !== 'number' || sd.maxCps < 8 || sd.maxCps > 40) {
        errors.push('"subtitleDefaults.maxCps" must be between 8 and 40.');
      }
      if (typeof sd.wrapLines !== 'boolean') {
        errors.push('"subtitleDefaults.wrapLines" must be a boolean.');
      }
    }
  }

  if (raw.pdfDefaults !== undefined) {
    const pd = raw.pdfDefaults;
    if (!pd || typeof pd !== 'object' || Array.isArray(pd)) {
      errors.push('Field "pdfDefaults" must be an object.');
    } else {
      if (!VALID_PDF_MODES.has(pd.mode)) {
        errors.push('Invalid "pdfDefaults.mode" value.');
      }
      if (typeof pd.keepLtrRunsForward !== 'boolean') {
        errors.push('"pdfDefaults.keepLtrRunsForward" must be a boolean.');
      }
      if (typeof pd.normalizeUnicode !== 'boolean') {
        errors.push('"pdfDefaults.normalizeUnicode" must be a boolean.');
      }
    }
  }

  if (EMOJI_RE.test(JSON.stringify(raw))) {
    errors.push('Plugin metadata must not contain emoji characters.');
  }

  return errors;
}

const files = readdirSync(pluginsDir)
  .filter((name) => name.endsWith('.json'))
  .sort();

if (files.length === 0) {
  console.error('FAIL: No plugin JSON files found in plugins/.');
  process.exit(1);
}

const seenIds = new Set();
let passed = 0;
let failed = 0;

for (const file of files) {
  const fullPath = join(pluginsDir, file);
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(fullPath, 'utf8'));
  } catch (err) {
    console.error(`FAIL  ${file}: Invalid JSON (${err.message})`);
    failed += 1;
    continue;
  }

  const errors = validatePlugin(parsed, file);
  if (parsed?.id && seenIds.has(parsed.id)) {
    errors.push(`Duplicate plugin id "${parsed.id}".`);
  }
  if (parsed?.id) {
    seenIds.add(parsed.id);
  }

  if (errors.length === 0) {
    console.log(`PASS  ${file} (${parsed.name} v${parsed.version})`);
    passed += 1;
  } else {
    console.error(`FAIL  ${file}:`);
    for (const msg of errors) {
      console.error(`      - ${msg}`);
    }
    failed += 1;
  }
}

console.log(`\nPlugin validation summary: ${passed}/${files.length} PASS`);
if (failed > 0) {
  process.exit(1);
}
