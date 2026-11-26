import type { UiLocale, UiStrings } from '../i18n/strings';
import type { PresetPlugin } from '../lib/types';
import {
  IconInspector,
  IconKeyboard,
  IconMoon,
  IconPdfRepair,
  IconShieldLocal,
  IconSubtitles,
  IconSun,
} from './Icons';

export type StudioTab = 'subtitles' | 'pdf-repair' | 'roman-urdu' | 'inspector';

interface HeaderProps {
  strings: UiStrings;
  locale: UiLocale;
  theme: 'light' | 'dark';
  activeTab: StudioTab;
  presets: PresetPlugin[];
  selectedPresetId: string;
  onSelectTab: (tab: StudioTab) => void;
  onToggleLocale: () => void;
  onToggleTheme: () => void;
  onSelectPreset: (presetId: string) => void;
}

export function Header({
  strings,
  locale,
  theme,
  activeTab,
  presets,
  selectedPresetId,
  onSelectTab,
  onToggleLocale,
  onToggleTheme,
  onSelectPreset,
}: HeaderProps) {
  const tabs: Array<{ id: StudioTab; label: string; icon: React.ReactNode }> = [
    { id: 'subtitles', label: strings.tabs.subtitles, icon: <IconSubtitles /> },
    { id: 'pdf-repair', label: strings.tabs.pdfRepair, icon: <IconPdfRepair /> },
    { id: 'roman-urdu', label: strings.tabs.romanUrdu, icon: <IconKeyboard /> },
    { id: 'inspector', label: strings.tabs.inspector, icon: <IconInspector /> },
  ];

  return (
    <header className="studio-header">
      <div className="studio-header-top">
        <div className="brand-group">
          <div className="brand-mark" aria-hidden="true">
            <span className="brand-mark-ltr">LR</span>
            <span className="brand-mark-divider">/</span>
            <span className="brand-mark-rtl">RL</span>
          </div>
          <div className="brand-copy">
            <div className="brand-title-row">
              <h1 className="brand-title">{strings.appName}</h1>
              <span className="offline-pill">
                <IconShieldLocal />
                <span>{strings.offlineBadge}</span>
              </span>
            </div>
            <p className="brand-tagline">{strings.tagline}</p>
          </div>
        </div>

        <div className="header-controls">
          {presets.length > 0 && (
            <label className="preset-picker">
              <span className="control-micro-label">{strings.presetsLabel}</span>
              <select
                className="select-input"
                value={selectedPresetId}
                onChange={(e) => onSelectPreset(e.target.value)}
                aria-label={strings.presetsLabel}
              >
                <option value="">{strings.presetNone}</option>
                {presets.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {locale === 'ur' ? `${preset.nameUr} (${preset.targetApp})` : `${preset.name} — ${preset.targetApp}`}
                  </option>
                ))}
              </select>
            </label>
          )}

          <button
            type="button"
            className="btn btn-subtle"
            onClick={onToggleLocale}
            title="Switch Interface Language"
          >
            <span className={locale === 'en' ? 'rtl-font-naskh' : ''}>{strings.langSwitchLabel}</span>
          </button>

          <button
            type="button"
            className="btn btn-subtle"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? strings.themeLight : strings.themeDark}
          >
            {theme === 'dark' ? <IconSun /> : <IconMoon />}
            <span>{theme === 'dark' ? strings.themeLight : strings.themeDark}</span>
          </button>
        </div>
      </div>

      <nav className="studio-tabs" role="tablist" aria-label="BidiStudio tools">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`studio-tab ${isActive ? 'is-active' : ''}`}
              onClick={() => onSelectTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
