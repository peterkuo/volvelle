# Volvelle

A tactile paper-and-brass concentric rotary slide rule (volvelle) for phones, tablets and desktops — **100% offline, zero external CDNs, zero data uploads**.

- **Live site**: https://peterkuo.github.io/volvelle/
- **Directory**: https://peterkuo.github.io/webApps/
- **Status**: `v001 · Beta`

## Features

Spin the outer charcoal cardstock ring or inner parchment wheel directly with your thumb or mouse wheel. Smooth damped inertia, optional synthesized cardstock/brass detent clicks, and a mechanical brass latch lock keep ratios aligned without popping up a keyboard.

1. **Travel FX (Offline Manual Baseline)** — Logarithmic circular slide rule spanning 1 decade with scale multipliers (`×1` to `×10K`). Edit your own currency pair and manual rate completely offline (no live network calls).
2. **Shoe Sizes** — Standard reference mapping across EU, CM/JP, UK, US Men's, and US Women's.
3. **Clothing Sizes** — Tops (`XXS`–`3XL` / EU / JP / US / UK / Chest cm) and Waist (`26"`–`40"` / EU / JP / cm).
4. **Temperature** — Exact `°C` ↔ `°F` (`−40°C` to `260°C`, with `30°` brass stop gap), Kelvin readout, oven Gas Mark hints, and quick landmark chips (`−18°C`, `0°C`, `37°C`, `100°C`, `180°C`).
5. **Baking Cups ↔ Grams** — Logarithmic density slide rule for 12 common ingredients (flours, sugars, butter, water/milk, honey, oats, cocoa, oil, rice), fraction cues (`⅛`–`¾`), US `237 ml` / Metric `240 ml` cup preference, plus `oz`, `ml`, and `tbsp` readouts.

Unlock the brass latch (**Free**) to rotate the outer and inner discs independently — set custom FX rates, bake with custom ingredient densities, or apply a calibration offset to shoes or an oven.

## Keyboard Shortcuts

- `←` / `→`: Rotate dial (`Shift` for larger steps)
- `L`: Toggle brass latch lock
- `1`–`5`: Switch dials (`FX`, `Shoe`, `Cloth`, `Temp`, `Bake`)
- `?`: Open Help, Preferences & Share
- `Esc`: Close dialog
- `Ctrl+S` / `⌘S`: Download portable offline HTML

## Install & Offline Use

- **iPhone / iPad (Safari)**: Tap **Share** → **Add to Home Screen** → **Add**.
- **Android (Chrome)**: Open **⋮** → **Install** or **Add to Home screen**.
- **Portable Offline HTML**: Open **?** → **Download offline HTML** (or press `Ctrl+S` / `⌘S`). The single downloaded file keeps working offline and never auto-updates.
- **Updates**: Browser visits check for updates automatically on load. Installed home-screen copies update only when you tap **Check for updates and install** inside **?**.

## Privacy & Analytics

- All preferences, custom FX baselines, and dial angles remain strictly in your browser's `localStorage`. Zero accounts, zero cloud sync, zero live FX requests.
- Only the public GitHub Pages site sends one anonymous GoatCounter page-view ping per load with a fixed path (`/volvelle/`) and title (`volvelle`). URL parameters, fragments, custom rates, and offline HTML usage are never sent.

## Limits & Disclaimers

- Exchange rates are **manual offline baselines** and are never fetched live.
- Shoe and clothing conversion tables are general reference guides; actual sizing varies by brand and fit.

## Languages

Full primary support in English (`en`) and Traditional Chinese (`zh-TW`), plus localized interface labels across all 18 supported languages (`en`, `zh-TW`, `zh-CN`, `ja`, `ko`, `es`, `pt`, `fr`, `de`, `it`, `ru`, `tr`, `ar`, `hi`, `bn`, `id`, `vi`, `th`), with RTL layout for Arabic (`ar`).

## Local Development

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author & License

I write under the pen name **TaiOne**, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they'll bring Taiwan a little closer to your heart.

MIT License — see [LICENSE](./LICENSE).
