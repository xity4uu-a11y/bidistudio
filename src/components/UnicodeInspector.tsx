import { useMemo, useState } from 'react';
import type { UiStrings } from '../i18n/strings';
import { SAMPLE_INSPECTOR_TEXT } from '../lib/samples';
import {
  DEFAULT_UNICODE_OPTIONS,
  inspectCodepoints,
  normalizeUnicodeText,
} from '../lib/unicodeNormalizer';

interface UnicodeInspectorProps {
  strings: UiStrings['inspector'];
  text: string;
  onChangeText: (next: string) => void;
}

type InspectorFilter = 'all' | 'issues' | 'controls';

export function UnicodeInspector({ strings, text, onChangeText }: UnicodeInspectorProps) {
  const [filter, setFilter] = useState<InspectorFilter>('all');

  const inspected = useMemo(() => inspectCodepoints(text), [text]);

  const stats = useMemo(() => {
    let issues = 0;
    let bidi = 0;
    let zwnj = 0;
    for (const item of inspected) {
      if (item.issue) issues += 1;
      if (item.category === 'bidi-control') bidi += 1;
      if (item.hex === 0x200c) zwnj += 1;
    }
    return { total: inspected.length, issues, bidi, zwnj };
  }, [inspected]);

  const filtered = useMemo(() => {
    if (filter === 'issues') return inspected.filter((item) => item.issue !== null);
    if (filter === 'controls') {
      return inspected.filter(
        (item) => item.category === 'bidi-control' || item.category === 'zero-width',
      );
    }
    return inspected;
  }, [inspected, filter]);

  const handleFixAll = () => {
    const fixed = normalizeUnicodeText(text, DEFAULT_UNICODE_OPTIONS);
    onChangeText(fixed.text);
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
            disabled={stats.issues === 0}
            onClick={handleFixAll}
          >
            {strings.fixAll}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onChangeText(SAMPLE_INSPECTOR_TEXT)}
          >
            {strings.loadSample}
          </button>
          {text.length > 0 && (
            <button type="button" className="btn btn-ghost" onClick={() => onChangeText('')}>
              {strings.clear}
            </button>
          )}
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">{strings.totalChars}</span>
          <strong className="kpi-value mono">{stats.total}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{strings.issuesFound}</span>
          <strong className={`kpi-value mono ${stats.issues > 0 ? 'tone-fail' : 'tone-pass'}`}>
            {stats.issues}
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{strings.bidiControls}</span>
          <strong className="kpi-value mono">{stats.bidi}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{strings.zwnjCount}</span>
          <strong className="kpi-value mono tone-pass">{stats.zwnj}</strong>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <label htmlFor="inspector-input" className="card-title">
            {strings.inputLabel}
          </label>
        </div>
        <textarea
          id="inspector-input"
          className="code-textarea rtl-font-naskh"
          rows={3}
          dir="auto"
          value={text}
          onChange={(e) => onChangeText(e.target.value)}
          placeholder={strings.inputPlaceholder}
          spellCheck={false}
        />

        {inspected.length > 0 && (
          <div className="codepoint-ribbon" dir="ltr" aria-label="Codepoint sequence">
            {inspected.slice(0, 160).map((item) => (
              <span
                key={item.index}
                className={`cp-chip ${
                  item.issue
                    ? 'cp-chip-issue'
                    : item.category === 'bidi-control'
                      ? 'cp-chip-bidi'
                      : item.hex === 0x200c
                        ? 'cp-chip-zwnj'
                        : ''
                }`}
                title={`${item.codepoint} — ${item.name}`}
              >
                <span className="cp-chip-glyph rtl-font-naskh">
                  {item.badge ? `[${item.badge}]` : item.char}
                </span>
                <span className="cp-chip-hex mono">{item.codepoint}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div className="segmented-control" role="group" aria-label="Inspector filter">
            <button
              type="button"
              className={`seg-btn ${filter === 'all' ? 'is-active' : ''}`}
              onClick={() => setFilter('all')}
            >
              {strings.filterAll} ({stats.total})
            </button>
            <button
              type="button"
              className={`seg-btn ${filter === 'issues' ? 'is-active' : ''}`}
              onClick={() => setFilter('issues')}
            >
              {strings.filterIssues} ({stats.issues})
            </button>
            <button
              type="button"
              className={`seg-btn ${filter === 'controls' ? 'is-active' : ''}`}
              onClick={() => setFilter('controls')}
            >
              {strings.filterControls} ({stats.bidi + stats.zwnj})
            </button>
          </div>
        </div>

        <div className="table-scroll">
          <table className="inspector-table">
            <thead>
              <tr>
                <th>{strings.colIndex}</th>
                <th>{strings.colGlyph}</th>
                <th>{strings.colCodepoint}</th>
                <th>{strings.colName}</th>
                <th>{strings.colCategory}</th>
                <th>{strings.colStatus}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 250).map((item) => (
                <tr key={item.index} className={item.issue ? 'row-issue' : ''}>
                  <td className="mono muted-meta" dir="ltr">
                    {item.index}
                  </td>
                  <td className="glyph-cell">
                    {item.badge ? (
                      <span className="mono-badge" dir="ltr">
                        {item.badge}
                      </span>
                    ) : (
                      <span className="rtl-font-naskh glyph-large">{item.char}</span>
                    )}
                  </td>
                  <td className="mono" dir="ltr">
                    {item.codepoint}
                  </td>
                  <td className="mono-sm" dir="ltr">
                    {item.name}
                  </td>
                  <td>
                    <span className="mono-badge" dir="ltr">
                      {item.category}
                    </span>
                  </td>
                  <td>
                    {item.issue ? (
                      <div className="issue-cell">
                        <span className="status-pill pill-fail" dir="ltr">
                          {strings.suggestedFix}: {item.codepoint} -&gt; {item.suggestedCodepoint}
                        </span>
                        <span className="issue-desc">{item.issue}</span>
                      </div>
                    ) : (
                      <span className="status-pill pill-pass">{strings.statusOk}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
