"""
Builds assets/soundfont/pitchplease-guitars.sf3 from FluidR3_GM.sf2 (MIT, Frank Wen):
only guitars, basses, piano and the standard drum kit, samples compressed to Ogg Vorbis
(SF3, which alphaTab decodes). Needs ffmpeg with libvorbis.

  python3 scripts/soundfont/make_guitar_sf3.py /path/to/FluidR3_GM.sf2
"""
import os
import struct
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(__file__))
from sf2 import SF2, write_sf  # noqa: E402

KEEP = {(0, p) for p in [0, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35]} | {(128, 0)}
QUALITY = os.environ.get('VORBIS_Q', '3')


def ogg(pcm: bytes, rate: int) -> bytes:
    with tempfile.TemporaryDirectory() as d:
        raw, out = os.path.join(d, 'in.raw'), os.path.join(d, 'out.ogg')
        open(raw, 'wb').write(pcm)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(rate), '-ac', '1', '-i', raw,
                        '-c:a', 'libvorbis', '-q:a', QUALITY, out], check=True)
        return open(out, 'rb').read()


def main(src, dst):
    sf = SF2(src)
    p, order = sf.subset(KEEP)
    smpl = bytearray()
    shdr = []
    for i in order:
        name, pcm, rate, ls, le, pitch, corr = sf.sample(i)
        data = ogg(pcm, rate)
        start = len(smpl)
        smpl += data
        # SF3: start/end are byte offsets of the Ogg stream; loops are frames from the sample start.
        # Every sample is written as mono (type 1) + Vorbis (16): alphaTab only plays mono samples,
        # and stereo pairs still pan through their zones.
        shdr.append(name + struct.pack('<IIIIIBbHH', start, len(smpl), ls, le, rate, pitch, corr, 0, 1 | 16))
    shdr.append(b'EOS'.ljust(20, b'\0') + b'\0' * 26)
    p['shdr'] = shdr
    info = b'ifil' + struct.pack('<I', 4) + struct.pack('<HH', 3, 1)
    name = b'PitchPlease guitars (from FluidR3_GM, MIT)\0'
    name += b'\0' * (len(name) & 1)
    info += b'INAM' + struct.pack('<I', len(name)) + name
    write_sf(dst, info, bytes(smpl), p)
    print(f'{len(order)} samples, {len(p["phdr"]) - 1} presets -> {dst} ({os.path.getsize(dst) / 1e6:.1f} MB)')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'assets/soundfont/pitchplease-guitars.sf3')
