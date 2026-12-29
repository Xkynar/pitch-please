<p align="center">
  <img src="assets/images/icon.png" width="96" alt="PitchPlease logo">
</p>

<h1 align="center">PitchPlease</h1>

<p align="center">
  <b>The guitar app for players who never stay in Standard.</b><br>
  Tune to any tuning, keep every song with the tuning it needs, and play its tab back with real guitar sound.
</p>

<p align="center">
  <a href="https://github.com/Xkynar/pitch-please/releases/latest"><b>⬇ Download for Android</b></a>
</p>

<p align="center">
  <img src="docs/readme/hero.png" alt="PitchPlease: tuner, songs and tunings screens" width="900">
</p>

---

## Why PitchPlease

You learn a song in DADGAD, the next in Drop D, then one in Open G. Each time you hunt for the tuning, retune
by ear and dig out the tab again. PitchPlease keeps all three in one place: **the tuning, the song and the
tab**. Pick a song, tap **Tune to this**, then press play.

## Features

<table>
<tr>
<td width="50%" valign="top">

### 🎯 A tuner that knows your tuning

Just play: the needle follows your string live, and the tuner works out which string you're on. Choose any
tuning and it checks against that. The needle turns teal when you're within 5 cents. Tap a string to hear how it should sound.

</td>
<td width="50%" align="center"><img src="docs/readme/tuner.gif" width="300" alt="Tuner needle moving into tune"></td>
</tr>

<tr>
<td width="50%" align="center"><img src="docs/readme/player.gif" width="300" alt="Tab playing back with a moving cursor"></td>
<td width="50%" valign="top">

### 🎸 Tabs that play back

Import **Guitar Pro** (gp3 to gp7), **MusicXML** or **alphaTex**. You get real notation with hammer-ons,
pull-offs, slides, bends and vibrato. Press play and the cursor follows along. Slow it to 50% to practise,
loop it, or switch between tab and score. If the file's tuning differs from the song's, the app offers
to switch.

</td>
</tr>

<tr>
<td width="50%" valign="top">

### 🔊 Sounds like a guitar, not a ringtone

Playback uses recorded guitar samples. Each song keeps its own sound: **nylon, steel acoustic, clean
electric, overdrive or distortion**. You can also keep the instruments from the file. Tapping a note plays a
synthesized plucked string, so you can check a string by ear.

</td>
<td width="50%" align="center"><img src="docs/readme/song-edit.png" width="300" alt="Song editor with playback sound choices"></td>
</tr>

<tr>
<td width="50%" align="center"><img src="docs/readme/tuning-detail.png" width="300" alt="DADGAD tuning detail"></td>
<td width="50%" valign="top">

### 📚 Every tuning, one tap away

There are 12 presets: Standard, half and whole step down, Drop D, Double drop D, Drop C, DADGAD, and Open D, G,
E, A and C. Star your favourites and make your own; you can step each string, pick sharps or flats and set A4.
Each tuning shows its pitches, how it differs from Standard and which of your songs use it.

</td>
</tr>

<tr>
<td width="50%" valign="top">

### 🎵 Your songbook

Each song has its title, artist, tuning, capo, key, notes, links and tab. Attach the PDF tab, sheet music or
photos too, and open them from the song. Search by title or artist, filter by
tuning, and open the tab full screen. Plain-text tabs and chord sheets work too.

</td>
<td width="50%" align="center"><img src="docs/readme/song-detail.png" width="300" alt="Song page with tuning and tab"></td>
</tr>
</table>

**Private by design.** Everything stays on your phone. There's no account and no cloud. The mic is only on while
the Tuner tab is open, and audio never leaves the device.

## Install

1. On your Android phone, open the **[latest release](https://github.com/Xkynar/pitch-please/releases/latest)**.
2. Download the `.apk` and open it. When Android asks, allow installs from your browser.
3. To update, install the newer APK over the old one. Your tunings and songs are kept.

iOS isn't published yet. The app is built with Expo, so an iOS build is possible later.

## Credits

Tab rendering and playback by [alphaTab](https://alphatab.net) (MPL-2.0). Guitar samples from FluidR3_GM by
Frank Wen (MIT). Fonts: Space Grotesk and JetBrains Mono (OFL).

## For developers

PitchPlease is built with React Native and Expo, in TypeScript, with on-device SQLite. Setup, scripts, project
layout and how the release builds work are in **[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)**. The design
notes are in [docs/DESIGN.md](docs/DESIGN.md).

## License

[MIT](LICENSE). Bundled third-party work keeps its own licenses: see
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
