# Pitch Please: Design Document (v0.2)

_Status: **decided: Option A, React Native + Expo** (2026-12-14). Visual identity: **Night Stage**._

## 1. Goal

A personal mobile app for a guitarist who plays in many tunings.

1. **Tunings library (first priority).** Store tunings like Standard, Drop D, DADGAD, Open G, with per-string notes. Built-in presets plus custom ones.
2. **Songs per tuning.** Associate songs (title, artist, capo, notes, links) with a tuning, so "what can I play in DADGAD?" is one tap.
3. **Microphone tuner.** Tune the guitar to the selected tuning using the phone mic, string by string.
4. **Rich tabs (later).** Store tabs with techniques (hammer-on, pull-off, slide, bend, vibrato, palm mute, harmonics, let ring) and **play them back** so a forgotten riff can be heard again.

Non-goals for v1: social features, accounts, cloud sync, chord recognition, AI transcription.

## 2. Core domain model (same for every option)

```
Tuning
  id, name ("DADGAD"), instrument ("guitar-6"), isBuiltIn
  strings: [ { index: 6..1, note: "D", octave: 2, hz: 73.42 } ]   // low to high
  referenceA4Hz: 440, notes

Song
  id, title, artist, tuningId, capo, key, notes, links[], tags[]

Tab (phase 3+)
  id, songId, format ("alphatex" | "gp" | "musicxml"), source (text or file blob)
  tempo, sections[] (intro, verse, riff ...)
```

Frequencies are computed from note + octave (`hz = A4 * 2^((midi-69)/12)`), so custom A4 references (e.g. 432) just work.

Built-in presets to seed: Standard (EADGBE), Half-step down, Drop D, Double drop D, DADGAD, Open D, Open G, Open E, Open C, Drop C, DGDGBD, CGCGCE.

## 3. Key technical problems

### 3.1 Pitch detection (tuner)
- Guitar fundamentals span about 73 Hz (low D) to ~1 kHz; low strings have strong harmonics that fool naive FFT peak picking.
- Use a time-domain detector: **YIN / McLeod Pitch Method (MPM)**, which handle the harmonic problem well. ~2048-4096 sample window at 44.1/48 kHz for low strings, with smoothing and a "string auto-detect" that snaps to the nearest string of the *current tuning*.
- Target accuracy: ±1 cent display, ~50 ms update rate.

