import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { playReferenceTone } from '@/audio/reference-tone';
import { ChevronIcon } from '@/components/icons';
import { Button, SectionLabel } from '@/components/ui';
import { createTuning, updateTuning, useLibrary } from '@/data/tunings';
import { formatHz, toMidi, transpose, type Spelling } from '@/domain/notes';
import { PRESET_TUNINGS, STANDARD } from '@/domain/presets';
import {
  formatOffset,
  isValid,
  MAX_MIDI,
  MIN_MIDI,
  semitoneOffsets,
  stringHz,
  stringNumber,
  tuningSpelling,
  validateDraft,
  type Tuning,
  type TuningDraft,
  type TuningString,
} from '@/domain/tuning';
import { colors, fonts, radius, space } from '@/theme';

function draftFrom(t: Tuning, copy: boolean): TuningDraft {
  return {
    name: copy ? `${t.name} (my version)` : t.name,
    instrument: t.instrument,
    strings: t.strings.map((s) => ({ ...s })),
    referenceA4Hz: t.referenceA4Hz,
    notes: copy && t.isBuiltIn ? '' : t.notes,
  };
}

/**
 * Create (no params), edit (?id=) or duplicate (?from=) a tuning.
 * Each string is changed a semitone at a time, which keeps notes and octaves valid.
 */
export default function EditTuningScreen() {
  const { id, from } = useLocalSearchParams<{ id?: string; from?: string }>();
  const lib = useLibrary();
  // Wait for custom tunings to load so the form starts from the right values.
  if (!lib.loaded) return <View style={styles.screen} />;
  const editing = id ? lib.byId(id) : undefined;
  const source = from ? lib.byId(from) : undefined;

  if (id && !editing) {
    return (
      <View style={styles.screen}>
        <Text style={[styles.hint, { padding: space.xl }]}>This tuning no longer exists.</Text>
      </View>
    );
  }
  if (editing?.isBuiltIn) {
    return (
      <View style={styles.screen}>
        <Text style={[styles.hint, { padding: space.xl }]}>Presets can’t be edited. Duplicate it instead.</Text>
      </View>
    );
  }
  return <Editor editing={editing} source={source} />;
}

