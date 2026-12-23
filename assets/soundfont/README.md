# pitchplease-guitars.sf3

Guitar, bass, piano and standard drum kit presets taken from **FluidR3_GM** by Frank Wen,
released under the MIT licence (Debian/Ubuntu package `fluid-soundfont-gm`). Samples are
re-encoded to Ogg Vorbis (SF3) so the file stays small (about 4 MB).

Rebuild with `python3 scripts/soundfont/make_guitar_sf3.py /path/to/FluidR3_GM.sf2` (needs ffmpeg
with libvorbis). The tab player inlines it via `scripts/build-tab-player.js`.

FluidR3_GM licence (MIT): Copyright (c) 2000-2002, 2008 Frank Wen. Permission is hereby granted,
free of charge, to any person obtaining a copy of this software and associated documentation files,
to deal in the Software without restriction, including without limitation the rights to use, copy,
modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
persons to whom the Software is furnished to do so, subject to the condition that the above
copyright notice and this permission notice shall be included in all copies or substantial portions
of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
