import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { playReferenceTone, playStrum } from '@/audio/reference-tone';
import { SpeakerIcon } from '@/components/icons';
import { formatHz } from '@/domain/notes';
import { stringHz, stringNumber, type TuningString } from '@/domain/tuning';
import { colors, fonts, radius, space } from '@/theme';

/** Highlights one cell for a moment, so a tap visibly "sounds". */
function useFlash(): [number | null, (i: number, ms?: number) => void] {
  const [lit, setLit] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const flash = (i: number, ms = 700) => {
    if (timer.current) clearTimeout(timer.current);
    setLit(i);
    timer.current = setTimeout(() => setLit(null), ms);
  };
  return [lit, flash];
}

/**
 * The strings, low to high: number, note, octave, Hz. Tap a string to hear it;
 * "Play all" strums them low to high.
 */
export function StringStrip({ strings, a4, playable = true }: { strings: TuningString[]; a4: number; playable?: boolean }) {
  const [lit, flash] = useFlash();
  const canPlay = playable && Platform.OS !== 'web';

  const strum = () => {
    const hz = strings.map((s) => stringHz(s, a4));
    playStrum(hz, STRUM_GAP_MS / 1000);
    hz.forEach((_, i) => setTimeout(() => flash(i, STRUM_GAP_MS), i * STRUM_GAP_MS));
  };

  return (
    <View style={{ gap: space.sm }}>
      <View style={styles.row}>
        {strings.map((s, i) => {
          const label = `String ${stringNumber(i, strings.length)}: ${s.note}${s.octave}`;
          const body = (
            <>
              <Text style={[styles.num, lit === i && styles.litText]}>{stringNumber(i, strings.length)}</Text>
              <Text style={[styles.note, lit === i && styles.litText]}>
                {s.note}
                <Text style={[styles.octave, lit === i && styles.litText]}>{s.octave}</Text>
              </Text>
              <Text style={[styles.hz, lit === i && styles.litText]}>{formatHz(stringHz(s, a4))}</Text>
            </>
          );
          return canPlay ? (
            <Pressable
              key={i}
              onPress={() => {
                playReferenceTone(stringHz(s, a4));
                flash(i);
              }}
              style={({ pressed }) => [styles.cell, (pressed || lit === i) && styles.lit]}
              accessibilityRole="button"
              accessibilityLabel={`${label}. Play`}>
              {body}
            </Pressable>
          ) : (
            <View key={i} style={styles.cell} accessibilityLabel={label}>
              {body}
            </View>
          );
        })}
      </View>
      {canPlay && (
        <View style={styles.playRow}>
          <Text style={styles.hint}>Tap a string to hear it</Text>
          <Pressable onPress={strum} hitSlop={8} style={styles.playAll} accessibilityRole="button" accessibilityLabel="Play all strings">
            <SpeakerIcon size={16} color={colors.amber} />
            <Text style={styles.playAllText}>Play all</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const STRUM_GAP_MS = 450;

/** Compact "D A D G A D" label used in lists. */
export function NotesLabel({ strings, dim }: { strings: TuningString[]; dim?: boolean }) {
  return (
    <Text style={[styles.label, dim && { color: colors.textDim }]} numberOfLines={1}>
      {strings.map((s) => s.note.padEnd(2, ' ')).join(' ')}
    </Text>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  cell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space.md,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    gap: 2,
  },
  lit: { backgroundColor: colors.amber },
  litText: { color: colors.bg },
  num: { fontFamily: fonts.mono, fontSize: 11, color: colors.textDim },
  note: { fontFamily: fonts.monoBold, fontSize: 22, color: colors.text },
  octave: { fontFamily: fonts.mono, fontSize: 12, color: colors.textDim },
  hz: { fontFamily: fonts.mono, fontSize: 10, color: colors.textDim },
  label: { fontFamily: fonts.mono, fontSize: 14, color: colors.amber, letterSpacing: 0.5 },
  playRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hint: { fontFamily: fonts.regular, fontSize: 12, color: colors.textDim },
  playAll: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 },
  playAllText: { fontFamily: fonts.medium, fontSize: 14, color: colors.amber },
});
