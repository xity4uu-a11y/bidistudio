# Contributing to BidiStudio

Thank you for helping improve Urdu, Arabic, and Persian RTL tooling. Whether you are adding an NLE preset, refining phonetic Roman-Urdu dictionary entries, or fixing a Unicode edge case, contributions are welcome.

## Development Setup

```bash
npm install
npm run dev
```

## Verification Checks

Before opening a pull request, run the full local check suite:

```bash
npm run validate-plugins
npm run typecheck
npm test
npm run build
```

## Adding a Community Preset Plugin

Presets live in `plugins/<kebab-case-id>.json`. Every preset must:

1. Match its filename to the `id` field (`plugins/davinci-resolve-arabic.json` -> `"id": "davinci-resolve-arabic"`).
2. Include both English (`name`, `description`) and Urdu (`nameUr`, `descriptionUr`) labels.
3. Specify `targetTool` (`"subtitles"`, `"pdf-repair"`, or `"unicode"`), `unicode` options, and `bidi` options.
4. Pass `npm run validate-plugins` and `npm test` with zero warnings.

## Engineering & Privacy Guidelines

- **100% browser-side processing:** Never introduce telemetry, external font CDNs, analytics, or backend uploads.
- **Safe rendering:** Never use `dangerouslySetInnerHTML`, `innerHTML`, or `eval`.
- **Clean typography:** Preserve valid `U+200C` (ZWNJ) and Urdu aspirated Do-chashmi He (`U+06BE`) across all text transforms.
- **Bilingual care:** Keep interface updates mirrored cleanly in `src/i18n/strings.ts` for both English and Urdu (`اردو`).
