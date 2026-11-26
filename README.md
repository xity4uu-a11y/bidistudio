![BidiStudio Banner](assets/banner.svg)

# BidiStudio

**A 100% browser-side RTL subtitle, Bidirectional (Bidi) text, and Unicode typography repair studio for Urdu, Arabic, and Persian creators.**

If you edit Urdu, Arabic, or Persian videos in Adobe Premiere Pro, CapCut, DaVinci Resolve, or VLC, you already know the daily friction: you finish subtitling a bilingual clip, import the `.srt`, and every trailing question mark jumps to the right edge of the sentence, English product names like `Premiere Pro 2026` or timestamps like `12:30` flip backward, and half your Nastaliq ligatures break because someone typed Arabic Kaf (`ك`, `U+0643`) or Arabic Yeh (`ي`, `U+064A`) instead of Urdu Keheh (`ک`, `U+06A9`) and Choti Ye (`ی`, `U+06CC`). And if you ever copy an Urdu or Arabic paragraph out of a PDF report, half the time it pastes completely backward (`۔ںیئالچ Report 2026 ںیم ودرا`).

BidiStudio puts all four fixes in one clean, zero-upload local workspace. Everything runs deterministically in your browser with React 19 and TypeScript — zero servers, zero external network calls, zero bytes uploaded.

---

### اردو خلاصہ (Urdu Overview)

**BidiStudio** اردو، عربی اور فارسی ویڈیو ایڈیٹرز، مترجمین اور محققین کے لیے ایک مکمل آف لائن براؤزر اسٹوڈیو ہے۔ پریمیئر پرو، کیپ کٹ، ڈاونچی ریزولو، وی ایل سی اور یوٹیوب میں اردو سب ٹائٹلز کے الٹے رموز اوقاف، درمیانی انگریزی الفاظ اور اعداد کی خرابی، عربی نما اردو حروف (`ك`، `ي`، `ى`)، اور پی ڈی ایف سے کاپی کیے گئے الٹے متن کو ایک کلک میں درست کریں۔ انٹرفیس میں **English** اور **اردو** دونوں زبانوں کی سہولت موجود ہے اور آپ کی کوئی بھی فائل انٹرنیٹ پر اپ لوڈ نہیں ہوتی۔

---

## Interface Preview

![BidiStudio Workspace Preview](assets/demo-studio.svg)

## Core Capabilities

### 1. RTL Subtitle Repair Studio (`.srt`, `.vtt`, `.ass`)
- **Dual Bidi Compatibility Modes:**
  - **Unicode Isolates (`RLI` `U+2067` / `LRI` `U+2066` / `PDI` `U+2069`):** Standards-compliant UAX #9 isolation for YouTube, modern browsers, macOS, iOS, and WebVTT players.
  - **Premiere Pro / CapCut / VLC Legacy (`RLE` `U+202B` + `RLM` `U+200F` or `RLM`/`LRM` Only):** Engineered specifically for desktop and mobile NLEs that ignore newer Unicode isolate controls or render missing-glyph boxes.
- **Embedded LTR Protection:** Automatically detects English phrases (`Premiere Pro 2026`, `DaVinci Resolve 19`), URLs, handles (`@bidistudio`), currencies (`$49`, `PKR 2,500`), timestamps (`12:30`), and phone numbers (`+92-300-1234567`) inside RTL lines and keeps multi-word LTR phrases in true left-to-right reading order.
- **Trailing Punctuation Anchoring:** Locks `.`, `۔`, `?`, `؟`, `!`, `,`, and `،` cleanly at the visual end of RTL lines instead of jumping to the line start.
- **Timing, Pacing & Balanced Wrapping:** Millisecond time-shifter (`+/- ms` with safe `0ms` floor clamping), reading-speed (CPS) and overlap validator, balanced two-line RTL splitter (measuring visible characters while ignoring invisible bidi marks), live 16:9 Nastaliq/Naskh video-frame preview, and export to `.srt`, `.vtt`, or `.ass` (with RTL Encoding `178` and Nastaliq/Naskh style headers).

### 2. Urdu / Arabic / Persian Unicode Normalizer
- Replaces lookalike codepoints that break Nastaliq shaping and `Ctrl+F` search:
  - Arabic Kaf `U+0643` (`ك`) & Swash Kaf `U+06AA` (`ڪ`) -> Urdu Keheh `U+06A9` (`ک`)
  - Arabic Yeh `U+064A` (`ي`) & Alef Maksura `U+0649` (`ى`) -> Urdu Choti Ye `U+06CC` (`ی`)
  - Arabic Heh `U+0647` (`ه`) & `U+06C0` (`ۀ`) -> Urdu Heh Goal `U+06C1` (`ہ`) cleanup
  - Misplaced word-initial Do-chashmi He (`U+06BE`) cleanup while strictly preserving valid Urdu aspirated consonants (`بھ`, `پھ`, `تھ`, `ٹھ`, `جھ`, `چھ`, `دھ`, `ڈھ`, `ڑھ`, `کھ`, `گھ`)
  - Decomposes Arabic Presentation Forms (`U+FB50`–`U+FEFC`) extracted from legacy PDFs back into clean logical letters
- Strips stray zero-width junk (`U+200B` ZWSP, `U+FEFF` BOM, `U+00AD` soft hyphen) while **strictly preserving legitimate ZWNJ (`U+200C`)** inside Urdu compound words like `خوب‌صورت` and `می‌ں`.
- Optional digit conversion across ASCII (`0-9`), Urdu/Persian (`۰-۹`), and Arabic-Indic (`٠-٩`), plus context-aware Urdu punctuation conversion that never corrupts decimals (`1,250.50`) or URLs.
- Emits an exact per-rule codepoint audit report (`U+0643 -> U+06A9 x7`, etc.).

