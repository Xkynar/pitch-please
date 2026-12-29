import { router, useIsFocused } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { playReferenceTone } from '@/audio/reference-tone';
import { useMicPermission } from '@/audio/use-mic-permission';
import { usePitch } from '@/audio/use-pitch';
import { TunerGauge } from '@/components/gauge';
import { ChevronIcon } from '@/components/icons';
import { TabHeader } from '@/components/screen';
import { Button } from '@/components/ui';
import { SETTING_TUNER_TUNING, useSetting } from '@/data/settings';
import { useLibrary } from '@/data/tunings';
import { formatHz } from '@/domain/notes';
import { centsOff, IN_TUNE_CENTS, nearestString } from '@/domain/pitch';
import { STANDARD } from '@/domain/presets';
import { stringHz, stringNumber } from '@/domain/tuning';
import { colors, fonts, radius, space } from '@/theme';

/** A reading older than this is treated as "no note". */
const STALE_MS = 1200;
/** How long a tapped string sounds. The mic hears it too, so readings are ignored until it ends. */
const TONE_MS = 1500;
/** Extra wait after a tone, for the speaker's delay. */
const TONE_TAIL_MS = 300;

function useAppActive() {
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setActive(s === 'active'));
    return () => sub.remove();
  }, []);
  return active;
}

function useNow(enabled: boolean, everyMs = 400) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(id);
  }, [enabled, everyMs]);
  return now;
}

/** Plays a string's note on tap: which one is sounding, and when the mic can be trusted again. */
function useTone() {
  const [playing, setPlaying] = useState<number | null>(null);
  const [quietAt, setQuietAt] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const play = (index: number, hz: number) => {
    if (timer.current) clearTimeout(timer.current);
    playReferenceTone(hz, TONE_MS / 1000);
    setPlaying(index);
    setQuietAt(Date.now() + TONE_MS + TONE_TAIL_MS);
    timer.current = setTimeout(() => setPlaying(null), TONE_MS);
  };
  return { playing, quietAt, play };
}

