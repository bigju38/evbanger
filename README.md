# EVBanger

**Give your electric car a voice.**

[⚡ Launch EVBanger](https://evbanger.pages.dev) · [☕ Buy me a coffee](https://ko-fi.com/evbanger) · [Changelog](CHANGELOG.md) · [MIT License](LICENSE)

EVBanger synthesizes engine sounds in a web browser. It estimates speed and acceleration from location updates, simulates a six-speed transmission and shows engine speed, gear and trip distance. The app runs as a static site without a build step or runtime dependencies.

![EVBanger in Demo mode showing a simulated gear shift, the tachometer and engine and exhaust controls](docs/dashboard.png)

## Try it in a car

Set up the app **while parked**. Open an HTTPS deployment of EVBanger and start at low volume. No installation, account or vehicle connection is required by the app.

| Setup | How to listen | What to expect |
| --- | --- | --- |
| Built-in car browser | Open the site on the dashboard and select **Demo → Start** to check playback. | The browser needs Web Audio. Some vehicles restrict location access, audio or browser use while moving. Respect those restrictions. |
| Phone and Bluetooth | Pair the phone for media audio, select Bluetooth as the car’s audio source, then open the site on the phone and start Demo. | The phone runs the simulator and supplies GPS. Bluetooth carries the sound to the speakers and can add delay. |

For a trip, choose **GPS → Start** and grant location access. Keep the page in the foreground. Hiding the tab or locking the screen can stop the session. Press **Stop** to end it. The simulated engine uses browser location data and does not read the vehicle’s powertrain.

Aristo TOM’S is the default for new visitors. Saved engine choices take precedence. Five variations build on Aristo’s firing rhythm. Nitrous Overdrive adds a synthesized rush under load that softens in higher gears and a faint falling turbo whistle on lift-off. Steel adds metallic piston impacts, Orbit layers a coasting turbine and a fifth, and Rotor adds a racing rotary whine.

The selector starts with Aristo TOM’S, Aristo TOM’S ST, V8 Sport and V8 Classic, then moves from other car engines to transport sounds and more unusual effects. Eight sounds play independently of gear changes. Steam Train pulses four times per driving wheel turn. Metro climbs through three launch notes. Pulsar sweeps upward under power and downward on braking. Abyss bends a low whale-like call with the throttle. Dragon combines a growling throat with breath noise. Gunship layers rotor pulses over turbine whine. Reactor pairs a beating electrical hum with a pressure release. 80s Synth plays a detuned arpeggio that speeds up with the vehicle. These sounds follow speed and acceleration continuously while the dashboard still shows the simulated gearbox.

**Aristo TOM’S ST** (Shift Thump) is second in the selector. Press the right arrow once from the original Aristo to hear a brief dip and a low thump as each gear engages.

**Human V8 Sport** follows engine RPM and takes a breath during upshifts under load. The app combines overlapping vowels, lip trills and three inhalations extracted from an original AI-generated performance. All audio runs locally without microphone access.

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

The browser stores language, units, theme, engine, exhaust and volume under `evbanger.*` in localStorage for this site. Clearing site data or leaving private browsing can erase these choices. If storage is blocked, the controls still work until reload. Tracking and playback always require a fresh start.

## GPS and audio

For a phone or car, serve the contents of `dist/` over HTTPS with JavaScript MIME types for `.mjs` files. The localhost address works only on the computer running the server. Some devices offer a separate **Enable motion sensor** button after the first valid speed reading. Motion access is optional. Press **Stop** to end tracking and sound.

- [Speed estimation](dist/driving/tracker.mjs) and the [transmission](dist/driving/transmission.mjs) use native speed when available and estimate it from successive positions when necessary. Motion readings can supplement GPS updates after calibration.
- [Location handling](dist/driving/gps.mjs) combines continuous tracking with single readings if updates stall.
- [Audio synthesis](dist/audio/synth.mjs) generates V8 and inline-six tones with Web Audio. An AudioWorklet renders the signal where available. Older browsers can use a ScriptProcessor fallback.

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

| Permanent branch | Cloudflare Pages | Purpose |
| --- | --- | --- |
| `main` | [Production](https://evbanger.pages.dev) | Approved releases |
| `staging` | [Preview](https://staging.evbanger.pages.dev) | Integration and testing |

Target `staging` for changes. Each push updates its preview when Pages branch previews are enabled. Verify the version in Settings and test the preview before approving a release. The two sites have separate browser preferences and GPS permissions.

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

All optional controls range from 0 to 1 and default to zero. V8 supports brightness, weight and boost. Weight blends in the deep exhaust path where boost adds the supercharger. Inline-six uses `family: 'inline-six'` and supports `turboMix`, `steel`, `orbit` and `rotor`. Presets share oscillators so changes preserve phase. A different firing pattern needs a new voice model and integration in EngineSynth.

### Exhaust modes

Add an independent entry to [exhaust.mjs](dist/audio/exhaust.mjs) with an ID and a pure `opening(demand, resistance, rpm)` function returning 0 to 1. Add an `exhaust.<id>` label to each dictionary. Demand is shaped throttle load. Resistance is squared normalized road speed. EngineSynth smooths valve changes. Keep IDs stable because the browser saves them.

For a sound independent of the gearbox, use `family: 'ambient'` and export a `create(rate)` method on the preset. It returns a sample function accepting speed in m/s, load, brake and filtered air noise. Keep oscillator state inside the factory so playback sessions are independent. See [Metro](dist/audio/sounds/metro.mjs).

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

It exercises the real AudioWorklet, demo, GPS recovery, mute, language changes, responsive settings, saved choices and storage failures. Check on a physical device for audio quality, actual permissions and GPS latency.

## License

[MIT](LICENSE). The software is provided as is, without warranty. Vehicle and product names identify sound inspirations. Their owners do not sponsor or endorse this project.
