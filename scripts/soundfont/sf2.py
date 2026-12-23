"""Minimal SoundFont 2 reader/writer used to build PitchPlease's small guitar soundfont."""
import struct

REC = {'phdr': 38, 'pbag': 4, 'pmod': 10, 'pgen': 4, 'inst': 22, 'ibag': 4, 'imod': 10, 'igen': 4, 'shdr': 46}
GEN_INSTRUMENT = 41
GEN_SAMPLE_ID = 53


def chunks(data, off, end):
    while off + 8 <= end:
        cid = data[off:off + 4].decode('latin1')
        size = struct.unpack_from('<I', data, off + 4)[0]
        yield cid, off + 8, size
        off += 8 + size + (size & 1)


class SF2:
    def __init__(self, path):
        data = open(path, 'rb').read()
        assert data[:4] == b'RIFF' and data[8:12] == b'sfbk'
        self.info = b''
        self.smpl = None
        self.p = {}
        for cid, off, size in chunks(data, 12, len(data)):
            assert cid == 'LIST'
            kind = data[off:off + 4].decode()
            if kind == 'INFO':
                self.info = data[off + 4:off + size]
            for sub, soff, ssize in chunks(data, off + 4, off + size):
                if kind == 'sdta' and sub == 'smpl':
                    self.smpl = data[soff:soff + ssize]
                if kind == 'pdta':
                    n = REC[sub]
                    self.p[sub] = [data[soff + i:soff + i + n] for i in range(0, ssize, n)]

    # Decoders
    def presets(self):
        out = []
        for i, r in enumerate(self.p['phdr'][:-1]):
            name = r[:20].split(b'\0')[0].decode('latin1')
            preset, bank, bag = struct.unpack_from('<HHH', r, 20)
            out.append((i, name, bank, preset, bag))
        return out

    def subset(self, keep):
        """New pdta records keeping presets whose (bank, preset) is in `keep`. Returns (p, sample_ids)."""
        P = self.p
        u16 = lambda r, o=0: struct.unpack_from('<H', r, o)[0]
        phdr_keep = [i for i, n, b, pr, bag in self.presets() if (b, pr) in keep]
        inst_map, samp_map = {}, {}
        out = {k: [] for k in REC}

        def bag_range(hdrs, i, field_off):
            return range(u16(hdrs[i], field_off), u16(hdrs[i + 1], field_off))

        def copy_zone(bags, gens, mods, b, gen_hook, out_bag, out_gen, out_mod):
            g0, m0 = u16(bags[b], 0), u16(bags[b], 2)
            g1, m1 = u16(bags[b + 1], 0), u16(bags[b + 1], 2)
            out[out_bag].append(struct.pack('<HH', len(out[out_gen]), len(out[out_mod])))
            for g in range(g0, g1):
                oper, amt = struct.unpack('<HH', gens[g])
                out[out_gen].append(struct.pack('<HH', oper, gen_hook(oper, amt)))
            for m in range(m0, m1):
                out[out_mod].append(mods[m])

        def inst_index(i):
            if i in inst_map:
                return inst_map[i]
            idx = len(out['inst'])
            inst_map[i] = idx
            r = P['inst'][i]
            out['inst'].append(r[:20] + struct.pack('<H', len(out['ibag'])))
            for b in bag_range(P['inst'], i, 20):
                copy_zone(P['ibag'], P['igen'], P['imod'], b,
                          lambda op, amt: samp_index(amt) if op == GEN_SAMPLE_ID else amt,
                          'ibag', 'igen', 'imod')
            return idx

        def samp_index(s):
            if s not in samp_map:
                samp_map[s] = len(samp_map)
            return samp_map[s]

        for i in phdr_keep:
            r = P['phdr'][i]
            out['phdr'].append(r[:24] + struct.pack('<H', len(out['pbag'])) + r[26:])
            for b in bag_range(P['phdr'], i, 24):
                copy_zone(P['pbag'], P['pgen'], P['pmod'], b,
                          lambda op, amt: inst_index(amt) if op == GEN_INSTRUMENT else amt,
                          'pbag', 'pgen', 'pmod')
        # Terminal records.
        out['phdr'].append(b'EOP'.ljust(20, b'\0') + struct.pack('<HHHIII', 0, 0, len(out['pbag']), 0, 0, 0))
        out['pbag'].append(struct.pack('<HH', len(out['pgen']), len(out['pmod'])))
        out['pmod'].append(b'\0' * 10)
        out['pgen'].append(b'\0' * 4)
        out['inst'].append(b'EOI'.ljust(20, b'\0') + struct.pack('<H', len(out['ibag'])))
        out['ibag'].append(struct.pack('<HH', len(out['igen']), len(out['imod'])))
        out['imod'].append(b'\0' * 10)
        out['igen'].append(b'\0' * 4)
        order = sorted(samp_map, key=samp_map.get)
        return out, order

    def sample(self, i):
        """(name, int16 PCM bytes, sampleRate, loopStart, loopEnd, originalPitch, pitchCorrection) relative to the sample start."""
        r = self.p['shdr'][i]
        name = r[:20]
        start, end, ls, le, rate = struct.unpack_from('<IIIII', r, 20)
        pitch, corr = struct.unpack_from('<Bb', r, 40)
        return name, self.smpl[start * 2:end * 2], rate, ls - start, le - start, pitch, corr


def write_sf(path, info, smpl, p):
    def chunk(cid, body):
        return cid.encode() + struct.pack('<I', len(body)) + body + (b'\0' if len(body) & 1 else b'')

    def lst(kind, body):
        return chunk('LIST', kind.encode() + body)

    pdta = b''.join(chunk(k, b''.join(p[k])) for k in ['phdr', 'pbag', 'pmod', 'pgen', 'inst', 'ibag', 'imod', 'igen', 'shdr'])
    body = b'sfbk' + lst('INFO', info) + lst('sdta', chunk('smpl', smpl)) + lst('pdta', pdta)
    open(path, 'wb').write(b'RIFF' + struct.pack('<I', len(body)) + body)