export default function TunerScreen() {
  const lib = useLibrary();
  const { value: tuningId } = useSetting(SETTING_TUNER_TUNING);
  const tuning = (tuningId && lib.byId(tuningId)) || STANDARD;

  const focused = useIsFocused();
  const appActive = useAppActive();
  const { permission, request } = useMicPermission();
  const listening = focused && appActive && Platform.OS !== 'web' && permission === 'granted';
  const { status, reading, error, retry } = usePitch(listening);
  const now = useNow(listening);

  const { playing, quietAt, play } = useTone();

  const targets = useMemo(() => tuning.strings.map((s) => stringHz(s, tuning.referenceA4Hz)), [tuning]);
  const fresh =
    reading && playing === null && reading.at >= quietAt && now - reading.at < STALE_MS && status === 'listening' ? reading : null;
  // Always automatic: the string closest to what the mic hears.
  const active = playing ?? (fresh ? nearestString(fresh.hz, targets) : null);
  const cents = fresh && active !== null ? centsOff(fresh.hz, targets[active]) : null;
  const inTune = cents !== null && Math.abs(cents) <= IN_TUNE_CENTS;
  const shown = active !== null ? tuning.strings[active] : null;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <TabHeader
          title="Tuner"
          right={
            <Pressable
              onPress={() => router.push('/tuning-picker')}
              style={({ pressed }) => [styles.pill, pressed && { opacity: 0.7 }]}
              accessibilityRole="button"
              accessibilityLabel={`Tuning: ${tuning.name}. Change tuning`}>
              <Text style={styles.pillText} numberOfLines={1}>
                {tuning.name}
              </Text>
              <ChevronIcon direction="down" size={16} color={colors.amber} />
            </Pressable>
          }
        />

        <View style={styles.center}>
          <TunerGauge cents={cents} active={!!fresh} />
          <Text style={[styles.note, !fresh && { color: colors.muted }]}>
            {shown ? shown.note : '–'}
            {shown ? <Text style={styles.octave}>{shown.octave}</Text> : null}
          </Text>
          <Text style={[styles.cents, inTune && { color: colors.teal }]}>
            {cents === null ? ' ' : inTune ? 'In tune' : `${cents > 0 ? '+' : '−'}${Math.abs(Math.round(cents))} cents`}
          </Text>
          <Text style={styles.status}>{statusLine(status, permission, playing !== null, fresh?.hz ?? null, active, tuning.strings.length, cents, error)}</Text>
        </View>

        {Platform.OS !== 'web' && (permission === 'ask' || permission === 'blocked') && (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>
              {permission === 'ask'
                ? 'PitchPlease needs the microphone to hear your strings. Audio never leaves your phone.'
                : 'Microphone access is off for PitchPlease. Turn it on in Settings > Permissions > Microphone.'}
            </Text>
            {permission === 'ask' ? (
              <Button label="Allow microphone" variant="primary" onPress={request} />
            ) : (
              <Button label="Open settings" onPress={() => Linking.openSettings()} />
            )}
          </View>
        )}

        <View style={styles.strings}>
          {tuning.strings.map((s, i) => {
            const isActive = active === i;
            return (
              <Pressable
                key={i}
                onPress={() => play(i, targets[i])}
                disabled={Platform.OS === 'web'}
                style={[styles.string, isActive && (inTune ? styles.stringInTune : styles.stringActive)]}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={`String ${stringNumber(i, tuning.strings.length)}, ${s.note}${s.octave}. Play`}>
                <Text style={[styles.stringNote, isActive && { color: colors.bg }]}>{s.note}</Text>
                <Text style={[styles.stringNum, isActive && { color: colors.bg }]}>{stringNumber(i, tuning.strings.length)}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.hint}>Tap a string to hear it</Text>

        {status === 'error' && <Button label="Try again" onPress={retry} style={{ marginTop: space.xl }} />}
      </ScrollView>
    </SafeAreaView>
  );
}

function statusLine(
  status: string,
  permission: string,
  playing: boolean,
  hz: number | null,
  active: number | null,
  total: number,
  cents: number | null,
  error?: string,
): string {
  if (Platform.OS === 'web') return 'The tuner works in the Android and iOS app.';
  if (permission === 'unknown') return ' ';
  if (permission !== 'granted') return 'Microphone access needed';
  if (playing) return 'Playing the note';
  if (status === 'starting') return 'Starting microphone…';
  if (status === 'error') return `Microphone error${error ? `: ${error}` : ''}.`;
  if (status === 'idle') return ' ';
  if (hz === null || active === null) return 'Play a string';
  const dir = cents === null || Math.abs(cents) <= IN_TUNE_CENTS ? '' : cents > 0 ? ' · tune down' : ' · tune up';
  return `${formatHz(hz)} Hz · string ${stringNumber(active, total)}${dir}`;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.xl, paddingTop: space.md, paddingBottom: space.xxl },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: 190,
    borderWidth: 1,
    borderColor: colors.amber,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: 6,
  },
  pillText: { fontFamily: fonts.mono, fontSize: 13, color: colors.amber, flexShrink: 1 },
  center: { alignItems: 'center', marginTop: space.lg, gap: 2 },
  note: { fontFamily: fonts.bold, fontSize: 88, lineHeight: 96, color: colors.text, letterSpacing: -2 },
  octave: { fontFamily: fonts.mono, fontSize: 24, color: colors.textDim, letterSpacing: 0 },
  cents: { fontFamily: fonts.mono, fontSize: 18, color: colors.amber, minHeight: 24 },
  status: { fontFamily: fonts.regular, fontSize: 13, color: colors.textDim, textAlign: 'center' },
  strings: { flexDirection: 'row', gap: 6, marginTop: space.xl },
  string: {
    flex: 1,
    height: 56,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stringActive: { backgroundColor: colors.amber },
  stringInTune: { backgroundColor: colors.teal },
  stringNote: { fontFamily: fonts.monoBold, fontSize: 18, color: colors.text },
  stringNum: { fontFamily: fonts.mono, fontSize: 10, color: colors.textDim },
  hint: { fontFamily: fonts.regular, fontSize: 12, color: colors.textDim, textAlign: 'center', marginTop: space.sm },
  notice: { marginTop: space.lg, gap: space.md, padding: space.lg, borderRadius: radius.md, backgroundColor: colors.surface },
  noticeText: { fontFamily: fonts.regular, fontSize: 14, color: colors.text },
});
