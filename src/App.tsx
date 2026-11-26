import { useEffect, useMemo, useState } from 'react';
import { Header, type StudioTab } from './components/Header';
import { PdfRepairTool } from './components/PdfRepairTool';
import { RomanUrduTool } from './components/RomanUrduTool';
import { SubtitleStudio } from './components/SubtitleStudio';
import { UnicodeInspector } from './components/UnicodeInspector';
import { UI_STRINGS, type UiLocale } from './i18n/strings';
import { DEFAULT_BIDI_OPTIONS, DEFAULT_PDF_REPAIR_OPTIONS } from './lib/bidiFixer';
import { loadBuiltinPresets } from './lib/pluginSchema';
import { SAMPLE_INSPECTOR_TEXT, SAMPLE_URDU_SRT } from './lib/samples';
import { DEFAULT_SUBTITLE_PROCESS_OPTIONS } from './lib/subtitles';
import type { PdfRepairOptions, SubtitleProcessOptions } from './lib/types';
import { DEFAULT_UNICODE_OPTIONS } from './lib/unicodeNormalizer';

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = window.localStorage.getItem('bidistudio-theme');
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // Storage unavailable
  }
  return 'light';
}

function getInitialLocale(): UiLocale {
  try {
    const saved = window.localStorage.getItem('bidistudio-locale');
    if (saved === 'ur' || saved === 'en') return saved;
  } catch {
    // Storage unavailable
  }
  return 'en';
}

export function App() {
  const presets = useMemo(() => loadBuiltinPresets(), []);
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [locale, setLocale] = useState<UiLocale>(getInitialLocale);
  const [activeTab, setActiveTab] = useState<StudioTab>('subtitles');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('');

  const [subtitleSource, setSubtitleSource] = useState<string>(SAMPLE_URDU_SRT);
  const [subtitleFilename, setSubtitleFilename] = useState<string>('sample-urdu-bilingual.srt');
  const [subtitleOptions, setSubtitleOptions] = useState<SubtitleProcessOptions>(
    DEFAULT_SUBTITLE_PROCESS_OPTIONS,
  );
  const [assFontName, setAssFontName] = useState<string>('Jameel Noori Nastaleeq');

  const [pdfOptions, setPdfOptions] = useState<PdfRepairOptions>(DEFAULT_PDF_REPAIR_OPTIONS);
  const [inspectorText, setInspectorText] = useState<string>(SAMPLE_INSPECTOR_TEXT);

  const strings = UI_STRINGS[locale];
  const activePreset = useMemo(
    () => presets.find((p) => p.id === selectedPresetId) ?? null,
    [presets, selectedPresetId],
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('bidistudio-theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ur' ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem('bidistudio-locale', locale);
    } catch {
      // Ignore storage errors
    }
  }, [locale]);

  const handleSelectPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    const preset = presets.find((p) => p.id === presetId);
    if (!preset) return;

    setSubtitleOptions((prev) => ({
      ...prev,
      unicode: { ...DEFAULT_UNICODE_OPTIONS, ...preset.unicode },
      bidi: { ...DEFAULT_BIDI_OPTIONS, ...preset.bidi },
      maxCharsPerLine: preset.subtitleDefaults?.maxCharsPerLine ?? prev.maxCharsPerLine,
      maxLines: preset.subtitleDefaults?.maxLines ?? prev.maxLines,
      maxCps: preset.subtitleDefaults?.maxCps ?? prev.maxCps,
      wrapLines: preset.subtitleDefaults?.wrapLines ?? prev.wrapLines,
    }));

    if (preset.subtitleDefaults?.assFontName) {
      setAssFontName(preset.subtitleDefaults.assFontName);
    }

    if (preset.pdfDefaults) {
      setPdfOptions((prev) => ({
        ...prev,
        ...preset.pdfDefaults,
      }));
    }

    if (preset.targetTool === 'pdf-repair') {
      setActiveTab('pdf-repair');
    } else if (preset.targetTool === 'subtitles') {
      setActiveTab('subtitles');
    }
  };

  const handleInspectText = (text: string) => {
    setInspectorText(text);
    setActiveTab('inspector');
  };

  const handleSendRomanUrduToSubtitles = (urduText: string) => {
    const lines = urduText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    if (lines.length === 0) return;

    const generatedSrt = lines
      .map((line, i) => {
        const startSec = i * 4 + 1;
        const endSec = startSec + 3;
        const fmt = (sec: number) =>
          `00:${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')},000`;
        return `${i + 1}\n${fmt(startSec)} --> ${fmt(endSec)}\n${line}`;
      })
      .join('\n\n');

    setSubtitleSource(`${generatedSrt}\n`);
    setSubtitleFilename('roman-urdu-draft.srt');
    setActiveTab('subtitles');
  };

  return (
    <div className="studio-shell">
      <Header
        strings={strings}
        locale={locale}
        theme={theme}
        activeTab={activeTab}
        presets={presets}
        selectedPresetId={selectedPresetId}
        onSelectTab={setActiveTab}
        onToggleLocale={() => setLocale((l) => (l === 'en' ? 'ur' : 'en'))}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        onSelectPreset={handleSelectPreset}
      />

      {activePreset && (
        <div className="preset-banner">
          <div className="preset-banner-copy">
            <strong className="preset-banner-title">
              {locale === 'ur' ? activePreset.nameUr : activePreset.name}
            </strong>
            <span className="muted-meta">
              {locale === 'ur' ? activePreset.descriptionUr : activePreset.description}
            </span>
          </div>
          <span className="mono-badge" dir="ltr">
            {activePreset.targetApp} · v{activePreset.version}
          </span>
        </div>
      )}

      <main className="studio-main">
        {activeTab === 'subtitles' && (
          <SubtitleStudio
            strings={strings.subtitles}
            sourceText={subtitleSource}
            sourceFilename={subtitleFilename}
            options={subtitleOptions}
            assFontName={assFontName}
            onChangeSource={(text, filename) => {
              setSubtitleSource(text);
              if (filename !== undefined) {
                setSubtitleFilename(filename);
              }
            }}
            onChangeOptions={(next) => {
              setSubtitleOptions(next);
              setSelectedPresetId('');
            }}
            onInspectText={handleInspectText}
          />
        )}

        {activeTab === 'pdf-repair' && (
          <PdfRepairTool
            strings={strings.pdfRepair}
            options={pdfOptions}
            onChangeOptions={(next) => {
              setPdfOptions(next);
              setSelectedPresetId('');
            }}
            onInspectText={handleInspectText}
          />
        )}

        {activeTab === 'roman-urdu' && (
          <RomanUrduTool
            strings={strings.romanUrdu}
            onSendToSubtitles={handleSendRomanUrduToSubtitles}
          />
        )}

        {activeTab === 'inspector' && (
          <UnicodeInspector
            strings={strings.inspector}
            text={inspectorText}
            onChangeText={setInspectorText}
          />
        )}
      </main>

      <footer className="studio-footer">
        <span>{strings.footer.privacyNote}</span>
        <span className="mono" dir="ltr">
          {strings.footer.localProcessing}
        </span>
      </footer>
    </div>
  );
}
