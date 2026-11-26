import { useMemo, useState } from 'react';
import type { UiStrings } from '../i18n/strings';
import { repairReversedRtlText } from '../lib/bidiFixer';
import { SAMPLE_BROKEN_PDF_TEXT } from '../lib/samples';
import type { BidiMode, PdfRepairMode, PdfRepairOptions } from '../lib/types';
import { IconCopy } from './Icons';

interface PdfRepairToolProps {
  strings: UiStrings['pdfRepair'];
  options: PdfRepairOptions;
  onChangeOptions: (next: PdfRepairOptions) => void;
  onInspectText: (text: string) => void;
}

export function PdfRepairTool({
  strings,
  options,
  onChangeOptions,
  onInspectText,
}: PdfRepairToolProps) {
  const [rawText, setRawText] = useState(SAMPLE_BROKEN_PDF_TEXT);
  const [copied, setCopied] = useState(false);

  const result = useMemo(
    () => repairReversedRtlText(rawText, options),
    [rawText, options],
  );

  const handleCopy = async () => {
    if (!result.text) return;
    try {
      await navigator.clipboard.writeText(result.text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <section className="tool-panel" aria-label={strings.title}>
      <div className="panel-intro">
        <div>
          <h2 className="panel-title">{strings.title}</h2>
          <p className="panel-subtitle">{strings.subtitle}</p>
        </div>
        <div className="action-row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setRawText(SAMPLE_BROKEN_PDF_TEXT)}
          >
            {strings.loadSample}
          </button>
          {rawText.length > 0 && (
            <button type="button" className="btn btn-ghost" onClick={() => setRawText('')}>
              {strings.clear}
            </button>
          )}
        </div>
      </div>

      <div className="kpi-grid kpi-grid-5">
        <div className="kpi-card">
          <span className="kpi-label">{strings.detectedLabel}</span>
          <strong className="kpi-value-sm mono" dir="ltr">
            {result.detectedMode}
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{strings.confidenceLabel}</span>
          <strong className="kpi-value mono" dir="ltr">
            {Math.round(result.confidence * 100)}%
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{strings.presentationFormsLabel}</span>
          <strong className={`kpi-value mono ${result.presentationFormsFixed > 0 ? 'tone-pass' : ''}`}>
            {result.presentationFormsFixed}
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{strings.ltrRunsLabel}</span>
          <strong className="kpi-value mono">{result.ltrRunsPreserved}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{strings.unicodeFixesLabel}</span>
          <strong className="kpi-value mono">{result.unicodeChanges}</strong>
        </div>
      </div>

      <div className="card">
        <div className="options-bar">
          <label className="field-stack">
            <span className="field-label">{strings.modeLabel}</span>
            <select
              className="select-input"
              value={options.mode}
              onChange={(e) =>
                onChangeOptions({ ...options, mode: e.target.value as PdfRepairMode })
              }
            >
              <option value="auto">{strings.modeAuto}</option>
              <option value="visual-chars">{strings.modeVisualChars}</option>
              <option value="word-order">{strings.modeWordOrder}</option>
            </select>
          </label>

          <label className="field-stack">
            <span className="field-label">{strings.applyBidiLabel}</span>
            <select
              className="select-input"
              value={options.applyBidi ?? 'none'}
              onChange={(e) =>
                onChangeOptions({
                  ...options,
                  applyBidi: e.target.value as BidiMode | 'none',
                })
              }
            >
              <option value="none">{strings.bidiNone}</option>
              <option value="isolates">{strings.bidiIsolates}</option>
              <option value="rlm-legacy">{strings.bidiRlm}</option>
            </select>
          </label>

          <div className="check-stack">
            <label className="check-row">
              <input
                type="checkbox"
                checked={options.keepLtrRunsForward}
                onChange={(e) =>
                  onChangeOptions({ ...options, keepLtrRunsForward: e.target.checked })
                }
              />
              <span>{strings.keepLtrForward}</span>
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={options.normalizeUnicode}
                onChange={(e) =>
                  onChangeOptions({ ...options, normalizeUnicode: e.target.checked })
                }
              />
              <span>{strings.normalizeUrdu}</span>
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={Boolean(options.reverseLineOrder)}
                onChange={(e) =>
                  onChangeOptions({ ...options, reverseLineOrder: e.target.checked })
                }
              />
              <span>{strings.reverseLines}</span>
            </label>
          </div>
        </div>
      </div>

      <div className="studio-two-col">
        <div className="card">
          <div className="card-header">
            <label htmlFor="pdf-raw-input" className="card-title">
              {strings.rawLabel}
            </label>
            <span className="mono muted-meta" dir="ltr">
              {rawText.length} ch
            </span>
          </div>
          <textarea
            id="pdf-raw-input"
            className="code-textarea rtl-font-naskh"
            rows={10}
            dir="auto"
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={strings.rawPlaceholder}
            spellCheck={false}
          />
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">{strings.repairedLabel}</span>
            <div className="action-row">
              <button
                type="button"
                className="btn btn-subtle btn-xs"
                disabled={!result.text}
                onClick={() => onInspectText(result.text)}
              >
                {strings.sendToInspector}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-xs"
                disabled={!result.text}
                onClick={handleCopy}
              >
                <IconCopy />
                <span>{copied ? strings.copied : strings.copyRepaired}</span>
              </button>
            </div>
          </div>
          <div className="repaired-output-box rtl-font-nastaliq" dir="rtl" aria-live="polite">
            {result.text || <span className="muted-meta">—</span>}
          </div>
        </div>
      </div>
    </section>
  );
}