### 3.2 Tab representation and playback
- Do **not** invent a tab format. Use **[alphaTab](https://alphatab.net/)** (open source, MPL-2.0): it parses Guitar Pro (gp3-gp7), MusicXML, and its own text format **alphaTex**, renders tab + standard notation, and has a built-in synth (alphaSynth, SoundFont based) for playback with cursor follow, looping and tempo change.
- alphaTex already encodes the rich techniques: hammer-on/pull-off (`h`), slides (`sl`, `ss`), bends (`b`), vibrato (`v`), palm mute (`pm`), harmonics, let ring, dead notes, tuning per track.
- alphaTab is web-native (JS/TS). It also has a .NET/Android (Kotlin) build. That fact shapes the three options below.

### 3.3 Storage
Local-first SQLite (or IndexedDB on web). Export/import as a JSON file for backup. Sync can be added later (e.g. a private GitHub gist or Supabase) without changing the model.

## 4. The three options

### Option A: React Native + Expo (TypeScript)
- **UI:** Expo (managed workflow + dev client), Expo Router, TypeScript.
- **Tuner:** native pitch detection module (e.g. `react-native-pitchy`, or a small custom Expo module running YIN in Swift/Kotlin; Expo has an official guide for real-time audio in native code).
- **Storage:** `expo-sqlite` + Drizzle ORM.
- **Tabs:** alphaTab running inside a `react-native-webview`, talking to the app via message bridge.
- **Pros:** real native app on iOS + Android from one codebase; native-grade mic latency; big ecosystem; easy store/TestFlight builds via EAS.
- **Cons:** tab feature lives in a WebView (bridge plumbing, audio session juggling between native tuner and web synth); native module work for best tuner quality.
- **Effort to v1 (tunings + tuner + songs):** medium.

### Option B: Flutter (Dart)
- **UI:** Flutter, Riverpod for state.
- **Tuner:** `record`/`flutter_audio_capture` for PCM + a Dart (or FFI C) YIN/MPM implementation; Dart is fast enough for this.
- **Storage:** Drift (SQLite).
- **Tabs:** alphaTab in a WebView (same trade-off as A), or a custom Flutter tab renderer + MIDI synth (large effort, not recommended).
- **Pros:** very smooth custom UI (great for a tuner needle/strobe); single compiled codebase; strong performance.
- **Cons:** Dart ecosystem has no first-class tab library, so tabs are the weakest here; new language if you are not already in Dart.
- **Effort to v1:** medium. Effort for tabs: high.

### Option C: Web-first installable app (PWA), wrap natively later
- **UI:** React + Vite + TypeScript, installable to the home screen (PWA), offline via service worker.
- **Tuner:** Web Audio API (`getUserMedia` + `AudioWorklet` running YIN/MPM, e.g. the `pitchy` library). Works in mobile Safari and Chrome.
- **Storage:** IndexedDB via Dexie.
- **Tabs:** alphaTab used directly, no bridge: render, play, loop, slow down, all first-class.
- **Escape hatch:** wrap the same code with **Capacitor** later for App Store / Play builds and native mic if needed.
- **Pros:** fastest to build and iterate; zero install friction (open a URL, add to home screen); the hardest future feature (rich tab playback) is the most natural here; free hosting (GitHub Pages / Cloudflare Pages).
- **Cons:** iOS PWA limits (mic permission prompts can repeat, audio stops when backgrounded, storage can be evicted if unused for weeks, so backup export matters); feels slightly less native.
- **Effort to v1:** low. Effort for tabs: low-medium.

### Comparison

| | A: React Native | B: Flutter | C: PWA (+Capacitor later) |
|---|---|---|---|
| Time to first usable tuner | ~2 weeks | ~2 weeks | ~1 week |
| Tuner quality | Excellent (native) | Excellent | Very good |
| Rich tabs + playback | Good (WebView) | Weak / costly | Excellent (native alphaTab) |
| App stores | Yes | Yes | Later via Capacitor |
| Offline | Yes | Yes | Yes (service worker) |
| Ongoing complexity | Medium | Medium | Low |

## 5. Decision

**Option A, React Native + Expo (TypeScript)**, chosen 2026-12-14.

Why: a real native app on iOS and Android, with native-grade mic latency for the tuner and smooth native UI, while still reusing alphaTab for rich tabs inside a WebView.

Concrete stack:
- Expo SDK (latest stable) with a dev client, Expo Router, TypeScript strict.
- Tuner: native pitch module (start with `react-native-pitchy`; fall back to a small custom Expo module running YIN/MPM in Swift/Kotlin if accuracy on low strings is not good enough).
- Storage: `expo-sqlite` + Drizzle ORM, with JSON export/import for backup.
- State: Zustand for UI state; data read through Drizzle queries.
- Tabs (phase 4+): alphaTab bundled into a local HTML page in `react-native-webview`, with a typed message bridge (load tab, play/pause, loop, tempo). Pause the native mic session while the web synth plays.
- Builds: EAS Build; TestFlight / internal Play track for installing on your phone.

### Visual identity: Night Stage
- Colors: background `#0E1116`, surface `#161B23`, accent amber `#F5A524`, in-tune teal `#2DD4BF`, text `#E8ECF2`.
- Type: Space Grotesk (UI), JetBrains Mono (notes, frequencies, cents).
- Logo: guitar pick with a tuner needle; wordmark "pitch·please".
- Dark-first, built for dim stages and rehearsal rooms.

## 6. Phased roadmap (any option)

1. **Tunings:** presets + custom tuning editor, per-string notes, A4 reference, favourites.
2. **Tuner:** mic tuner bound to the selected tuning, auto string detect, cents needle, reference tone playback per string.
3. **Songs:** songs linked to tunings, capo, notes, links, search/filter "songs in this tuning".
4. **Tabs (view):** import Guitar Pro / MusicXML / alphaTex files, render, play with loop and tempo control.
5. **Tabs (author):** write riffs in alphaTex with a live preview, quick-entry helpers for techniques.
6. **Later:** backup/sync, setlists, metronome, tuning-change helper ("from Standard to DADGAD: lower E, B, E by a whole step").

## 7. Open questions
- iPhone, Android, or both?
- Any language/framework you already know or prefer?
- Do you already have tabs as Guitar Pro files, or mostly text tabs from sites like Ultimate Guitar? (Plain ASCII tabs can be converted to alphaTex, but technique notation in ASCII is inconsistent.)
