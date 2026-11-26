import { useMemo, useRef, useState } from 'react';
import type { UiStrings } from '../i18n/strings';
import { SAMPLE_URDU_SRT } from '../lib/samples';
import {
  detectSubtitleFormat,
  exportAss,
  exportSrt,
  exportVtt,
  formatSrtTimecode,
  parseSubtitles,
  processSubtitles,
} from '../lib/subtitles';
import type {
  BidiMode,
  DigitMode,
  LegacyBidiStyle,
  SubtitleFormat,
  SubtitleProcessOptions,
} from '../lib/types';
import { IconCopy, IconDownload, IconUpload } from './Icons';

interface SubtitleStudioProps {
  strings: UiStrings['subtitles'];
  sourceText: string;
  sourceFilename: string;
  options: SubtitleProcessOptions;
  assFontName: string;
  onChangeSource: (text: string, filename?: string) => void;
  onChangeOptions: (next: SubtitleProcessOptions) => void;
  onInspectText: (text: string) => void;
}

function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function SubtitleStudio({
  strings,
  sourceText,
  sourceFilename,
  options,
  assFontName,
  onChangeSource,
  onChangeOptions,
  onInspectText,
}: SubtitleStudioProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewFont, setPreviewFont] = useState<'nastaliq' | 'naskh'>('nastaliq');
  const [activeCueIdx, setActiveCueIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const detectedFormat: SubtitleFormat = useMemo(
    () => detectSubtitleFormat(sourceText, sourceFilename),
    [sourceText, sourceFilename],
  );

  const parsedCues = useMemo(
    () => parseSubtitles(sourceText, detectedFormat),
    [sourceText, detectedFormat],
  );

  const result = useMemo(
    () => processSubtitles(parsedCues, options),
    [parsedCues, options],
  );

  const clampedCueIdx =
    result.diffs.length === 0 ? 0 : Math.min(activeCueIdx, result.diffs.length - 1);
  const activeDiff = result.diffs[clampedCueIdx];

  const baseName = useMemo(() => {
    const clean = sourceFilename.replace(/\.(srt|vtt|ass|ssa|txt)$/i, '').trim();
    return clean || 'bidistudio-repaired';
  }, [sourceFilename]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    onChangeSource(text, file.name);
    setActiveCueIdx(0);
    e.target.value = '';
  };

  const handleCopySrt = async () => {
    if (result.cues.length === 0) return;
    try {
      await navigator.clipboard.writeText(exportSrt(result.cues));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  };

  const updateUnicode = (patch: Partial<SubtitleProcessOptions['unicode']>) => {
    onChangeOptions({
      ...options,
      unicode: { ...options.unicode, ...patch },
    });
  };

  const updateBidi = (patch: Partial<SubtitleProcessOptions['bidi']>) => {
    onChangeOptions({
      ...options,
      bidi: { ...options.bidi, ...patch },
    });
  };

  return (
    <section className="tool-panel" aria-label={strings.title}>
      <div className="panel-intro">
        <div>
          <h2 className="panel-title">{strings.title}</h2>
          <p className="panel-subtitle">{strings.subtitle}</p>
        </div>
        <div className="action-row">
          <input
            ref={fileInputRef}
            type="file"
            accept=".srt,.vtt,.ass,.ssa,.txt"
            className="sr-only"
            onChange={handleFileUpload}
          />
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <IconUpload />
            <span>{strings.uploadFile}</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              onChangeSource(SAMPLE_URDU_SRT, 'sample-urdu-bilingual.srt');
              setActiveCueIdx(0);
            }}
          >
            {strings.loadSample}
          </button>
          {sourceText.length > 0 && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                onChangeSource('', '');
                setActiveCueIdx(0);
              }}
            >
              {strings.clear}
            </button>
          )}
        </div>
      </div>

      {/* KPI metrics bar */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">{strings.statsCues}</span>
          <strong className="kpi-value mono">{result.cues.length}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{strings.statsUnicodeFixes}</span>
          <strong className={`kpi-value mono ${result.totalUnicodeChanges > 0 ? 'tone-pass' : ''}`}>
            {result.totalUnicodeChanges}
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{strings.statsLtrIsolated}</span>
          <strong className="kpi-value mono">{result.totalEmbeddedLtrRuns}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{strings.statsWarnings}</span>
          <strong className={`kpi-value mono ${result.totalWarnings > 0 ? 'tone-warn' : 'tone-pass'}`}>
            {result.totalWarnings}
          </strong>
        </div>
      </div>

      <div className="studio-two-col">
        {/* Left column: source editor & settings */}
        <div className="stack-md">
          <div className="card">
            <div className="card-header">
              <label htmlFor="subtitle-source" className="card-title">
                {strings.sourceInputLabel}
              </label>
              <div className="badge-row">
                <span className="mono-badge" dir="ltr">
                  .{detectedFormat}
                </span>
                {sourceFilename && (
                  <span className="muted-meta mono" dir="ltr">
                    {sourceFilename}
                  </span>
                )}
              </div>
            </div>
            <textarea
              id="subtitle-source"
              className="code-textarea rtl-font-naskh"
              rows={9}
              value={sourceText}
              onChange={(e) => onChangeSource(e.target.value)}
              placeholder={strings.sourcePlaceholder}
              spellCheck={false}
            />
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">{strings.bidiModeLabel}</h3>
            </div>
            <div className="form-grid">
              <select
                className="select-input full-width"
                value={options.bidi.mode}
                onChange={(e) => updateBidi({ mode: e.target.value as BidiMode })}
                aria-label={strings.bidiModeLabel}
              >
                <option value="isolates">{strings.bidiIsolates}</option>
                <option value="rlm-legacy">{strings.bidiRlmLegacy}</option>
                <option value="strip">{strings.bidiStrip}</option>
              </select>

              {options.bidi.mode === 'rlm-legacy' && (
                <label className="field-inline">
                  <span className="field-label">{strings.legacyStyleLabel}</span>
                  <select
                    className="select-input"
                    value={options.bidi.legacyStyle ?? 'rle-rlm'}
                    onChange={(e) =>
                      updateBidi({ legacyStyle: e.target.value as LegacyBidiStyle })
                    }
                  >
                    <option value="rle-rlm">{strings.legacyRleRlm}</option>
                    <option value="rlm-only">{strings.legacyRlmOnly}</option>
                  </select>
                </label>
              )}

              <label className="check-row">
                <input
                  type="checkbox"
                  checked={options.bidi.isolateEmbeddedLtr}
                  onChange={(e) => updateBidi({ isolateEmbeddedLtr: e.target.checked })}
                />
                <span>{strings.isolateLtr}</span>
              </label>

              <label className="check-row">
                <input
                  type="checkbox"
                  checked={options.bidi.anchorTrailingPunctuation}
                  onChange={(e) => updateBidi({ anchorTrailingPunctuation: e.target.checked })}
                />
                <span>{strings.anchorPunctuation}</span>
              </label>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">{strings.unicodeFixesHeading}</h3>
            </div>
            <div className="form-grid">
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={options.unicode.fixArabicKaf && options.unicode.fixArabicYeh}
                  onChange={(e) =>
                    updateUnicode({
                      fixArabicKaf: e.target.checked,
                      fixArabicYeh: e.target.checked,
                      fixAlefMaksura: e.target.checked,
                    })
                  }
                />
                <span>{strings.fixKafYeh}</span>
              </label>

              <label className="check-row">
                <input
                  type="checkbox"
                  checked={options.unicode.hehMode === 'urdu-heh-goal'}
                  onChange={(e) =>
                    updateUnicode({
                      hehMode: e.target.checked ? 'urdu-heh-goal' : 'preserve',
                    })
                  }
                />
                <span>{strings.fixHehGoal}</span>
              </label>

              <label className="check-row">
                <input
                  type="checkbox"
                  checked={options.unicode.stripZeroWidthJunk}
                  onChange={(e) => updateUnicode({ stripZeroWidthJunk: e.target.checked })}
                />
                <span>{strings.stripZeroWidth}</span>
              </label>

              <label className="check-row">
                <input
                  type="checkbox"
                  checked={options.unicode.preserveZwnj}
                  onChange={(e) => updateUnicode({ preserveZwnj: e.target.checked })}
                />
                <span>{strings.preserveZwnj}</span>
              </label>

              <label className="check-row">
                <input
                  type="checkbox"
                  checked={options.unicode.normalizeUrduPunctuation}
                  onChange={(e) =>
                    updateUnicode({ normalizeUrduPunctuation: e.target.checked })
                  }
                />
                <span>{strings.urduPunctuation}</span>
              </label>

              <label className="field-inline">
                <span className="field-label">{strings.digitsLabel}</span>
                <select
                  className="select-input"
                  value={options.unicode.digits}
                  onChange={(e) => updateUnicode({ digits: e.target.value as DigitMode })}
                >
                  <option value="keep">{strings.digitsKeep}</option>
                  <option value="to-ascii">{strings.digitsAscii}</option>
                  <option value="to-urdu">{strings.digitsUrdu}</option>
                  <option value="to-arabic">{strings.digitsArabic}</option>
                </select>
              </label>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">{strings.timingAndWrapHeading}</h3>
            </div>
            <div className="form-grid">
              <div className="field-inline">
                <label htmlFor="time-shift-input" className="field-label">
                  {strings.timeShiftMs}
                </label>
                <div className="stepper-group" dir="ltr">
                  <button
                    type="button"
                    className="btn btn-subtle btn-xs mono"
                    onClick={() =>
                      onChangeOptions({ ...options, timeShiftMs: options.timeShiftMs - 500 })
                    }
                  >
                    -500
                  </button>
                  <input
                    id="time-shift-input"
                    type="number"
                    step={50}
                    className="number-input mono"
                    value={options.timeShiftMs}
                    onChange={(e) =>
                      onChangeOptions({
                        ...options,
                        timeShiftMs: Number.parseInt(e.target.value, 10) || 0,
                      })
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-subtle btn-xs mono"
                    onClick={() =>
                      onChangeOptions({ ...options, timeShiftMs: options.timeShiftMs + 500 })
                    }
                  >
                    +500
                  </button>
                </div>
              </div>

              <label className="check-row">
                <input
                  type="checkbox"
                  checked={options.wrapLines}
                  onChange={(e) => onChangeOptions({ ...options, wrapLines: e.target.checked })}
                />
                <span>{strings.wrapLines}</span>
              </label>

              <div className="split-inputs">
                <label className="field-stack">
                  <span className="field-label">{strings.maxCharsPerLine}</span>
                  <input
                    type="number"
                    min={18}
                    max={80}
                    className="number-input mono"
                    value={options.maxCharsPerLine}
                    onChange={(e) =>
                      onChangeOptions({
                        ...options,
                        maxCharsPerLine: Math.max(18, Number.parseInt(e.target.value, 10) || 42),
                      })
                    }
                  />
                </label>

                <label className="field-stack">
                  <span className="field-label">{strings.maxCps}</span>
                  <input
                    type="number"
                    min={10}
                    max={35}
                    className="number-input mono"
                    value={options.maxCps}
                    onChange={(e) =>
                      onChangeOptions({
                        ...options,
                        maxCps: Math.max(10, Number.parseInt(e.target.value, 10) || 20),
                      })
                    }
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Right column: live video preview, export bar, audit, and before/after cue list */}
        <div className="stack-md">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">{strings.previewHeading}</h3>
              <div className="segmented-control" role="group" aria-label="Preview font stack">
                <button
                  type="button"
                  className={`seg-btn ${previewFont === 'nastaliq' ? 'is-active' : ''}`}
                  onClick={() => setPreviewFont('nastaliq')}
                >
                  {strings.fontNastaliq}
                </button>
                <button
                  type="button"
                  className={`seg-btn ${previewFont === 'naskh' ? 'is-active' : ''}`}
                  onClick={() => setPreviewFont('naskh')}
                >
                  {strings.fontNaskh}
                </button>
              </div>
            </div>

            <div className="video-frame" aria-live="polite">
              <div className="video-frame-hud" dir="ltr">
                <span>1920 x 1080</span>
                <span>
                  {activeDiff
                    ? `${formatSrtTimecode(activeDiff.processed.startMs)} -> ${formatSrtTimecode(activeDiff.processed.endMs)}`
                    : '00:00:00,000 -> 00:00:00,000'}
                </span>
              </div>
              <div className="video-safe-area">
                {activeDiff ? (
                  <div
                    className={`video-subtitle-box ${previewFont === 'nastaliq' ? 'rtl-font-nastaliq' : 'rtl-font-naskh'}`}
                    dir="rtl"
                  >
                    {activeDiff.processed.text.split('\n').map((line, i) => (
                      <div key={i}>{line}</div>
                    ))}
                  </div>
                ) : (
                  <div className="video-empty-caption">{strings.emptyState}</div>
                )}
              </div>
            </div>

            {result.diffs.length > 0 && activeDiff && (
              <div className="preview-footer">
                <div className="scrubber-controls">
                  <button
                    type="button"
                    className="btn btn-subtle btn-xs"
                    disabled={clampedCueIdx === 0}
                    onClick={() => setActiveCueIdx((i) => Math.max(0, i - 1))}
                  >
                    {strings.prevCue}
                  </button>
                  <span className="mono muted-meta" dir="ltr">
                    {strings.cueLabel} {clampedCueIdx + 1} / {result.diffs.length}
                  </span>
                  <button
                    type="button"
                    className="btn btn-subtle btn-xs"
                    disabled={clampedCueIdx >= result.diffs.length - 1}
                    onClick={() =>
                      setActiveCueIdx((i) => Math.min(result.diffs.length - 1, i + 1))
                    }
                  >
                    {strings.nextCue}
                  </button>
                </div>
                <div className="badge-row" dir="ltr">
                  <span
                    className={`status-pill ${activeDiff.metrics.cps > options.maxCps ? 'pill-warn' : 'pill-pass'}`}
                  >
                    {activeDiff.metrics.cps} CPS
                  </span>
                  <span className="mono-badge">{activeDiff.metrics.durationSec}s</span>
                  <span className="mono-badge">{activeDiff.metrics.maxLineLength} ch</span>
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">{strings.exportHeading}</h3>
              {result.audit.preservedZwnjCount > 0 && (
                <span className="status-pill pill-pass mono">
                  {result.audit.preservedZwnjCount} {strings.zwnjPreserved}
                </span>
              )}
            </div>
            <div className="export-row">
              <button
                type="button"
                className="btn btn-primary"
                disabled={result.cues.length === 0}
                onClick={() => downloadTextFile(`${baseName}-fixed.srt`, exportSrt(result.cues))}
              >
                <IconDownload />
                <span>{strings.exportSrt}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={result.cues.length === 0}
                onClick={() =>
                  downloadTextFile(
                    `${baseName}-fixed.vtt`,
                    exportVtt(result.cues, 'Repaired locally by BidiStudio'),
                  )
                }
              >
                <IconDownload />
                <span>{strings.exportVtt}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={result.cues.length === 0}
                onClick={() =>
                  downloadTextFile(
                    `${baseName}-fixed.ass`,
                    exportAss(result.cues, { fontName: assFontName }),
                  )
                }
              >
                <IconDownload />
                <span>{strings.exportAss}</span>
              </button>
              <button
                type="button"
                className="btn btn-subtle"
                disabled={result.cues.length === 0}
                onClick={handleCopySrt}
              >
                <IconCopy />
                <span>{copied ? strings.copied : strings.copyOutput}</span>
              </button>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">{strings.auditHeading}</h3>
            </div>
            {result.audit.rules.length === 0 ? (
              <p className="empty-inline">{strings.auditEmpty}</p>
            ) : (
              <ul className="audit-list">
                {result.audit.rules.map((rule) => (
                  <li key={rule.ruleId} className="audit-item">
                    <div className="audit-item-main">
                      <span className="audit-rule-name">{rule.label}</span>
                      <span className="mono muted-meta" dir="ltr">
                        {rule.fromCodepoint} -&gt; {rule.toCodepoint}
                      </span>
                    </div>
                    <span className="mono-badge" dir="ltr">
                      x{rule.count}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">{strings.diffHeading}</h3>
              <span className="muted-meta mono" dir="ltr">
                {result.diffs.length} {strings.statsCues}
              </span>
            </div>

            {result.diffs.length === 0 ? (
              <p className="empty-inline">{strings.emptyState}</p>
            ) : (
              <div className="cue-diff-list">
                {result.diffs.map((item, idx) => (
                  <article
                    key={item.processed.index}
                    className={`cue-diff-item ${idx === clampedCueIdx ? 'is-selected' : ''}`}
                    onClick={() => setActiveCueIdx(idx)}
                  >
                    <div className="cue-diff-meta">
                      <span className="mono cue-index" dir="ltr">
                        #{item.processed.index} · {formatSrtTimecode(item.processed.startMs)} -&gt;{' '}
                        {formatSrtTimecode(item.processed.endMs)}
                      </span>
                      <div className="badge-row">
                        <span
                          className={`status-pill ${item.metrics.cps > options.maxCps ? 'pill-warn' : 'pill-neutral'}`}
                          dir="ltr"
                        >
                          {item.metrics.cps} CPS
                        </span>
                        {item.unicodeChanges > 0 && (
                          <span className="status-pill pill-pass" dir="ltr">
                            +{item.unicodeChanges} cp
                          </span>
                        )}
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspectText(item.processed.text);
                          }}
                        >
                          {strings.inspectCue}
                        </button>
                      </div>
                    </div>

                    <div className="diff-compare">
                      <div className="diff-row">
                        <span className="diff-tag">{strings.beforeLabel}</span>
                        <div className="diff-text rtl-font-naskh" dir="auto">
                          {item.original.text}
                        </div>
                      </div>
                      <div className="diff-row diff-row-after">
                        <span className="diff-tag">{strings.afterLabel}</span>
                        <div className="diff-text rtl-font-naskh" dir="rtl">
                          {item.processed.text}
                        </div>
                      </div>
                    </div>

                    {item.metrics.warnings.length > 0 && (
                      <div className="warning-stack">
                        {item.metrics.warnings.map((w) => (
                          <span key={w.code} className="warning-line">
                            {w.message}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
