# EV Banger

**Quiet EV. Your choice of engine.**

[⚡ **Launch EV Banger →**](https://evbanger.pages.dev) · [☕ Buy me a coffee](https://ko-fi.com/evbanger) · [Changelog](CHANGELOG.md) · [MIT License](LICENSE)

Miss the sound of shifting gears in your electric car? EV Banger plays a simulated engine through the cabin speakers. Choose a smooth inline-six or a growling V8 and hear the revs climb, dip with each gear change and fall as you slow down.

Your browser uses GPS updates to estimate speed and acceleration. A simulated six-speed gearbox drives the sound and tachometer. Everything runs locally, with no installation, account or connection to the car’s electronics.

![Pulse dashboard in Demo with speed, gear, engine RPM, acceleration and trip distance](docs/dashboard.png)

## Live environments

| Environment | Git branch | Live site |
| --- | --- | --- |
| Production · stable release | [`main`](https://github.com/bigju38/evbanger/tree/main) | [evbanger.pages.dev](https://evbanger.pages.dev) |
| Staging · test upcoming changes | [`staging`](https://github.com/bigju38/evbanger/tree/staging) | [staging-evbanger.pages.dev](https://staging-evbanger.pages.dev) |

## Try it in a car

Set up **while parked** and start at low volume. **Try the built-in car browser first** if it supports location and audio. It can play directly through the cabin speakers without the extra Bluetooth delay.

| Setup | How to listen | What to expect |
| --- | --- | --- |
| Built-in car browser | Open the site on the dashboard and select **Demo → Start** to check playback. | The browser needs Web Audio. Some vehicles restrict location access, audio or browser use while moving. Respect those restrictions. |
| Phone and Bluetooth | Pair the phone for media audio, select Bluetooth as the car’s audio source, then open the site on the phone and start Demo. | The phone runs the simulator and supplies GPS. Bluetooth carries the sound to the speakers and can add delay. |

For a trip, choose **GPS → Start** and grant location access. Keep the page in the foreground. Hiding the tab or locking the screen can stop the session. Press **Stop** to end it. The simulated engine uses browser location data and does not read the vehicle’s powertrain.

## Performance and responsiveness

The sound can only react to movement once the browser reports it. **GPS update frequency matters.** If the browser supplies one reading per second, a change in speed just after a reading can take nearly a second to register. Update intervals vary by device, browser and signal conditions. Where supported, motion sensors can help fill the gaps after calibration.

Try **Demo** while parked to check audio without GPS. If Demo responds quickly but GPS mode lags, compare location updates on the dashboard and phone. A phone with more frequent updates can feel faster overall, even with Bluetooth.

## Dashboards

While parked, tap the current dashboard name above the instruments on the left. Pick a preview to change the layout without interrupting GPS, Demo or sound. The layout is independent of the color theme, language and speed units.

![Dashboard gallery showing Original, Twin GT, Pulse, Apex and Vector](docs/gallery.png)

| Dashboard | Instruments |
| --- | --- |
| Original (default) | Illuminated tachometer with a fading needle trail, digital speed, acceleration history and trip distance. |
| Twin GT | Independent illuminated RPM and speed rings, with chevrons around the shared gear indicator. |
| Pulse | Segment banks track RPM, with floating peaks and rising particles. |
| Apex | Shift lights and a bright leading segment track RPM. Wide-screen bars show revs, acceleration magnitude and progress through the current kilometer or mile. |
| Vector | Seven-segment speed above a moving wireframe landscape with light trails. |

A soft glow marks each gear change. Translucent panels keep digits readable over moving graphics. In **Settings → Theme**, move **Neon** from 0% (off) to 100% (full glow). The default is 70%. Theme previews update as you drag.

Turn off **Animations** to freeze decorative movement and disable the shift glow. Live readings still update. The switch follows your device’s reduced motion setting until you choose a value. Both controls apply to all five dashboards.

Start **GPS** or **Demo**, then tap the expand icon at the upper right of the instruments. The dashboard fills the screen and hides all controls, including the manual Demo pedals. **Tap anywhere on the dashboard or press Escape** to bring the controls back. Browsers without native full-screen support may keep their own toolbar visible.

## Driving modes

While parked, use the arrows between **Engine sound** and **Exhaust** on the dashboard to choose a driving mode. The browser remembers it for both GPS and Demo. The mode changes the simulated gearbox and sound only.

| Mode | What you hear |
| --- | --- |
| Comfort | Earlier upshifts, smoother rev changes and quieter engine braking. |
| Sport (default) | Responsive revs and moderately delayed upshifts. |
| Race | Longer gear holds, stronger engine braking and a brief throttle blip on braking downshifts. |

Exhaust works independently. Try the same engine in Demo with Auto exhaust to compare the three modes. Reactor follows road speed and ignores shift cuts and blips.

## Engine sounds

The selector starts with **Aristo TOM’S**. Press the right arrow once for **Aristo TOM’S ST** (Shift Thump), which adds a short dip and a low thump at gear changes. If a previously saved sound is unavailable, the selector returns to Aristo.

- **V8 Sport**, **V8 Classic**, **Supra 2JZ Turbo**, **Nitrous Overdrive** and **426 Boost** cover the original performance sounds.
- **Boxer Rally** models unequal exhaust paths. **Quattro** uses a five-cylinder rhythm. **V10 Symphony** and **V12 Italiano** extend the acoustic rev range. **Mazda 787B** uses four rotary pulses per shaft turn. **Honda VTEC** brings in brighter harmonics at high revs. The tachometer shows the shared simulated gearbox RPM.
- **Orbit Shuttle** layers a turbine over the inline-six. **Reactor** follows vehicle speed continuously through shifts.

Use the arrows on either side of **Engine sound** or **Exhaust** to cycle through the choices. Each row wraps around in both directions. Closed softens the higher frequencies. Auto opens the simulated valve with load, speed and RPM. Open allows the full tone through.

## Support EVBanger

Enjoy the engine sounds? [Buy me a coffee on Ko-fi](https://ko-fi.com/evbanger) to help develop new ones. Tips are optional. All features are free.

While parked, open **Settings** to follow the link or scan the QR code on a larger screen. The QR image is served locally. Payments take place on Ko-fi.

## Run locally

From the repository root, run the following command with Python 3.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [the dashboard](http://localhost:8080/), choose **Demo** and press **Start**. The automatic cycle accelerates, cruises, brakes and returns to idle. Hold **Accelerate** or **Brake** for manual control. Demo works without location access.

Choose **GPS** or **Demo** to return from the full-page settings. Open **Settings** beside GPS and Demo (the sliders icon on narrow screens). Choose Deutsch, English, Español, Français, Italiano, Nederlands, Português or 日本語 and choose one of twelve gauge previews. Carbon, Ion, Pulse, Eclipse and neon yellow Solar each have a light counterpart. Midnight and Snow use white and black accents respectively. The release number appears next to the Settings title. Changes take effect immediately. The first visit uses the first supported browser language, falling back to English.

Under **Settings → Speed and distance**, choose **km/h** (default, trip in km) or **mph** (trip in miles). Switching units preserves the trip and only changes the display. Acceleration stays in m/s². One mile equals exactly 1,609.344 metres.

The browser stores language, units, dashboard, theme, neon intensity, animations, engine, driving mode, exhaust and volume under `evbanger.*` in localStorage for this site. Clearing site data or leaving private browsing can erase these choices. If storage is blocked, the controls still work until reload. Tracking and playback always require a fresh start.

## GPS and audio

For a phone or car, serve the contents of `dist/` over HTTPS with JavaScript MIME types for `.mjs` files. The localhost address works only on the computer running the server. Some devices offer a separate **Enable motion sensor** button after the first valid speed reading. Motion access is optional. Press **Stop** to end tracking and sound.

- [Speed estimation](dist/driving/tracker.mjs) and the [transmission](dist/driving/transmission.mjs) use native speed when available and estimate it from successive positions when necessary. Motion readings can supplement GPS updates after calibration.
- [Location handling](dist/driving/gps.mjs) combines continuous tracking with single readings if updates stall.
- [Audio synthesis](dist/audio/synth.mjs) generates sound locally with Web Audio. An AudioWorklet renders the signal where available. Older browsers can use a ScriptProcessor fallback.

## Safety and privacy

This is an entertainment simulator. Speed, acceleration, RPM and gear may be inaccurate or delayed. Rely on the vehicle’s instruments. Configure the app while parked, keep the volume low enough to hear traffic and warnings, and follow local laws. Never use the app to control a vehicle or replace a pedestrian warning system.

The app processes sensor readings locally. The support card shows cumulative GPS session time and distance on this browser. Once a session receives a valid speed, time counts from Start through Stop, including stops in traffic. Demo sessions are excluded. Only aggregate seconds and metres are saved locally, without coordinates or routes. Clearing site data resets the totals. Hosting providers may log ordinary web requests.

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

## Extending the dashboard

The source is the deployable `dist/` directory. Serve that directory as the site root. The [session controller](dist/app.mjs) connects driving state, dashboard and audio. The [audio output adapter](dist/audio/output.mjs) sends stable IDs and numeric controls to the same renderer on both audio paths.

### Translations

Keep matching keys and named placeholders across [all languages](dist/locales/). Mark text with `data-i18n` and accessible names with `data-aria`. Use `t(key, values)` for messages and `number(value, digits)` for decimals. To add a language, set its nativeName in a new dictionary and register it in [i18n.mjs](dist/ui/i18n.mjs). Add a matching radio with a decorative inline flag in the language picker in `dist/index.html`. The label comes from the dictionary. Use BCP 47 base language tags while translations are shared across regions. Browser preferences such as en-US and fr-CA resolve to en and fr.

### Sound plugins

Each module in [audio/sounds](dist/audio/sounds/) exports a preset. Copy a preset, give it a unique ID and a localized `sound.<id>` entry in each dictionary, then import it in [sounds.mjs](dist/audio/sounds.mjs) and add it to the ordered list. The menu and audio thread read that list. For example, a milder sport preset could export the following object.

```js
export default { id: 'touring', family: 'v8', brightness: 0.4 }
```

V8 presets support brightness, weight and boost. Inline-six presets support turboMix, orbit, nitrous and shift. These parameters range from 0 to 1 and default to zero.

For a new firing pattern, use `family: 'engine'` with a `create(rate)` factory returning a sample function of speed (m/s), load, brake, filtered air noise, RPM and gear. Keep state inside the factory. See [Boxer Rally](dist/audio/sounds/boxer.mjs) for a shared combustion model and [Mazda 787B](dist/audio/sounds/mazda.mjs) for a custom one. Use `family: 'ambient'` for sounds that bypass torque cuts, like [Reactor](dist/audio/sounds/reactor.mjs).

### Exhaust modes

Add an independent entry to [exhaust.mjs](dist/audio/exhaust.mjs) with an ID and a pure `opening(demand, resistance, rpm)` function returning 0 to 1. Add an `exhaust.<id>` label to each dictionary. Demand is shaped throttle load. Resistance is squared normalized road speed. EngineSynth smooths valve changes. Keep IDs stable because the browser saves them.

### Instrument layouts

Register a stable ID and a drawing function in [the dashboard catalog](dist/ui/dashboards/index.mjs) and add a `dashboard.<id>` label to each dictionary. The [display controller](dist/ui/dashboard.mjs) manages the preview gallery, full screen and saved choice. Render from the shared telemetry and theme palette in wide, compact and tall layouts. Use the same renderer for previews. Keep sensor polling and audio outside the drawing function.

### Themes

Use [Carbon](dist/ui/themes/carbon.css) as the default. For another theme, add a translated radio in [index.html](dist/index.html) and scope CSS overrides to the matching `[data-theme]` value. Set the same ID on the preview label and radio value as in [the neon palettes](dist/ui/themes/neon.css). The layout and canvas use the same CSS properties. Use literal CSS colors for canvas values. The gauge reads them when redrawing the dial face to avoid per-frame style lookups.

## Tests

Run with Node.js 22 or later. No package installation is required.

```sh
node --test --test-concurrency=1 tests/*.test.mjs
node tests/perf.mjs
```

The benchmark measures rendering time for 128-sample blocks at 48 kHz and response to a load change. It excludes sensor delay, browser scheduling and audio hardware latency.

The optional browser suite uses a loopback server and simulated GPS. Install Chromium separately and set `CHROMIUM` to its executable path if it differs from `/usr/bin/chromium`.

```sh
npm install --no-save --package-lock=false playwright-core@1.56.1
node tests/browser.mjs
```

It exercises the real AudioWorklet, demo, GPS recovery, dashboard selection, full-screen exit, mute, language changes, responsive settings, saved choices and storage failures. Check on a physical device for audio quality, actual permissions and GPS latency.

## License

[MIT](LICENSE). The software is provided as is, without warranty. Vehicle and product names identify sound inspirations. Their owners do not sponsor or endorse this project.
