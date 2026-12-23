# Developing PitchPlease

React Native + Expo (SDK 58), TypeScript, expo-sqlite + Drizzle, alphaTab for tabs. The design is in
[DESIGN.md](DESIGN.md).

## Run it (development)

```bash
npm install
npx expo start          # then press i (iOS simulator), a (Android) or scan the QR code
```

The tuner uses `react-native-audio-api` (native code), so it doesn't run in Expo Go: use a development build
(`npx expo run:android`, or `eas build --profile development`) or the release APK above.

`npx expo start --web` also works for quick previews. expo-sqlite on web needs cross-origin isolation headers; the
dev server in this SDK does not send them for the HTML page, so the browser may show "SharedArrayBuffer is not
defined". Phones are the target, so this is not fixed yet.

## Scripts

| Command | What it does |
|---|---|
| `npm test` | Unit tests (notes, frequencies, pitch detection, presets, validation) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (eslint-config-expo) |
| `npm run db:generate` | Generate a Drizzle migration after changing `src/db/schema.ts` |

## Layout

```
src/app/(tabs)/     Tabs: Tuner, Tunings, Songs
src/app/            Other screens: tuning + song detail and editors (modals), tuner's tuning picker
src/domain/         Pure TS: notes and frequencies, pitch detection (YIN), Tuning + Song models, presets
src/audio/          Microphone stream -> pitch readings, reference tones
src/data/           Reads (live queries) and writes for tunings and favourites
src/db/             expo-sqlite + Drizzle: schema and startup/migrations
src/components/     Logo, icons, buttons, string strip, tab player (WebView)
src/tab-player/     player.html: the alphaTab page; scripts/build-tab-player.js inlines alphaTab, font and soundfont
assets/soundfont/   Guitar soundfont for tab playback (from FluidR3_GM, MIT); scripts/soundfont/ rebuilds it
src/theme.ts        Night Stage colours and fonts
drizzle/            Generated SQL migrations (don't edit by hand)
```

Built-in presets live in code (`src/domain/presets.ts`), not in the database, so they can be improved in app
updates. The database stores only custom tunings and favourites. Frequencies are derived from note + octave + A4,
never stored.

## How the sound works

Tap-to-hear notes use plucked-string synthesis (Karplus-Strong, `src/domain/pluck.ts`), so they sound like a
guitar string with no sample files. Tab playback uses `assets/soundfont/pitchplease-guitars.sf3`: the guitar,
bass, piano and drum presets of FluidR3_GM (MIT, Frank Wen), compressed to about 4 MB. Each song has a playback
sound (from file, nylon, steel acoustic, clean electric, overdrive, distortion) that applies to its guitar tracks.

## Releases

`.github/workflows/android-release.yml` builds a signed release APK on GitHub Actions. Every push to `main`
publishes the next release (`v1.0.0`, `v1.0.1`, ...); pull requests get a `preview-pr<N>` pre-release that is replaced on each push.
Signing uses the repository secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and
`ANDROID_KEY_PASSWORD`.
