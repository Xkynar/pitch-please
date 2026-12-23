import { router, useIsFocused } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { AppState, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { playReferenceTone } from '@/audio/reference-tone';
import { useMicPermission } from '@/audio/use-mic-permission';
import { usePitch } from '@/audio/use-pitch';
import { TunerGauge } from '@/components/gauge';
import { ChevronIcon, SpeakerIcon } from '@/components/icons';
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

export default function TunerScreen() {
  const lib = useLibrary();
  const { value: tuningId } = useSetting(SETTING_TUNER_TUNING);
  const tuning = (tuningId && lib.byId(tuningId)) || STANDARD;

  const focused = useIsFocused();
  const appActive = useAppActive();
  const [paused, setPaused] = useState(false);
  const { permission, request } = useMicPermission();
  const listening = focused && appActive && !paused && Platform.OS !== 'web' && permission === 'granted';
  const { status, reading, error } = usePitch(listening);
  const now = useNow(listening);

  // A locked string belongs to one tuning; switching tuning goes back to auto.
  const [lock, setLock] = useState<{ tuningId: string; index: number } | null>(null);
  const locked = lock?.tuningId === tuning.id ? lock.index : null;
  const setLocked = (index: number | null) => setLock(index === null ? null : { tuningId: tuning.id, index });

  const targets = useMemo(() => tuning.strings.map((s) => stringHz(s, tuning.referenceA4Hz)), [tuning]);
  const fresh = reading && now - reading.at < STALE_MS && status === 'listening' ? reading : null;
  const active = locked ?? (fresh ? nearestString(fresh.hz, targets) : null);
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
          <Text style={styles.status}>{statusLine(status, permission, paused, fresh?.hz ?? null, active, tuning.strings.length, cents, error)}</Text>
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
            const isLocked = locked === i;
            return (
              <Pressable
                key={i}
                onPress={() => {
                  setLocked(isLocked ? null : i);
                  if (!isLocked && Platform.OS !== 'web') playReferenceTone(targets[i]);
                }}
                style={[styles.string, isActive && (inTune ? styles.stringInTune : styles.stringActive), isLocked && styles.stringLocked]}
                accessibilityRole="button"
                accessibilityState={{ selected: isLocked }}
                accessibilityLabel={`String ${stringNumber(i, tuning.strings.length)}, ${s.note}${s.octave}${isLocked ? ', locked' : ''}`}>
                <Text style={[styles.stringNote, isActive && { color: colors.bg }]}>{s.note}</Text>
                <Text style={[styles.stringNum, isActive && { color: colors.bg }]}>{stringNumber(i, tuning.strings.length)}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.hint}>
          {locked === null ? 'Auto: picks the closest string. Tap a string to hear it and lock it.' : 'Locked. Tap the string again for auto.'}
        </Text>

        <View style={styles.actions}>
          <Button
            label={active === null ? 'Play tone' : `Play ${tuning.strings[active].note}${tuning.strings[active].octave}`}
            icon={<SpeakerIcon />}
            disabled={active === null}
            onPress={() => active !== null && playReferenceTone(targets[active])}
            style={{ flex: 1 }}
          />
          <Button label={paused ? 'Listen' : 'Pause'} onPress={() => setPaused((p) => !p)} style={{ flex: 1 }} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function statusLine(
  status: string,
  permission: string,
  paused: boolean,
  hz: number | null,
  active: number | null,
  total: number,
  cents: number | null,
  error?: string,
): string {
  if (Platform.OS === 'web') return 'The tuner works in the Android and iOS app.';
  if (permission === 'unknown') return ' ';
  if (permission !== 'granted') return 'Microphone access needed';
  if (paused) return 'Paused';
  if (status === 'starting') return 'Starting microphone…';
  if (status === 'error') return `Microphone error${error ? `: ${error}` : ''}. Tap Pause, then Listen, to retry.`;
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
    borderWidth: 2,
    borderColor: 'transparent',
  },
  stringActive: { backgroundColor: colors.amber },
  stringInTune: { backgroundColor: colors.teal },
  stringLocked: { borderColor: colors.text },
  stringNote: { fontFamily: fonts.monoBold, fontSize: 18, color: colors.text },
  stringNum: { fontFamily: fonts.mono, fontSize: 10, color: colors.textDim },
  hint: { fontFamily: fonts.regular, fontSize: 12, color: colors.textDim, textAlign: 'center', marginTop: space.sm },
  actions: { flexDirection: 'row', gap: space.md, marginTop: space.xl },
  notice: { marginTop: space.lg, gap: space.md, padding: space.lg, borderRadius: radius.md, backgroundColor: colors.surface },
  noticeText: { fontFamily: fonts.regular, fontSize: 14, color: colors.text },
});