function Editor({ editing, source }: { editing?: Tuning; source?: Tuning }) {
  const [draft, setDraft] = useState<TuningDraft>(() => {
    if (editing) return draftFrom(editing, false);
    if (source) return draftFrom(source, true);
    return { ...draftFrom(STANDARD, false), name: '' };
  });
  const [a4Text, setA4Text] = useState(String(draft.referenceA4Hz));
  const [spelling, setSpelling] = useState<Spelling>(tuningSpelling(draft.strings));
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const insets = useSafeAreaInsets();

  const errors = validateDraft(draft);
  const isNew = !editing;

  const setString = (i: number, s: TuningString) =>
    setDraft((d) => ({ ...d, strings: d.strings.map((old, j) => (j === i ? s : old)) }));

  const step = (i: number, by: number) => {
    const next = transpose(draft.strings[i].note, draft.strings[i].octave, by, spelling);
    if (next) setString(i, next);
  };

  const respell = (sp: Spelling) => {
    setSpelling(sp);
    setDraft((d) => ({
      ...d,
      strings: d.strings.map((s) => transpose(s.note, s.octave, 0, sp) ?? s),
    }));
  };

  const startFrom = (t: Tuning) => {
    setDraft((d) => ({ ...d, strings: t.strings.map((s) => ({ ...s })) }));
    setSpelling(tuningSpelling(t.strings));
  };

  const onSave = async () => {
    setShowErrors(true);
    if (!isValid(errors) || saving) return;
    setSaving(true);
    try {
      if (editing) {
        await updateTuning(editing.id, draft);
        router.back();
      } else {
        const newId = await createTuning(draft);
        router.dismiss();
        router.push({ pathname: '/tuning/[id]', params: { id: newId } });
      }
    } finally {
      setSaving(false);
    }
  };

  const offsets = semitoneOffsets(STANDARD.strings, draft.strings);

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: isNew ? 'New tuning' : 'Edit tuning' }} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 64 + insets.bottom }]} keyboardShouldPersistTaps="handled">
        <SectionLabel>Name</SectionLabel>
        <TextInput
          value={draft.name}
          onChangeText={(name) => setDraft((d) => ({ ...d, name }))}
          placeholder="e.g. Open D minor"
          placeholderTextColor={colors.muted}
          style={[styles.input, showErrors && errors.name && styles.inputError]}
          autoFocus={isNew && !source}
          maxLength={60}
          accessibilityLabel="Tuning name"
        />
        {showErrors && errors.name && <Text style={styles.error}>{errors.name}</Text>}

        {isNew && !source && (
          <>
            <SectionLabel>Start from</SectionLabel>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
              {PRESET_TUNINGS.map((t) => (
                <Pressable key={t.id} onPress={() => startFrom(t)} style={({ pressed }) => [styles.chip, pressed && { opacity: 0.7 }]}>
                  <Text style={styles.chipText}>{t.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </>
        )}

        <View style={styles.stringsHeader}>
          <SectionLabel>Strings · low to high</SectionLabel>
          <View style={styles.segment}>
            {(['sharps', 'flats'] as const).map((sp) => (
              <Pressable
                key={sp}
                onPress={() => respell(sp)}
                style={[styles.segmentItem, spelling === sp && styles.segmentOn]}
                accessibilityRole="button"
                accessibilityState={{ selected: spelling === sp }}
                accessibilityLabel={`Spell with ${sp}`}>
                <Text style={[styles.segmentText, spelling === sp && { color: colors.bg }]}>{sp === 'sharps' ? '♯' : '♭'}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ gap: space.sm }}>
          {draft.strings.map((s, i) => {
            const midi = toMidi(s.note, s.octave) ?? 0;
            const n = stringNumber(i, draft.strings.length);
            const bad = showErrors && errors.stringIndex === i;
            return (
              <View key={i} style={[styles.stringRow, bad && styles.inputError]}>
                <Text style={styles.stringNum}>{n}</Text>
                <StepButton dir="down" label={`Lower string ${n}`} disabled={midi <= MIN_MIDI} onPress={() => step(i, -1)} />
                <Pressable
                  style={styles.stringNote}
                  onPress={() => Platform.OS !== 'web' && playReferenceTone(stringHz(s, draft.referenceA4Hz || 440))}
                  accessibilityRole="button"
                  accessibilityLabel={`String ${n}, ${s.note}${s.octave}. Play`}>
                  <Text style={styles.noteText}>
                    {s.note}
                    <Text style={styles.octText}>{s.octave}</Text>
                  </Text>
                  <Text style={styles.hz}>{formatHz(stringHz(s, draft.referenceA4Hz || 440))} Hz</Text>
                </Pressable>
                <StepButton dir="up" label={`Raise string ${n}`} disabled={midi >= MAX_MIDI} onPress={() => step(i, 1)} />
                <Text style={[styles.offset, offsets[i] !== 0 && { color: colors.amber }]}>{formatOffset(offsets[i])}</Text>
              </View>
            );
          })}
          <Text style={styles.hint}>Tap a note to hear it. Right column: semitones away from Standard.</Text>
          {showErrors && errors.strings && <Text style={styles.error}>{errors.strings}</Text>}
        </View>

        <SectionLabel>Reference pitch</SectionLabel>
        <View style={styles.a4Row}>
          <Text style={styles.a4Label}>A4 =</Text>
          <TextInput
            value={a4Text}
            onChangeText={(t) => {
              setA4Text(t);
              const v = Number(t.replace(',', '.'));
              setDraft((d) => ({ ...d, referenceA4Hz: t.trim() === '' ? NaN : v }));
            }}
            keyboardType="decimal-pad"
            style={[styles.input, styles.a4Input, showErrors && errors.referenceA4Hz && styles.inputError]}
            accessibilityLabel="A4 reference in hertz"
          />
          <Text style={styles.a4Label}>Hz</Text>
        </View>
        {showErrors && errors.referenceA4Hz && <Text style={styles.error}>{errors.referenceA4Hz}</Text>}

        <SectionLabel>Notes</SectionLabel>
        <TextInput
          value={draft.notes}
          onChangeText={(notes) => setDraft((d) => ({ ...d, notes }))}
          placeholder="Songs it’s good for, string gauges, capo ideas…"
          placeholderTextColor={colors.muted}
          style={[styles.input, { minHeight: 96, textAlignVertical: 'top' }]}
          multiline
          accessibilityLabel="Notes"
        />

        <View style={{ marginTop: space.xxl, gap: space.md }}>
          {showErrors && !isValid(errors) && (
            <Text style={styles.error}>{errors.name ?? errors.strings ?? errors.referenceA4Hz}</Text>
          )}
          <Button label={isNew ? 'Create tuning' : 'Save changes'} variant="primary" onPress={onSave} disabled={saving} />
          <Button label="Cancel" onPress={() => router.back()} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function StepButton({ dir, label, disabled, onPress }: { dir: 'up' | 'down'; label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.step, pressed && { backgroundColor: colors.muted }, disabled && { opacity: 0.3 }]}>
      <ChevronIcon direction={dir} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.xl, paddingTop: 0 },
  input: {
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  inputError: { borderColor: colors.danger, borderWidth: 1 },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger, marginTop: space.xs },
  hint: { fontFamily: fonts.regular, fontSize: 12, color: colors.textDim },
  chip: {
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipText: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  stringsHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  segment: { flexDirection: 'row', marginBottom: space.sm, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  segmentItem: { paddingHorizontal: space.md, paddingVertical: 4 },
  segmentOn: { backgroundColor: colors.amber },
  segmentText: { fontFamily: fonts.monoBold, fontSize: 14, color: colors.text },
  stringRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  stringNum: { width: 16, fontFamily: fonts.mono, fontSize: 13, color: colors.textDim },
  step: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stringNote: { flex: 1, alignItems: 'center' },
  noteText: { fontFamily: fonts.monoBold, fontSize: 24, color: colors.text },
  octText: { fontFamily: fonts.mono, fontSize: 13, color: colors.textDim },
  hz: { fontFamily: fonts.mono, fontSize: 11, color: colors.textDim },
  offset: { width: 28, textAlign: 'right', fontFamily: fonts.mono, fontSize: 14, color: colors.textDim },
  a4Row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  a4Label: { fontFamily: fonts.mono, fontSize: 16, color: colors.text },
  a4Input: { width: 110, fontFamily: fonts.mono, textAlign: 'center' },
});
