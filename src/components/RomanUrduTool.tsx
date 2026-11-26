import { useMemo, useState } from 'react';
import type { UiStrings } from '../i18n/strings';
import { DEFAULT_ROMAN_URDU_OPTIONS, transliterateRomanUrdu } from '../lib/romanUrdu';
import { SAMPLE_ROMAN_URDU } from '../lib/samples';
import type { RomanUrduOptions } from '../lib/types';
import { IconCopy } from './Icons';

interface RomanUrduToolProps {
  strings: UiStrings['romanUrdu'];
  onSendToSubtitles: (urduText: string) => void;
}

const DIGRAPH_CHIPS: ReadonlyArray<readonly [string, string]> = [
  ['kh', 'خ'],
  ['gh', 'غ'],
  ['sh', 'ش'],
  ['ch', 'چ'],
  ['ph', 'پھ'],
  ['th', 'تھ'],
  ['bh', 'بھ'],
  ['dh', 'دھ'],
  ['jh', 'جھ'],
  ['aa', 'آ / ا'],
  ['ee', 'ی'],
  ['oo', 'و'],
  ['[word]', 'LTR'],
];

export function RomanUrduTool({ strings, onSendToSubtitles }: RomanUrduToolProps) {
  const [input, setInput] = useState(SAMPLE_ROMAN_URDU);
  const [options, setOptions] = useState<RomanUrduOptions>(DEFAULT_ROMAN_URDU_OPTIONS);
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => transliterateRomanUrdu(input, options), [input, options]);

  const wordTokens = useMemo(
    () =>
      result.tokens.filter(
        (t) =>
          t.method === 'dictionary' ||
          t.method === 'phonetic-rule' ||
          t.method === 'preserved-ltr',
      ),
    [result.tokens],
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
            onClick={() => setInput(SAMPLE_ROMAN_URDU)}
          >
            {strings.loadSample}
          </button>
          {input.length > 0 && (
            <button type="button" className="btn btn-ghost" onClick={() => setInput('')}>
              {strings.clear}
            </button>
          )}
        </div>
      </div>

      <div className="kpi-grid kpi-grid-3">
        <div className="kpi-card">
          <span className="kpi-label">{strings.dictHits}</span>
          <strong className="kpi-value mono tone-pass">{result.dictionaryHits}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{strings.ruleHits}</span>
          <strong className="kpi-value mono">{result.ruleHits}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{strings.preservedLtr}</span>
          <strong className="kpi-value mono">{result.preservedTokens}</strong>
        </div>
      </div>

      <div className="card">
        <div className="options-bar options-bar-compact">
          <label className="check-row">
            <input
              type="checkbox"
              checked={options.convertPunctuation}
              onChange={(e) =>
                setOptions({ ...options, convertPunctuation: e.target.checked })
              }
            />
            <span>{strings.convertPunctuation}</span>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={options.applyBidiIsolates}
              onChange={(e) =>
                setOptions({ ...options, applyBidiIsolates: e.target.checked })
              }
            />
            <span>{strings.applyBidi}</span>
          </label>
        </div>
      </div>

      <div className="studio-two-col">
        <div className="card">
          <div className="card-header">
            <label htmlFor="roman-urdu-input" className="card-title">
              {strings.inputLabel}
            </label>
          </div>
          <textarea
            id="roman-urdu-input"
            className="code-textarea"
            rows={8}
            dir="ltr"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={strings.inputPlaceholder}
            spellCheck={false}
          />
          <p className="field-hint">{strings.hintText}</p>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">{strings.outputLabel}</span>
            <div className="action-row">
              <button
                type="button"
                className="btn btn-subtle btn-xs"
                disabled={!result.text.trim()}
                onClick={() => onSendToSubtitles(result.text)}
              >
                {strings.sendToSubtitles}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-xs"
                disabled={!result.text.trim()}
                onClick={handleCopy}
              >
                <IconCopy />
                <span>{copied ? strings.copied : strings.copyUrdu}</span>
              </button>
            </div>
          </div>
          <div className="repaired-output-box rtl-font-nastaliq" dir="rtl" aria-live="polite">
            {result.text || <span className="muted-meta">—</span>}
          </div>
        </div>
      </div>

      <div className="studio-two-col">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">{strings.digraphReference}</h3>
          </div>
          <div className="chip-grid" dir="ltr">
            {DIGRAPH_CHIPS.map(([latin, urdu]) => (
              <div key={latin} className="digraph-chip">
                <span className="mono">{latin}</span>
                <span className="muted-meta">-&gt;</span>
                <span className="rtl-font-naskh">{urdu}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">{strings.tokenBreakdown}</h3>
          </div>
          <div className="token-grid">
            {wordTokens.slice(0, 48).map((token, idx) => (
              <div key={`${token.source}-${idx}`} className="token-pill">
                <span className="mono token-src" dir="ltr">
                  {token.source}
                </span>
                <span className="rtl-font-naskh token-out" dir="auto">
                  {token.output}
                </span>
                <span
                  className={`token-kind mono ${
                    token.method === 'dictionary'
                      ? 'tone-pass'
                      : token.method === 'preserved-ltr'
                        ? 'tone-warn'
                        : ''
                  }`}
                >
                  {token.method === 'dictionary'
                    ? 'dict'
                    : token.method === 'preserved-ltr'
                      ? 'ltr'
                      : 'rule'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
