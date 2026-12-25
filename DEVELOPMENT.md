# EV Banger development guide

[Back to EV Banger](README.md)

## Live environments

| Environment | Git branch | Live site |
| --- | --- | --- |
| Production · stable release | [`main`](https://github.com/bigju38/evbanger/tree/main) | [evbanger.pages.dev](https://evbanger.pages.dev) |
| Staging · test upcoming changes | [`staging`](https://github.com/bigju38/evbanger/tree/staging) | [staging-evbanger.pages.dev](https://staging-evbanger.pages.dev) |

## Run locally

From the repository root, run the following command with Python 3.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [the dashboard](http://localhost:8080/), choose **Demo** and press **Start**. The automatic cycle accelerates, cruises, brakes and returns to idle. Hold **Accelerate** or **Brake** for manual control. Demo works without location access.

Choose **GPS** or **Demo** to return from the full-page settings. Open **Settings** beside GPS and Demo (the sliders icon on narrow screens). Choose Deutsch, English, Español, Français, Italiano, Nederlands, Português or 日本語 and choose one of fourteen gauge previews. Pink and Orange use dark backgrounds. Carbon, Ion, Pulse, Eclipse and neon yellow Solar each have a light counterpart. Midnight and Snow use white and black accents respectively. The release number appears next to the Settings title. Changes take effect immediately. The first visit uses the first supported browser language, falling back to English.

Under **Settings → Speed and distance**, choose **km/h** (default, trip in km) or **mph** (trip in miles). Switching units preserves the trip and only changes the display. Acceleration stays in m/s². One mile equals exactly 1,609.344 metres.

The browser stores language, units, dashboard, theme, neon intensity, animations, engine, driving mode, exhaust and volume under `evbanger.*` in localStorage for this site. Clearing site data or leaving private browsing can erase these choices. If storage is blocked, the controls still work until reload. Tracking and playback always require a fresh start.

## GPS and audio

For a phone or car, serve the contents of `dist/` over HTTPS with JavaScript MIME types for `.mjs` files. The localhost address works only on the computer running the server. Some devices offer a separate **Enable motion sensor** button after the first valid speed reading. Motion access is optional. Press **Stop** to end tracking and sound.

- [Speed estimation](dist/driving/tracker.mjs) and the [transmission](dist/driving/transmission.mjs) use native speed when available and estimate it from successive positions when necessary. Motion readings can supplement GPS updates after calibration.
- [Location handling](dist/driving/gps.mjs) combines continuous tracking with single readings if updates stall.
- [Audio synthesis](dist/audio/synth.mjs) generates sound locally with Web Audio. An AudioWorklet renders the signal where available. Older browsers can use a ScriptProcessor fallback.

## Troubleshooting and contributions

- **No sound** — Start Demo, unmute the dashboard, then check media volume and the selected audio source on both devices.
- **No speed** — Check HTTPS and location permissions in both the operating system and the browser. A stationary device may need several fixes. Demo works without GPS.
- **Sound stops** — Bring the app back to the foreground and press Start while parked.

Report reproducible issues through GitHub Issues with the release number in Settings, device, browser, mode, audio route and reproduction steps. Remove locations, account names and other personal details from screenshots and logs.

EVBanger contributors maintain the project. Follow the [project conventions](AGENTS.md) and run the [checks below](#tests) before opening a pull request.

## Branching and releases

Target `staging` for changes. Use the [staging site](#live-environments) to test each deployment. Verify the version in Settings and test the preview before approving a release. The two sites have separate browser preferences and GPS permissions.

After explicit approval, open a pull request from `staging` to `main` and choose **Create a merge commit** to preserve shared history. Keep `staging` after merging. Before starting the next change, synchronize it from a clean checkout.

```sh
git fetch origin
git switch staging
git merge --ff-only origin/staging
git merge --ff-only origin/main
git push origin staging
```

If the branches have diverged, merge `main` into `staging` and rerun checks. Use the same approach to bring back urgent production fixes. Never force-push either branch.

## Architecture and extensions

The source is the deployable `dist/` directory. Serve that directory as the site root. The [session controller](dist/app.mjs) connects driving state, dashboard and audio. The [audio output adapter](dist/audio/output.mjs) sends stable IDs and numeric controls to the same renderer on both audio paths.

### Translations

Keep matching keys and named placeholders across [all languages](dist/locales/). Mark text with `data-i18n` and accessible names with `data-aria`. Use `t(key, values)` for messages and `number(value, digits)` for decimals. To add a language, set its nativeName in a new dictionary and register it in [i18n.mjs](dist/ui/i18n.mjs). Add a decorative `flag-<code>` SVG symbol in `dist/index.html`. The picker uses the catalog order and the native name from each dictionary. Use BCP 47 base language tags while translations are shared across regions. Browser preferences such as en-US and fr-CA resolve to en and fr.

### Sound plugins

Each module in [audio/sounds](dist/audio/sounds/) exports a preset. Copy a preset, give it a unique ID and a localized `sound.<id>` entry in each dictionary, then import it in [sounds.mjs](dist/audio/sounds.mjs) and add it to the ordered list. The menu and audio thread read that list. For example, a milder sport preset could export the following object.

```js
export default { id: 'touring', family: 'v8', brightness: 0.4 }
```

V8 presets support brightness, weight and boost. Inline-six presets support turboMix and orbit. These parameters range from 0 to 1 and default to zero.

For a new firing pattern, use `family: 'engine'` with a `create(rate)` factory returning a sample function of speed (m/s), load, brake, filtered air noise, RPM and gear. Keep state inside the factory. See [Boxer Rally](dist/audio/sounds/boxer.mjs) for a shared combustion model and [Mazda 787B](dist/audio/sounds/mazda.mjs) for a custom one. Use `family: 'ambient'` for sounds that bypass torque cuts, like [Reactor](dist/audio/sounds/reactor.mjs).

An optional `gearbox` preset sets idle RPM, RPM per km/h in each gear, the Sport shift point at demo acceleration and the upshift cut in seconds. See [Rallye 2](dist/audio/sounds/rallye2.mjs). Both the dashboard and audio use the same transmission.

For an effect after the common engine filter, add `createEffect(rate)` to the preset. Return `update(control, enabled)` to read block-level inputs and report whether the effect needs processing, and `sample(engine, rpm, load, noise, air)` for sample processing. Each factory owns its state, including any fade when the preset is deselected. The mixer calls effects in catalog order. See [Aristo ST](dist/audio/sounds/aristo-st.mjs) and [Nitrous Overdrive](dist/audio/sounds/nitrous.mjs).

### Driving

[Demo](dist/driving/demo.mjs) generates synthetic speed, acceleration and distance. [Transmission](dist/driving/transmission.mjs) applies the same gearbox model to Demo and GPS and owns the drive-mode IDs and default.

### Exhaust modes

Add an independent entry to [exhaust.mjs](dist/audio/exhaust.mjs) with an ID and a pure `opening(demand, resistance, rpm)` function returning 0 to 1. Add an `exhaust.<id>` label to each dictionary. Demand is shaped throttle load. Resistance is squared normalized road speed. EngineSynth smooths valve changes. Keep IDs stable because the browser saves them.

### Instrument layouts

The first catalog entry (Vector) is the fallback for new and unavailable preferences. Register a stable ID and a drawing function in [the dashboard catalog](dist/ui/dashboards/index.mjs) and add a `dashboard.<id>` label to each dictionary. The [display controller](dist/ui/dashboard.mjs) manages the preview gallery, full screen and saved choice. Mount each layout with a view that supports resize, draw and preview. The four canvas layouts reuse their drawing function for previews. [Original](dist/ui/dashboards/original.mjs) uses HTML readouts and draws its preview from the same dial face. Render from shared telemetry and the theme palette. Keep sensor polling and audio outside the renderer.

### Themes

Keep shared defaults in [base.css](dist/ui/themes/base.css) and color overrides in [palettes.css](dist/ui/themes/palettes.css). Add each new palette ID to the [theme catalog](dist/ui/themes/index.mjs) and every language dictionary. The picker builds previews from the catalog, with Carbon first as the default. The page and canvas share the palette. Canvas colors must resolve to valid CSS colors when read from computed styles.

## Tests

Run with Node.js 22 or later. No package installation is required.

```sh
node --test --test-concurrency=1 tests/*.test.mjs
node tests/perf.mjs
```

The benchmark measures rendering time for 128-sample blocks at 48 kHz and response to a load change. It excludes sensor delay, browser scheduling and audio hardware latency.

The browser suite for UI, browser API and module changes uses a loopback server and simulated GPS. Install Chromium separately and set `CHROMIUM` to its executable path if it differs from `/usr/bin/chromium`.

```sh
npm install --no-save --package-lock=false playwright-core@1.56.1
node tests/browser.mjs
```

It exercises the real AudioWorklet, demo, GPS recovery, dashboard selection, full-screen exit, mute, language changes, responsive settings, saved choices and storage failures. Check on a physical device for audio quality, actual permissions and GPS latency.