### 3. Broken PDF Copy-Paste Repair
- Automatically detects visually reversed RTL text (`۔ںیئالچ Report 2026 ںیم ودرا`) and Arabic Presentation Form glyph runs (`ﻥﺎﺘﺴﮐﺎﭘ`) copied out of PDF viewers.
- Segments lines into RTL spans and intact LTR tokens so reversing the visual order restores clean logical Urdu/Arabic (`پاکستان کی تفصیلی رپورٹ https://archive.example/urdu پر دیکھیں۔`) while keeping URLs, currency (`$12,500`), phone numbers, and multi-word English phrases (`Report 2026`) forward, keeping diacritics attached to base letters, and mirroring paired brackets.
- Also supports word-order-only reversal and bottom-to-top column line reversal.

### 4. Offline Roman-Urdu to Urdu Transliterator & Unicode Inspector
- **Offline Roman-Urdu Composer:** Deterministic phonetic engine backed by 260+ curated everyday Urdu dictionary words plus digraph rules (`kh->خ`, `gh->غ`, `sh->ش`, `ch->چ`, `ph->پھ`, `th->تھ`, `bh->بھ`, `dh->دھ`, `jh->جھ`) and `[bracket]` escapes to keep literal English software names intact. One click sends drafted Urdu captions straight into the Subtitle Studio.
- **Unicode & Bidi Inspector:** Codepoint-by-codepoint visual ribbon and diagnostic table revealing hidden `RLI`, `LRI`, `PDI`, `RLM`, `LRM`, `ZWNJ`, `ZWSP`, `BOM`, Presentation Forms, and Arabic lookalike warnings with 1-click repair.

## Built-in Presets (`plugins/`)

All 5 NLE and typography presets are validated JSON files loaded directly by the workspace:

| Preset ID | Target App | Bidi Mode | Key Settings |
| --- | --- | --- | --- |
| `premiere-pro-urdu-srt` | Adobe Premiere Pro / DaVinci Resolve | `rlm-legacy` (`rle-rlm`) | 40 chars/line, Kaf/Yeh/Heh fix, ZWNJ preserved, `.srt` |
| `capcut-mobile-rtl` | CapCut Mobile / Reels / Shorts | `rlm-legacy` (`rlm-only`) | 28 chars/line, 18 CPS pacing, ASCII digits, `.srt` |
| `youtube-nastaliq-vtt` | YouTube / HTML5 WebVTT Players | `isolates` (`RLI`/`LRI`) | 42 chars/line, Urdu punctuation, Nastaliq ZWNJ, `.vtt` |
| `pdf-broken-urdu-repair` | Acrobat / Chrome / Legacy InPage PDFs | `isolates` | Auto visual-char reversal, Presentation Forms fix |
| `arabic-to-urdu-strict` | Nastaliq Publishing / Search / ASS | `isolates` | Strict Kaf/Yeh/Heh/Teh Marbuta, Urdu digits (`۰-۹`), `.ass` |

## Quick Start

### Local Development

```bash
git clone https://github.com/xity4uu-a11y/bidistudio.git
cd bidistudio
npm install
npm run dev
```

### Verification & Production Build

```bash
npm run validate-plugins   # Validates all 5 JSON presets in plugins/
npm run typecheck          # Strict TypeScript check (tsc --noEmit)
npm test                   # Runs Vitest suite across all core engines & presets
npm run build              # Produces static bundle in dist/ with relative ./assets/ paths
```

### Docker (Static Nginx Deployment)

```bash
docker build -t bidistudio .
docker run --rm -p 8080:80 bidistudio
```

## Architecture

```text
bidistudio/
├── assets/
│   ├── banner.svg                 # Monochrome architectural header visual
│   └── demo-studio.svg            # Studio layout preview visual
├── ci/
│   └── ci.yml                     # Portable CI verification pipeline
├── plugins/                       # 5 validated NLE & typography JSON presets
├── scripts/
│   └── validate-plugins.mjs       # Strict schema + filename + emoji check for presets
├── src/
│   ├── components/                # Header, SubtitleStudio, PdfRepairTool, RomanUrduTool, UnicodeInspector
│   ├── i18n/strings.ts            # Complete English & Urdu (اردو) interface copy
│   ├── lib/
│   │   ├── unicodeNormalizer.ts   # Urdu/Arabic/Persian normalizer, audit & codepoint inspector
│   │   ├── bidiFixer.ts           # UAX #9 isolates, NLE legacy RLE/RLM, PDF reversal recovery
│   │   ├── subtitles.ts           # .srt/.vtt/.ass parser, time-shifter, balanced wrapper, CPS checks
│   │   ├── romanUrdu.ts           # Offline 260+ word dictionary + phonetic digraph engine
│   │   ├── pluginSchema.ts        # Runtime preset schema validation & Vite glob loader
│   │   └── samples.ts             # Built-in realistic bilingual SRT, PDF, Roman-Urdu & inspector fixtures
│   ├── App.tsx                    # Bilingual Light/Dark workspace shell
│   └── styles.css                 # Minimalist monochrome CSS tokens + Nastaliq/Naskh font stacks
└── tests/                         # Vitest test suites covering all engines & presets
```

## Security & Privacy Guarantees

- **Zero uploads:** All subtitle files, PDF snippets, and notes stay strictly in browser memory.
- **Zero external requests:** No Google Fonts CDN calls, no analytics beacons, no remote APIs.
- **Safe DOM rendering:** Zero `dangerouslySetInnerHTML`, zero `innerHTML`, zero `eval`.

## License

MIT — see [LICENSE](LICENSE).
